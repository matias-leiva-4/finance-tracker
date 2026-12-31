/*
 * The dashboard's loading skeleton, as plain HTML: the first frame of index.html, React and Django's login page
 * all show it, and only one of them is React. Its look is in frame.css, with the real screen's own boxes.
 */
import { contactlessWaves } from "./contactless";

const ROWS = 3;

const ROW =
  '<div class="frame-row"><span class="skeleton-name"></span><span class="skeleton-amount"></span>' +
  '<span class="frame-meter"></span></div>';

const MARK =
  '<svg class="frame-mark" viewBox="0 0 44 44" fill="none" aria-hidden="true" focusable="false">' +
  contactlessWaves.map((wave) => `<path d="${wave}"/>`).join("") +
  "</svg>";

/** Longer than any wait; only keeps the number short. */
const CLOCK_WRAP_MS = 10_000_000;

/** Where the pulse is now. It counts from the clock, not from when a page drew it, so the next page carries it on. */
export const skeletonClock = () => `-${Date.now() % CLOCK_WRAP_MS}ms`;

/** The month's card, as MonthHero.tsx draws it. */
export const cardHtml = (heading: string) =>
  `<div class="frame-hero frame-glass" data-frame="hero">${MARK}${heading}</div>`;

/** @param month "diciembre", from monthName(). */
export const headingHtml = (month: string) =>
  `<div class="frame-heading"><span class="frame-label">Gastado en ${month}</span>` +
  '<span class="frame-total"><span class="skeleton-total"></span></span></div>';

/** @param month "diciembre", from monthName(). */
export function skeletonHtml(month: string): string {
  return (
    `<div class="skeleton" data-skeleton="" aria-hidden="true" style="--skeleton-clock:${skeletonClock()}">` +
    `<div class="frame-screen">${cardHtml(headingHtml(month))}` +
    '<div class="frame-sheet frame-glass" data-frame="sheet">' +
    `<p class="frame-title">Por categoría</p>${ROW.repeat(ROWS)}</div>` +
    "</div></div>"
  );
}
