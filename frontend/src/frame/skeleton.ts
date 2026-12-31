/*
 * The dashboard's loading skeleton, as plain HTML: the first frame of index.html, React and Django's login page
 * all show it, and only one of them is React. Its look is in frame.css, with the real screen's own boxes.
 */
import { RING_BOX, RING_RADIUS } from "./ringShape";

const ROWS = 3;

const ROW =
  '<div class="frame-row"><span class="frame-badge"></span><span class="frame-row-text">' +
  '<span class="skeleton-name"></span><span class="skeleton-amount"></span></span></div>';

const RING =
  `<svg class="frame-ring" viewBox="0 0 ${RING_BOX} ${RING_BOX}" aria-hidden="true" focusable="false">` +
  `<circle class="frame-ring-track" cx="${RING_BOX / 2}" cy="${RING_BOX / 2}" r="${RING_RADIUS}"/></svg>`;

/** Longer than any wait; only keeps the number short. */
const CLOCK_WRAP_MS = 10_000_000;

/** Where the pulse is now. It counts from the clock, not from when a page drew it, so the next page carries it on. */
export const skeletonClock = () => `-${Date.now() % CLOCK_WRAP_MS}ms`;

const labelHtml = (month: string) =>
  `<span class="frame-label">Gastaste en ${month}</span>`;

/** The month's card, as MonthHero.tsx draws it. */
const cardHtml = (figures: string) =>
  '<div class="frame-month frame-glass" data-frame="hero"><div class="frame-month-stack">' +
  `${RING}<div class="frame-figures">${figures}</div></div></div>`;

/** The same card as MonthHero.tsx when the month could not load. */
export const errorCardHtml = (month: string) =>
  cardHtml(
    `<div class="frame-heading">${labelHtml(month)}` +
      '<span class="frame-total load-error-dash" aria-hidden="true">—</span></div>',
  );

/** @param month "diciembre", from monthName(). */
export function skeletonHtml(month: string): string {
  return (
    `<div class="skeleton" data-skeleton="" aria-hidden="true" style="--skeleton-clock:${skeletonClock()}">` +
    `<div class="frame-screen">` +
    cardHtml(
      `<div class="frame-heading">${labelHtml(month)}` +
        '<span class="frame-total"><span class="skeleton-total"></span></span></div>' +
        '<span class="frame-count skeleton-count"></span>',
    ) +
    '<div class="frame-sheet frame-glass" data-frame="sheet">' +
    `<p class="frame-title">Por categoría</p>${ROW.repeat(ROWS)}</div>` +
    "</div></div>"
  );
}
