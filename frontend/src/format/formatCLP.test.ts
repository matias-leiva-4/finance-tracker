import { describe, expect, it } from "vitest";
import { formatCLP } from "./formatCLP";

describe("formatCLP", () => {
  it.each([
    [13480, "$13.480"],
    [0, "$0"],
    [1, "$1"],
  ])("formats %i as %s", (amount, expected) => {
    expect(formatCLP(amount)).toBe(expected);
  });
});
