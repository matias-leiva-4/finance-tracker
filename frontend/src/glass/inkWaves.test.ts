import { describe, expect, it } from "vitest";
import { inkWaves } from "./inkWaves";

/** The visible crest line, without the part that closes the shape at the bottom of the scene. */
const crest = (path: string) => path.split("L")[0];

describe("inkWaves", () => {
  it("keeps every wave in place when the page grows, and only adds waves below", () => {
    const short = inkWaves({ width: 375, height: 700, waterline: 176 });
    const long = inkWaves({ width: 375, height: 1600, waterline: 176 });

    expect(long.length).toBeGreaterThan(short.length);
    short.forEach((wave, index) => {
      expect(crest(long[index].path)).toBe(crest(wave.path));
      expect(long[index].tone).toBe(wave.tone);
    });
  });

  it("covers the scene past both edges, down to the bottom", () => {
    for (const { path } of inkWaves({
      width: 1440,
      height: 900,
      waterline: 234,
    })) {
      const [, left, right] =
        /^M(-?\d+) .*L(\d+) 900L\1 900Z$/.exec(path) ?? [];
      expect(Number(left)).toBeLessThan(0);
      expect(Number(right)).toBeGreaterThan(1440);
    }
  });

  it("ends when the height is not a number, instead of adding waves forever", () => {
    expect(inkWaves({ width: 375, height: NaN, waterline: 176 })).toEqual([]);
  });
});
