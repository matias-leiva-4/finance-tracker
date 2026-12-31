import { useLayoutEffect, type RefObject } from "react";
import { framePart, type InkScene } from "./measureScene";
import { paintGlass, SOLID_GLASS } from "./paintGlass";
import { useMediaQuery } from "./useMediaQuery";

/**
 * Paints the clear glass of a sheet (paintGlass.ts). Draws once per size, position or
 * colour scheme, never per frame: the backdrop scrolls with the page, so scrolling needs no redraw.
 */
export function useClearGlass(
  sheetRef: RefObject<HTMLElement | null>,
  scene: InkScene | null,
): void {
  const dark = useMediaQuery("(prefers-color-scheme: dark)");
  const solid = useMediaQuery(SOLID_GLASS);
  // Plain values, and not the page's height: a page that grows, or iOS hiding its toolbar, changes nothing
  // behind the sheet.
  const { width: sceneWidth, waterline } = scene ?? {};
  const { x, y, width, height } = scene?.sheet ?? {};

  useLayoutEffect(() => {
    const sheet = sheetRef.current;
    const lens = sheet && framePart<HTMLCanvasElement>(sheet, "lens");
    if (!lens) {
      return;
    }
    const isMeasured =
      x !== undefined &&
      y !== undefined &&
      width !== undefined &&
      height !== undefined;
    paintGlass(sheet, lens, isMeasured ? { x, y, width, height } : null, {
      width: sceneWidth ?? 0,
      waterline: waterline ?? 0,
    });
    // `dark` and `solid` are not read here: the colours come from the tokens, which change with the first,
    // and paintGlass asks for the second.
  }, [sheetRef, solid, dark, sceneWidth, waterline, x, y, width, height]);
}
