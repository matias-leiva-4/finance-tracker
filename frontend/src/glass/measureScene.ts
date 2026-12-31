import type { SceneSize } from "./inkWaves";

/** The sheet's box, in CSS px from the top left corner of the backdrop. */
export type SheetBox = { x: number; y: number; width: number; height: number };

/** `sheet` is null while the screen has none. */
export type InkScene = SceneSize & { sheet: SheetBox | null };

export type FramePart = "hero" | "sheet" | "lens";

/**
 * A part of the page, marked with `data-frame`. While the skeleton fades over the data there are two of each:
 * the real one comes first in the page, and it is the one that counts.
 */
export function framePart<T extends HTMLElement = HTMLElement>(
  root: HTMLElement,
  part: FramePart,
): T | null {
  return root.querySelector<T>(`[data-frame="${part}"]`);
}

/** Layout jitters by 1/64 px between frames in WebKit; a change that small must not cost a drawing. */
const settle = (value: number) => Math.round(value * 10) / 10;

/**
 * Measures the page for the backdrop and the lens: its size, the waterline where the hero ends, and the
 * sheet's place. Null while the page has no size.
 */
export function measureScene(page: HTMLElement): InkScene | null {
  const box = page.getBoundingClientRect();
  const hero = framePart(page, "hero")?.getBoundingClientRect();
  if (!hero || box.width === 0 || box.height === 0) {
    return null;
  }
  const sheet = framePart(page, "sheet")?.getBoundingClientRect();
  return {
    width: box.width,
    height: box.height,
    waterline: Math.round(hero.bottom - box.top),
    sheet: sheet
      ? {
          x: settle(sheet.x - box.x),
          y: settle(sheet.y - box.y),
          width: settle(sheet.width),
          height: settle(sheet.height),
        }
      : null,
  };
}
