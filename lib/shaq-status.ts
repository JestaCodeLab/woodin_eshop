/**
 * Maps a ShaQ Express package status to what should happen to the WooCommerce order.
 * Orders only ever move forward: a late or repeated update never sends a Completed order back.
 */

/** ShaQ has the parcel or is moving it: the order is Shipped. */
const SHIPPED = new Set(["received", "warehouse_received", "collected", "assigned", "in_transit", "dispatched", "confirmed", "ready_for_pickup", "rescheduled"]);

/** Order statuses a "shipped" update may move on from. */
const BEFORE_SHIPPED = new Set(["processing", "ready-to-ship"]);
/** Order statuses a "delivered" update may move on from. */
const BEFORE_DELIVERED = new Set(["processing", "ready-to-ship", "shipped"]);

export function shaqOrderAction(shaqStatus: string, orderStatus: string): { status?: "shipped" | "completed" | "on-hold" } {
  if (shaqStatus === "delivered") return BEFORE_DELIVERED.has(orderStatus) ? { status: "completed" } : {};
  if (SHIPPED.has(shaqStatus)) return BEFORE_SHIPPED.has(orderStatus) ? { status: "shipped" } : {};
  // The parcel is coming back: flag the order for staff instead of leaving it looking fine.
  if (shaqStatus === "returned_to_sender" || shaqStatus === "return_to_central") return orderStatus === "shipped" ? { status: "on-hold" } : {};
  return {}; // pending, not_delivered, customer_unreachable, ... : only an order note
}
