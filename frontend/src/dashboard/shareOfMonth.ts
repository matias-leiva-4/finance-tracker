/** A category's share of the month, 0–1. An empty month has no shares. */
export function shareOfMonth(total: number, monthTotal: number): number {
  return monthTotal > 0 ? total / monthTotal : 0;
}

/** The share as a whole percent, rounded half up: 66.69 % → 67. */
export function toPercent(share: number): number {
  return Math.round(share * 100);
}
