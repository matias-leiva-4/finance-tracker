/** Nine characters and up ("$1.250.000") take the smaller numeral so the number never wraps. */
const LONG_NUMERAL_LENGTH = 9;

export const numeralClass = (total: string): string =>
  total.length >= LONG_NUMERAL_LENGTH
    ? "frame-numeral frame-numeral-long"
    : "frame-numeral";
