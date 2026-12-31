/*
 * The dashboard's loading skeleton, as plain HTML: the first frame of index.html, React and Django's login page
 * all show it, and only one of them is React. Its look is in frame.css, with the real screen's own boxes.
 */

const ROWS = 3;

const ROW =
  '<div class="frame-row"><span class="skeleton-name"></span><span class="skeleton-amount"></span>' +
  '<span class="frame-meter"></span></div>';

/** Longer than any wait; only keeps the number short. */
const CLOCK_WRAP_MS = 10_000_000;

/**
 * @param month "diciembre", from monthName().
 * The pulse counts from the clock, not from when this page drew it, so the next page carries it on.
 */
export function skeletonHtml(month: string): string {
  return (
    `<div class="skeleton" data-skeleton="" aria-hidden="true" style="--skeleton-clock:-${Date.now() % CLOCK_WRAP_MS}ms">` +
    '<div class="frame-screen">' +
    '<div class="frame-hero" data-frame="hero"><div class="frame-heading">' +
    `<span class="frame-label">Gastado en ${month}</span><span class="skeleton-total"></span>` +
    "</div></div>" +
    '<div class="frame-sheet" data-frame="sheet"><canvas class="frame-lens" data-frame="lens"></canvas>' +
    `<p class="frame-title">Por categoría</p>${ROW.repeat(ROWS)}</div>` +
    "</div></div>"
  );
}
