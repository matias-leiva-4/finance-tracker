/** Amounts are whole pesos with a separator for the thousands, "12.990", as formatCLP writes them. */
const formatter = new Intl.NumberFormat("es-CL");

/** More than the API takes, so that it can say that it is too much. */
const MAX_DIGITS = 12;

export const formatAmount = (amount: number): string =>
  formatter.format(amount);

const digitsOf = (text: string) => text.replace(/\D/g, "");

/** The amount without the cents that were typed after a comma. */
export const withoutCents = (text: string): string => text.split(",")[0];

/** Null when the field is empty. */
export function amountOf(text: string): number | null {
  const digits = digitsOf(withoutCents(text));
  return digits === "" ? null : Number(digits);
}

/** Where the cursor stands after `count` digits and commas. */
function cursorAfter(text: string, count: number): number {
  let cursor = 0;
  for (let seen = 0; seen < count; cursor += 1) {
    if (/[\d,]/.test(text[cursor])) {
      seen += 1;
    }
  }
  return cursor;
}

/**
 * Writes again what the browser has just put in the field, with its separators, and keeps the cursor beside the
 * same digits. A comma stays in the field with up to two digits: they are cents, and amountOf leaves them out.
 * With a third one it was separating the thousands.
 * @param isForward The person erased what was after the cursor: when it was a separator, step over it.
 */
export function editAmount(
  typed: string,
  cursor: number,
  isForward = false,
): { text: string; cursor: number } {
  const [, pesos, cents] = /^([^,]*\d[^,]*),(.*)$/.exec(typed) ?? [];
  const hasCents = pesos !== undefined && digitsOf(cents).length <= 2;
  const all = digitsOf(hasCents ? pesos : typed);
  const digits = all.replace(/^0+(?=\d)/, "").slice(0, MAX_DIGITS);
  const number = digits === "" ? "" : formatAmount(Number(digits));
  const text = hasCents ? `${number},${digitsOf(cents)}` : number;
  const dropped = all.length - all.replace(/^0+(?=\d)/, "").length;
  const start = typed.slice(0, cursor);
  const isInCents = hasCents && cursor > pesos.length;
  const before = isInCents
    ? digits.length + 1 + digitsOf(start.slice(pesos.length)).length
    : Math.min(Math.max(digitsOf(start).length - dropped, 0), digits.length);
  let next = cursorAfter(text, before);
  if (isForward && text[next] === ".") {
    next += 1;
  }
  return { text, cursor: next };
}

/** The digits of an amount copied from somewhere else: "$12.990" or "$12.990,00", whose cents are not pesos. */
export const pastedAmount = (text: string): string =>
  digitsOf(text.replace(/[.,]\d{1,2}(?!\d)(?![.,]\d)/, ""));
