import { waterlineBehind, type SceneSize } from "./inkWaves";

/**
 * Measures the page for the backdrop: its size, and the waterline behind its first part (the month's card, or a
 * page's title), marked with `data-frame="hero"`. Null while it has no size.
 */
export function measureScene(page: HTMLElement): SceneSize | null {
  const box = page.getBoundingClientRect();
  const card = page
    .querySelector('[data-frame="hero"]')
    ?.getBoundingClientRect();
  if (!card || box.width === 0 || box.height === 0) {
    return null;
  }
  return {
    width: box.width,
    height: box.height,
    waterline: waterlineBehind(card.top - box.top, card.width),
  };
}
