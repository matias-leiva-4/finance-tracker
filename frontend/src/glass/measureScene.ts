import { waterlineBehind, type SceneSize } from "./inkWaves";

export type FramePart = "hero" | "sheet";

/**
 * A part of the page, marked with `data-frame`. While the skeleton fades over the data there are two of each:
 * the real one comes first in the page, and it is the one that counts.
 */
export function framePart(
  root: HTMLElement,
  part: FramePart,
): HTMLElement | null {
  return root.querySelector<HTMLElement>(`[data-frame="${part}"]`);
}

/** Measures the page for the backdrop: its size, and the waterline behind the card. Null while it has no size. */
export function measureScene(page: HTMLElement): SceneSize | null {
  const box = page.getBoundingClientRect();
  const card = framePart(page, "hero")?.getBoundingClientRect();
  if (!card || box.width === 0 || box.height === 0) {
    return null;
  }
  return {
    width: box.width,
    height: box.height,
    waterline: waterlineBehind(card.top - box.top, card.width),
  };
}
