/**
 * When an order placed now should arrive: within 3 business days. Saturdays and Sundays are not counted and nothing is
 * delivered on them. Counting starts the day after the order. Public holidays are NOT skipped yet.
 * Dates are read in UTC, which is Ghana time.
 */
export const DELIVERY_BUSINESS_DAYS = 3;

/** The first and last business day of the delivery window. */
export function deliveryWindow(now: Date): { from: Date; to: Date } {
  const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const days: Date[] = [];
  while (days.length < DELIVERY_BUSINESS_DAYS) {
    day.setUTCDate(day.getUTCDate() + 1);
    if (day.getUTCDay() !== 0 && day.getUTCDay() !== 6) days.push(new Date(day));
  }
  return { from: days[0], to: days[days.length - 1] };
}
