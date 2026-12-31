/** A category's share of the month, 0–1. An empty month has no shares. */
export function shareOfMonth(total: number, monthTotal: number): number {
  return monthTotal > 0 ? total / monthTotal : 0;
}

/** The share as a whole percent, rounded half up: 66.69 % → 67. */
export function toPercent(share: number): number {
  return Math.round(share * 100);
}

const integerFormatter = new Intl.NumberFormat("es-CL", {
  maximumFractionDigits: 0,
});

/**
 * The share as on screen, "56 %": an es-CL number, a no-break space and the sign, as DESIGN.md §8 writes it
 * ("{n} % del mes"). Intl's percent style is not used because ICU data differs ("56%" in Node, "56 %" elsewhere).
 * A share above 0 that rounds to 0 reads "<1 %", so a small category never claims to be nothing.
 */
export function formatShare(share: number): string {
  const percent = toPercent(share);
  return share > 0 && percent === 0
    ? `<${integerFormatter.format(1)}\u00a0%`
    : `${integerFormatter.format(percent)}\u00a0%`;
}

/** The share as a screen reader should hear it: "menos de 1 %" instead of "<1 %". */
export function spokenShare(share: number): string {
  const percent = toPercent(share);
  return share > 0 && percent === 0
    ? `menos de ${integerFormatter.format(1)}\u00a0%`
    : `${integerFormatter.format(percent)}\u00a0%`;
}
