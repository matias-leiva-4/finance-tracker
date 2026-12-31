import { useLayoutEffect, useState, type RefObject } from "react";
import { flushSync } from "react-dom";
import { framePart, measureScene, type InkScene } from "./measureScene";

/**
 * The page as measureScene() sees it. Null until the page has a size. Measured before the first paint and in
 * the same frame as any later change, so the waves never arrive late. One observer for everything: a rotation
 * changes all the boxes and must cost one drawing.
 *
 * @param view Which state the screen shows: another one brings other elements to measure.
 */
export function useInkScene(
  pageRef: RefObject<HTMLElement | null>,
  view: string,
): InkScene | null {
  const [measured, setMeasured] = useState<{
    view: string;
    scene: InkScene | null;
  } | null>(null);

  useLayoutEffect(() => {
    const page = pageRef.current;
    if (!page) {
      return;
    }
    let last: InkScene | null = null;
    const update = () => {
      last = measureScene(page);
      setMeasured({ view, scene: last });
    };
    update();
    const observer = new ResizeObserver(() => {
      // flushSync also flushes React's other pending work, so only call it for a real change.
      if (JSON.stringify(measureScene(page)) !== JSON.stringify(last)) {
        flushSync(update);
      }
    });
    for (const element of [
      page,
      framePart(page, "hero"),
      framePart(page, "sheet"),
    ]) {
      if (element) {
        observer.observe(element);
      }
    }
    return () => observer.disconnect();
  }, [pageRef, view]);

  // Another view's boxes would only cost a drawing that nobody sees.
  return measured?.view === view ? measured.scene : null;
}
