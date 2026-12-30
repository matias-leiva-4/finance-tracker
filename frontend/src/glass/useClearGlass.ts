import { useLayoutEffect, type RefObject } from "react";
import { drawLens } from "./drawLens";
import { useMediaQuery } from "./useMediaQuery";
import type { InkScene } from "./useInkScene";

/**
 * Turns the sheet to clear glass. The CSS sheet is solid; only after the lens is drawn does it get
 * `data-glass="clear"`, so without a canvas, after a failed drawing or under reduced transparency the solid
 * sheet simply stays. Draws once per size, position or colour scheme, never per frame: the backdrop scrolls
 * with the page, so scrolling needs no redraw.
 */
export function useClearGlass(
  sheetRef: RefObject<HTMLElement | null>,
  lensRef: RefObject<HTMLCanvasElement | null>,
  scene: InkScene | null,
): void {
  const dark = useMediaQuery("(prefers-color-scheme: dark)");
  const solid = useMediaQuery("(prefers-reduced-transparency: reduce)");
  // Plain values, and not the page's height: a page that grows, or iOS hiding its toolbar, changes nothing
  // behind the sheet.
  const { width: sceneWidth, waterline } = scene ?? {};
  const { x, y, width, height } = scene?.sheet ?? {};

  useLayoutEffect(() => {
    const sheet = sheetRef.current;
    const lens = lensRef.current;
    if (!sheet || !lens) {
      return;
    }
    const isClear =
      !solid &&
      sceneWidth !== undefined &&
      waterline !== undefined &&
      x !== undefined &&
      y !== undefined &&
      width !== undefined &&
      height !== undefined &&
      drawLens(
        lens,
        sheet,
        { x, y, width, height },
        { width: sceneWidth, waterline },
      );
    if (isClear) {
      sheet.dataset.glass = "clear";
    } else {
      delete sheet.dataset.glass;
    }
    // `dark` is not read here: the colours come from the tokens, which change with it.
  }, [
    sheetRef,
    lensRef,
    solid,
    dark,
    sceneWidth,
    waterline,
    x,
    y,
    width,
    height,
  ]);
}
