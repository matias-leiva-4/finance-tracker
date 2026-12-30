import { describe, expect, it } from "vitest";
import { lensMargin, refractEdges } from "./refractEdges";

const SIZE = 100;
const lens = { radius: 20, bezel: 16, depth: 40, scale: 1 };

const MARGIN = lensMargin(lens);

/** Red grows with x, so a pixel's red says which column of the backdrop it was read from. */
function ramp() {
  const side = SIZE + 2 * MARGIN;
  const data = new Uint8ClampedArray(side * side * 4);
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      data.set([x, 0, 0, 255], (y * side + x) * 4);
    }
  }
  return { width: side, height: side, data };
}

const blank = () => ({
  width: SIZE,
  height: SIZE,
  data: new Uint8ClampedArray(SIZE * SIZE * 4),
});

const pixel = (image: ReturnType<typeof ramp>, x: number, y: number) =>
  image.data.subarray((y * SIZE + x) * 4, (y * SIZE + x) * 4 + 4);

describe("refractEdges", () => {
  it("leaves the middle empty, so the real backdrop shows through it", () => {
    const out = blank();
    refractEdges(ramp(), out, lens);
    expect([...pixel(out, 50, 50)]).toEqual([0, 0, 0, 0]);
  });

  /** The backdrop column each pixel of the middle row shows, with 0 at the sheet's left edge. */
  function columns() {
    const out = blank();
    refractEdges(ramp(), out, lens);
    return (x: number) => pixel(out, x, 50)[0] - MARGIN;
  }

  it("bends the edge: the closer to the rim, the further out it reads", () => {
    const column = columns();
    expect(column(1)).toBeLessThan(-10);
    expect(column(1) - 1).toBeLessThan(column(6) - 6);
    expect(column(6)).toBeLessThan(6);
    // The right edge mirrors it.
    expect(column(98)).toBeGreaterThan(110);
  });

  it("never folds the image back, which would turn a wave crest into a stray blob", () => {
    const column = columns();
    for (let x = 1; x < 16; x++) {
      expect(column(x)).toBeGreaterThanOrEqual(column(x - 1));
    }
  });

  it("meets the untouched middle without a step", () => {
    expect(Math.abs(columns()(15) - 15)).toBeLessThanOrEqual(1);
  });
});
