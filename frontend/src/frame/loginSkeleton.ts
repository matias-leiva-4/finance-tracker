/*
 * The dashboard's skeleton for Django's login page: the login card gives way to it. `npm run sync:login` bundles this file into expenses/static/expenses/skeleton.js.
 */
import { monthName } from "../dashboard/monthName";
import { skeletonHtml } from "./skeleton";

/** Adds the skeleton to the page, ready but invisible. The page must be as wide as the dashboard's. */
export function addSkeleton(page: HTMLElement): HTMLElement {
  page.insertAdjacentHTML("beforeend", skeletonHtml(monthName(new Date())));
  const skeleton = page.lastElementChild as HTMLElement;
  skeleton.style.visibility = "hidden";
  return skeleton;
}
