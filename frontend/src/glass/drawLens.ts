import { inkWaves } from "./inkWaves";
import { lensMargin, refractEdges } from "./refractEdges";
import type { SheetBox } from "./measureScene";

/** Sharper than 3x is not visible, and every step costs memory. */
const MAX_SCALE = 3;

type Backdrop = { width: number; waterline: number };

/**
 * Paints the refracted edges of `sheet` on its canvas. The backdrop is redrawn from the same geometry and
 * colours as the one on the page, so nothing is read back from the screen. Returns false when this browser
 * cannot do it; the caller then keeps the solid sheet.
 */
export function drawLens(
  canvas: HTMLCanvasElement,
  sheet: HTMLElement,
  box: SheetBox,
  backdrop: Backdrop,
): boolean {
  try {
    const scale = Math.min(window.devicePixelRatio || 1, MAX_SCALE);
    const width = Math.round(box.width * scale);
    const height = Math.round(box.height * scale);
    const style = getComputedStyle(sheet);
    const token = (name: string) => style.getPropertyValue(name).trim();
    const shape = {
      radius: Number.parseFloat(token("--glass-sheet-radius")),
      bezel: Number.parseFloat(token("--glass-sheet-bezel")),
      depth: Number.parseFloat(token("--glass-sheet-refraction")),
      scale,
    };
    if (![shape.radius, shape.bezel, shape.depth].every(Number.isFinite)) {
      return false;
    }
    const margin = lensMargin(shape);

    // The backdrop behind the sheet and a little around it, where the rim looks.
    const copy = document.createElement("canvas");
    copy.width = width + 2 * margin;
    copy.height = height + 2 * margin;
    const scene = copy.getContext("2d", { willReadFrequently: true });
    const lens = canvas.getContext("2d");
    if (!scene || !lens || width === 0 || height === 0) {
      return false;
    }
    scene.fillStyle = token("--color-surface-base");
    scene.fillRect(0, 0, copy.width, copy.height);
    scene.translate(margin, margin);
    scene.scale(width / box.width, height / box.height);
    scene.translate(-box.x, -box.y);
    for (const { tone, path } of inkWaves({
      width: backdrop.width,
      height: box.y + box.height + shape.depth * 2,
      waterline: backdrop.waterline,
    })) {
      scene.fillStyle = token(`--color-backdrop-wave-${tone}`);
      scene.fill(new Path2D(path));
    }

    const bent = lens.createImageData(width, height);
    refractEdges(
      scene.getImageData(0, 0, copy.width, copy.height),
      bent,
      shape,
    );
    canvas.width = width;
    canvas.height = height;
    lens.putImageData(bent, 0, 0);
    return true;
  } catch {
    return false;
  }
}
