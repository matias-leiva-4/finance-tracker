/** The parts of ImageData this needs. */
type Pixels = { width: number; height: number; data: Uint8ClampedArray };

export type LensShape = {
  /** Corner radius, bezel width and refraction depth, in CSS px. */
  radius: number;
  bezel: number;
  depth: number;
  /** Canvas pixels per CSS px. */
  scale: number;
};

/** How much wider than the target the source must be on every side, in canvas pixels. */
export function lensMargin({ depth, scale }: LensShape): number {
  return Math.ceil(depth * scale) + 1;
}

/**
 * Bends `source` along the edges of a rounded rectangle, as the rounded rim of a thick clear pane does, and
 * writes the result to `target`. A pixel at the rim shows what lies `depth` further out; the bend fades to
 * nothing at `bezel`. Reading outwards never folds the image back on itself: reading inwards mirrors it, and
 * a wave crest near the edge turns into a stray blob. Everything deeper stays transparent in `target`: there
 * the page's own backdrop shows through, sharp and in place.
 */
export function refractEdges(
  source: Pixels,
  target: Pixels,
  shape: LensShape,
): void {
  const { radius, bezel, depth, scale } = shape;
  const { width: sourceWidth, data: from } = source;
  const { width, height, data: to } = target;
  const margin = lensMargin(shape);
  const rowLength = sourceWidth * 4;
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  const r = Math.min(radius * scale, halfWidth, halfHeight);
  const band = bezel * scale;
  const reach = depth * scale;
  // Past this distance from both ends of a row or column, the nearest edge is a straight one.
  const straight = Math.ceil(Math.max(r, band));

  for (let j = 0; j < height; j++) {
    const py = j + 0.5 - halfHeight;
    const qy = Math.abs(py) - (halfHeight - r);
    const isMiddleRow = j >= straight && j < height - straight;

    for (let i = 0; i < width; i++) {
      if (isMiddleRow && i === straight && width > 2 * straight) {
        i = width - straight;
      }
      const px = i + 0.5 - halfWidth;
      const qx = Math.abs(px) - (halfWidth - r);

      // Distance to the edge, and the outward direction (the corner's radius, or the nearest side's normal).
      let distance: number;
      let nx = 0;
      let ny = 0;
      if (qx > 0 && qy > 0) {
        const length = Math.hypot(qx, qy);
        distance = r - length;
        nx = (qx / length) * Math.sign(px);
        ny = (qy / length) * Math.sign(py);
      } else if (qx > qy) {
        distance = r - qx;
        nx = Math.sign(px);
      } else {
        distance = r - qy;
        ny = Math.sign(py);
      }
      if (distance >= band) {
        continue;
      }

      const t = 1 - Math.max(distance, 0) / band;
      const shift = (1 - Math.sqrt(1 - t * t)) * reach;
      const x = margin + i + nx * shift;
      const y = margin + j + ny * shift;

      // Bilinear, so the bent wave edges stay smooth.
      const x0 = Math.floor(x);
      const y0 = Math.floor(y);
      const fx = x - x0;
      const fy = y - y0;
      const a = (y0 * sourceWidth + x0) * 4;
      const wa = (1 - fx) * (1 - fy);
      const wb = fx * (1 - fy);
      const wc = (1 - fx) * fy;
      const wd = fx * fy;
      const out = (j * width + i) * 4;
      for (let channel = 0; channel < 4; channel++) {
        const k = a + channel;
        to[out + channel] =
          from[k] * wa +
          from[k + 4] * wb +
          from[k + rowLength] * wc +
          from[k + rowLength + 4] * wd;
      }
    }
  }
}
