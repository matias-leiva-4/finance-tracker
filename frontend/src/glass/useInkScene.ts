import { useLayoutEffect, useState, type RefObject } from "react";
import { flushSync } from "react-dom";
import type { SceneSize } from "./inkWaves";
import { measureScene } from "./measureScene";

/**
 * The page as measureScene() sees it. Null until the page has a size. Measured before the first paint and in
 * the same frame as any later change, so the waves never arrive late. Watching the page is enough: its first
 * part is as wide and as high up on every page and in every state.
 */
export function useInkScene(
  pageRef: RefObject<HTMLElement | null>,
): SceneSize | null {
  const [scene, setScene] = useState<SceneSize | null>(null);

  useLayoutEffect(() => {
    const page = pageRef.current;
    if (!page) {
      return;
    }
    let last: SceneSize | null = null;
    const update = () => {
      last = measureScene(page);
      setScene(last);
    };
    update();
    const observer = new ResizeObserver(() => {
      // flushSync also flushes React's other pending work, so only call it for a real change.
      if (JSON.stringify(measureScene(page)) !== JSON.stringify(last)) {
        flushSync(update);
      }
    });
    observer.observe(page);
    return () => observer.disconnect();
  }, [pageRef]);

  return scene;
}
