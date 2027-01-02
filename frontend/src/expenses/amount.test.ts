import { describe, expect, it } from "vitest";
import {
  amountOf,
  editAmount,
  formatAmount,
  pastedAmount,
  withoutCents,
} from "./amount";

describe("an amount while it is typed", () => {
  // "|" is the cursor.
  it.each([
    ["1299|", "1.299|"],
    ["1.2990|", "12.990|"],
    ["1.2|", "12|"],
    ["19|.299", "19|.299"],
    ["129|.990", "129|.990"],
    ["1293|.990", "1.293|.990"],
    ["007|", "7|"],
    ["12a|", "12|"],
    ["|", "|"],
    // The separator is not a character of its own: erasing it only moves the cursor over it.
    ["12|990", "12|.990"],
  ])("%s becomes %s", (typed, expected) => {
    const cursor = typed.indexOf("|");
    const result = editAmount(typed.replace("|", ""), cursor);
    expect(
      `${result.text.slice(0, result.cursor)}|${result.text.slice(result.cursor)}`,
    ).toBe(expected);
  });

  // Whole pesos: the comma is kept, with its cents, only to tell them from the amount.
  it.each([
    ["12.990,|", "12.990,|"],
    ["12.990,5|", "12.990,5|"],
    ["12.990,50|", "12.990,50|"],
    ["1299|,50", "1.299|,50"],
    ["12.990|50", "1.299.0|50"],
    [",|", "|"],
    ["12.990,,|", "12.990,|"],
    // Three digits after it: it separated the thousands.
    ["12,990|", "12.990|"],
    ["1.250,000|", "1.250.000|"],
  ])("with a comma, %s becomes %s", (typed, expected) => {
    const cursor = typed.indexOf("|");
    const result = editAmount(typed.replace("|", ""), cursor);
    expect(
      `${result.text.slice(0, result.cursor)}|${result.text.slice(result.cursor)}`,
    ).toBe(expected);
  });

  it("never counts the cents", () => {
    expect(amountOf("12.990,50")).toBe(12990);
    expect(amountOf("12.990,")).toBe(12990);
    expect(withoutCents("12.990,50")).toBe("12.990");
    expect(withoutCents("12.990")).toBe("12.990");
  });

  it("steps over the separator when it is erased forwards", () => {
    expect(editAmount("12990", 2, true)).toEqual({ text: "12.990", cursor: 3 });
  });

  it("is a number, or nothing", () => {
    expect(formatAmount(12990)).toBe("12.990");
    expect(amountOf("12.990")).toBe(12990);
    expect(amountOf("")).toBeNull();
  });
});

describe("a pasted amount", () => {
  it.each([
    ["$12.990", "12990"],
    [" CLP 12.990.- ", "12990"],
    ["12,990", "12990"],
    ["1.250.000", "1250000"],
    // Cents never become pesos.
    ["$12.990,00", "12990"],
    ["12990.50", "12990"],
    ["sin monto", ""],
  ])("%s is %s", (text, digits) => {
    expect(pastedAmount(text)).toBe(digits);
  });
});
