/*
 * The dashboard's skeleton for Django's login page: the login card becomes its month card, and the rest appears
 * under it. `npm run sync:login` bundles this file into expenses/static/expenses/skeleton.js.
 */
import { monthName } from "../dashboard/monthName";
import { headingHtml, skeletonClock, skeletonHtml } from "./skeleton";

/** Adds the skeleton to the page, ready but invisible. The page must be as wide as the dashboard's. */
export function addSkeleton(page: HTMLElement): HTMLElement {
  page.insertAdjacentHTML("beforeend", skeletonHtml(monthName(new Date())));
  const skeleton = page.lastElementChild as HTMLElement;
  skeleton.style.visibility = "hidden";
  return skeleton;
}

/** Puts the month card's content in the login card, which must be about to be shown: its pulse starts then. */
export function addMonth(card: HTMLElement): HTMLElement {
  card.style.setProperty("--skeleton-clock", skeletonClock());
  card.insertAdjacentHTML("beforeend", headingHtml(monthName(new Date())));
  return card.lastElementChild as HTMLElement;
}
