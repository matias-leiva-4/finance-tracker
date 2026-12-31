import { describe, expect, it } from "vitest";
import { RING_GAP, RING_LENGTH, ringOf } from "./ring";

const rows = (...totals: number[]) =>
  totals.map((total, index) => ({ category: `Categoría ${index}`, total }));

const ends = (segments: ReturnType<typeof ringOf>["segments"]) =>
  segments.map(({ start, length }) => [start, start + length]);

describe("the ring", () => {
  it("gives each category its share of the ring, in the API's order, with a gap between neighbours", () => {
    const { segments } = ringOf(rows(50, 30, 20));

    const room = RING_LENGTH - 3 * RING_GAP;
    expect(segments.map(({ length }) => length / room)).toEqual([
      expect.closeTo(0.5),
      expect.closeTo(0.3),
      expect.closeTo(0.2),
    ]);
    const [first, second, third] = ends(segments);
    expect(second[0] - first[1]).toBeCloseTo(RING_GAP);
    expect(third[0] - second[1]).toBeCloseTo(RING_GAP);
    expect(first[0] + RING_LENGTH - third[1]).toBeCloseTo(RING_GAP);
  });

  it("closes without a gap for a single category", () => {
    expect(ringOf(rows(100)).segments).toEqual([
      { tone: "1", start: 0, length: RING_LENGTH },
    ]);
  });

  it("has no segments for a month without expenses", () => {
    expect(ringOf([])).toEqual({ segments: [], tones: [] });
  });

  it("goes from the first tone to the next, and gives Sin categoría its own without using one up", () => {
    const { segments, tones } = ringOf([
      { category: "Supermercado", total: 50 },
      { category: null, total: 30 },
      { category: "Transporte", total: 20 },
    ]);
    expect(segments.map(({ tone }) => tone)).toEqual(["1", "none", "2"]);
    expect(tones).toEqual(["1", "none", "2"]);
  });

  it("shows six categories as they are", () => {
    const { segments, tones } = ringOf(rows(6, 5, 4, 3, 2, 1));
    expect(segments).toHaveLength(6);
    expect(tones).toEqual(["1", "2", "3", "4", "5", "6"]);
  });

  it("joins the smallest of seven or more in one sixth segment, whose tone their rows share", () => {
    const { segments, tones } = ringOf(rows(40, 20, 15, 10, 5, 4, 3, 2, 1));

    expect(segments).toHaveLength(6);
    const room = RING_LENGTH - 6 * RING_GAP;
    expect(segments[5].length / room).toBeCloseTo(0.1);
    expect(tones).toEqual(["1", "2", "3", "4", "5", "6", "6", "6", "6"]);
  });

  it("joins Sin categoría too when it is one of the smallest", () => {
    const { tones } = ringOf([
      ...rows(40, 20, 15, 10, 8, 4),
      { category: null, total: 3 },
    ]);
    expect(tones).toEqual(["1", "2", "3", "4", "5", "6", "6"]);
  });

  it("keeps tiny segments visible, and the others in proportion", () => {
    const { segments } = ringOf(rows(600_000, 300_000, 10, 5, 1));

    const [big, half, ...tiny] = segments.map(({ length }) => length);
    for (const length of tiny) {
      expect(length).toBeGreaterThanOrEqual(6);
    }
    expect(big / half).toBeCloseTo(2);
    // They cost the biggest less than 3 % of its length.
    const room = RING_LENGTH - 5 * RING_GAP;
    expect(big / ((room * 2) / 3)).toBeGreaterThan(0.97);
    expect(ends(segments).at(-1)![1] + RING_GAP / 2).toBeCloseTo(RING_LENGTH);
  });

  it("leaves out what is not above zero, whose row still has a tone", () => {
    const { segments, tones } = ringOf(rows(10, 0));
    expect(segments).toHaveLength(1);
    expect(segments[0].length).toBe(RING_LENGTH);
    expect(tones).toEqual(["1", "2"]);
  });
});
