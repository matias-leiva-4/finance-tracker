import { useLayoutEffect, useState, type RefObject } from "react";
import { flushSync } from "react-dom";
import type { SceneSize } from "./inkWaves";

/** The sheet's box, in CSS px from the top left corner of the backdrop. */
export type SheetBox = { x: number; y: number; width: number; height: number };

export type InkScene = SceneSize & { sheet: SheetBox | null };

type Elements = {
  page: RefObject<HTMLElement | null>;
  hero: RefObject<HTMLElement | null>;
  /** Null while the screen has no sheet. */
  sheet: RefObject<HTMLElement | null>;
};

/** Layout jitters by 1/64 px between frames in WebKit; a change that small must not cost a drawing. */
const settle = (value: number) => Math.round(value * 10) / 10;

function measure({ page, hero, sheet }: Elements): InkScene | null {
  const box = page.current?.getBoundingClientRect();
  const heroBox = hero.current?.getBoundingClientRect();
  if (!box || !heroBox || box.width === 0 || box.height === 0) {
    return null;
  }
  const sheetBox = sheet.current?.getBoundingClientRect();
  return {
    width: box.width,
    height: box.height,
    waterline: Math.round(heroBox.bottom - box.top),
    sheet: sheetBox
      ? {
          x: settle(sheetBox.x - box.x),
          y: settle(sheetBox.y - box.y),
          width: settle(sheetBox.width),
          height: settle(sheetBox.height),
        }
      : null,
  };
}

/**
 * Measures the page for the backdrop and the lens: its size, the waterline where the hero ends, and the
 * sheet's place. Null until the page has a size. Measured before the first paint and in the same frame as
 * any later change, so the waves never arrive late. One observer for everything: a rotation changes all
 * three boxes and must cost one drawing.
 */
export function useInkScene(
  { page, hero, sheet }: Elements,
  hasSheet: boolean,
): InkScene | null {
  const [scene, setScene] = useState<InkScene | null>(null);

  useLayoutEffect(() => {
    const elements = { page, hero, sheet };
    let last: InkScene | null = null;
    const update = () => {
      const next = measure(elements);
      last = next;
      setScene(next);
    };
    update();
    const observer = new ResizeObserver(() => {
      // flushSync also flushes React's other pending work, so only call it for a real change.
      if (JSON.stringify(measure(elements)) !== JSON.stringify(last)) {
        flushSync(update);
      }
    });
    for (const { current } of [page, hero, sheet]) {
      if (current) {
        observer.observe(current);
      }
    }
    return () => observer.disconnect();
  }, [page, hero, sheet, hasSheet]);

  return scene;
}
