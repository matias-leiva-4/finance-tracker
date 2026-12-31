/** Amounts are whole pesos with a separator for the thousands, "12.990", as formatCLP writes them. */
const formatter = new Intl.NumberFormat("es-CL");

/** More than the API takes, so that it can say that it is too much. */
const MAX_DIGITS = 12;

export const formatAmount = (amount: number): string =>
  formatter.format(amount);

const digitsOf = (text: string) => text.replace(/\D/g, "");

/** Null when the field is empty. */
export function amountOf(text: string): number | null {
  const digits = digitsOf(text);
  return digits === "" ? null : Number(digits);
}

/** Where the cursor stands after `count` digits. */
function cursorAfter(text: string, count: number): number {
  let cursor = 0;
  for (let seen = 0; seen < count; cursor += 1) {
    if (/\d/.test(text[cursor])) {
      seen += 1;
    }
  }
  return cursor;
}

/**
 * Writes again what the browser has just put in the field, with its separators, and keeps the cursor beside the
 * same digits.
 * @param isForward The person erased what was after the cursor: when it was a separator, step over it.
 */
export function editAmount(
  typed: string,
  cursor: number,
  isForward = false,
): { text: string; cursor: number } {
  const all = digitsOf(typed);
  const digits = all.replace(/^0+(?=\d)/, "").slice(0, MAX_DIGITS);
  const text = digits === "" ? "" : formatAmount(Number(digits));
  const dropped = all.length - all.replace(/^0+(?=\d)/, "").length;
  const before = digitsOf(typed.slice(0, cursor)).length - dropped;
  let next = cursorAfter(text, Math.min(Math.max(before, 0), digits.length));
  if (isForward && text[next] === ".") {
    next += 1;
  }
  return { text, cursor: next };
}

/** The digits of an amount copied from somewhere else: "$12.990" or "$12.990,00", whose cents are not pesos. */
export const pastedAmount = (text: string): string =>
  digitsOf(text.replace(/[.,]\d{1,2}(?!\d)(?![.,]\d)/, ""));
