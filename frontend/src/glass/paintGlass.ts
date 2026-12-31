import { drawLens } from "./drawLens";
import type { SheetBox } from "./measureScene";

export const SOLID_GLASS = "(prefers-reduced-transparency: reduce)";

/**
 * Turns a sheet to clear glass. The CSS sheet is solid; only after the lens is drawn does it get
 * `data-glass="clear"`, so without a canvas, after a failed drawing or under reduced transparency the solid
 * sheet simply stays.
 */
export function paintGlass(
  sheet: HTMLElement,
  lens: HTMLCanvasElement,
  box: SheetBox | null,
  backdrop: { width: number; waterline: number },
): void {
  const isClear =
    box !== null &&
    !window.matchMedia(SOLID_GLASS).matches &&
    drawLens(lens, sheet, box, backdrop);
  if (isClear) {
    sheet.dataset.glass = "clear";
  } else {
    delete sheet.dataset.glass;
  }
}
