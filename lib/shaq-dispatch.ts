import "server-only";
import { addOrderNote, orderMeta, updateOrder, type WCOrder } from "./orders";
import { regionName } from "./regions";
import { toE164 } from "./sms";
import { createPackage, getPackage, shaqConfig, ShaqError, type ShaqPackage, type ShaqPackageInput } from "./shaq";

/**
 * Hands an order to ShaQ Express when a shop manager sets it to "Ready to ship" in WordPress.
 * Runs from the WooCommerce "Order updated" webhook. Safe to run repeatedly: an order that already
 * has a ShaQ tracking number is left alone, and the order number is the package's unique partner_ref,
 * so a retry can never create a second parcel.
 */

const inFlight = new Set<number>();

const isPickup = (o: WCOrder) => o.shipping_lines.some((l) => l.method_id === "local_pickup");

/** Builds the ShaQ package from the order, or the reason it cannot be built (shown to staff as an order note). */
export function buildPackage(order: WCOrder, sourceAddress: string): { ok: true; pkg: ShaqPackageInput } | { ok: false; reason: string } {
  const ship = order.shipping ?? {};
  const bill = order.billing ?? {};
  const name = `${ship.first_name ?? ""} ${ship.last_name ?? ""}`.trim() || `${bill.first_name ?? ""} ${bill.last_name ?? ""}`.trim();
  const phone1 = toE164(ship.phone) ?? toE164(bill.phone);
  const phone2 = toE164(bill.phone);
  const region = regionName(ship.state);
  const city = (ship.city ?? "").trim();
  const address1 = (ship.address_1 ?? "").trim();

  const missing: string[] = [];
  if (!name) missing.push("recipient name");
  if (!phone1) missing.push("a valid Ghana phone number");
  if (!region) missing.push(`a valid region (the order has "${(ship.state ?? "").trim()}")`);
  if (!city) missing.push("town/city");
  if (!address1) missing.push("address");
  if (missing.length) return { ok: false, reason: `Missing ${missing.join(", ")} on the shipping address. Fix it on the order, then click Update on the order to try again.` };

  const items = (order.line_items ?? []).map((i) => ({ name: i.name.slice(0, 120), quantity: i.quantity }));
  if (items.length === 0) return { ok: false, reason: "The order has no items." };
  const units = items.reduce((n, i) => n + i.quantity, 0);
  const note = (order.customer_note ?? "").replace(/^Landmark:\s*/i, "").trim();

  return {
    ok: true,
    pkg: {
      // The order id (not the number): the ShaQ webhook finds the order again by this value.
      partner_ref: String(order.id),
      customer_name: name,
      customer_phone_1: phone1!,
      ...(phone2 && phone2 !== phone1 ? { customer_phone_2: phone2 } : null),
      source_address_line_1: sourceAddress,
      destination_region: region!,
      destination_city: city,
      destination_address_line_1: address1,
      ...(ship.address_2 ? { destination_address_line_2: ship.address_2 } : null),
      ...(note ? { landmark: note.slice(0, 200) } : null),
      description: `Woodin order #${order.number}`,
      units,
      type: "parcel",
      handling: "normal",
      value: Number(order.total) || 0,
      // No amount_to_collect: ShaQ treats this account's parcels as already paid (see lib/shaq.ts).
      items,
    },
  };
}

async function saveShipment(order: WCOrder, p: ShaqPackage) {
  await updateOrder(order.id, {
    meta_data: [
      { key: "woodin_tracking_number", value: p.trackingNumber },
      { key: "woodin_shaq_ref", value: p.partnerRef },
      ...(p.trackingUrl ? [{ key: "woodin_tracking_url", value: p.trackingUrl }] : []),
    ],
  });
}

export type DispatchResult = { done: "created" | "recovered" } | { skipped: string };

/** Creates the ShaQ package for an order that is Ready to ship. Never throws: failures become an order note. */
export async function dispatchOrder(order: WCOrder): Promise<DispatchResult> {
  if (order.status !== "ready-to-ship") return { skipped: "not ready to ship" };
  if (isPickup(order)) return { skipped: "store pickup" };
  if (orderMeta(order, "woodin_tracking_number")?.trim()) return { skipped: "already has a tracking number" };

  const cfg = shaqConfig();
  if (!cfg) return { skipped: "ShaQ Express is not configured" };
  if (inFlight.has(order.id)) return { skipped: "in progress" };
  inFlight.add(order.id);

  try {
    const built = buildPackage(order, cfg.sourceAddress);
    if (!built.ok) {
      await addOrderNote(order.id, `ShaQ Express: package not created. ${built.reason}`).catch(() => undefined);
      return { skipped: built.reason };
    }

    let pkg: ShaqPackage;
    let how: "created" | "recovered" = "created";
    try {
      pkg = await createPackage(cfg, built.pkg);
    } catch (e) {
      // A package with this partner_ref may exist already (a retry after a lost answer): pick it up.
      const existing = e instanceof ShaqError && e.status >= 400 && e.status < 500 ? await getPackage(cfg, String(order.id)).catch(() => null) : null;
      if (!existing) throw e;
      pkg = existing;
      how = "recovered";
    }

    await saveShipment(order, pkg);
    await addOrderNote(order.id, `ShaQ Express package ${how === "created" ? "created" : "found"}. Tracking number ${pkg.trackingNumber}. Set the order to Shipped yourself once ShaQ has collected it, and Completed once it is delivered (check the ShaQ dashboard).`).catch(() => undefined);
    return { done: how };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "unknown error";
    console.error(`[shaq] order ${order.number} not dispatched:`, msg);
    await addOrderNote(order.id, `ShaQ Express: package not created (${msg}). Click Update on the order to retry.`).catch(() => undefined);
    return { skipped: msg };
  } finally {
    inFlight.delete(order.id);
  }
}
