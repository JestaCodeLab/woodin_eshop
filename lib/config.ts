import "server-only";

/** Free Accra delivery applies at checkout from this subtotal (GH₵). Unset = no free delivery. [CONFIRM] */
export function freeDeliveryThreshold(): number | null {
  const n = Number(process.env.FREE_DELIVERY_THRESHOLD);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/**
 * Length of a fabric piece in yards, used when a fabric has no "Yards" attribute in WordPress.
 * FABRIC_YARDS=6 (default). Set it to 0 to show no length.
 */
export function defaultFabricYards(): number | null {
  const raw = process.env.FABRIC_YARDS?.trim();
  const n = raw === undefined || raw === "" ? 6 : Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export const yardsLabel = (n: number) => `${n} ${n === 1 ? "yard" : "yards"}`;

/**
 * Click & collect is not launched yet. While this is off, checkout never offers store pickup (the
 * server refuses it too) and no page mentions it. Set CLICK_COLLECT_ENABLED=true when it is ready,
 * then restore the copy that was removed (topbar, footer, product page, bag, home services, stores page).
 */
export function clickCollectEnabled(): boolean {
  return process.env.CLICK_COLLECT_ENABLED === "true";
}
