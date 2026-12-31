/*
 * The dashboard's skeleton for Django's login page, with its navigation: the login card gives way to it.
 * `npm run sync:login` bundles this file into expenses/static/expenses/skeleton.js.
 */
import { monthName } from "../dashboard/monthName";
import { navigationHtml } from "./navigation";
import { isSidebarCollapsed, setSidebarCollapsed } from "./sidebar";
import { skeletonHtml } from "./skeleton";

/** Adds the skeleton to the page, ready but invisible. The page must be as wide as the dashboard's. */
export function addSkeleton(page: HTMLElement): HTMLElement {
  page.insertAdjacentHTML("beforeend", skeletonHtml(monthName(new Date())));
  const skeleton = page.lastElementChild as HTMLElement;
  const isCollapsed = isSidebarCollapsed();
  setSidebarCollapsed(isCollapsed);
  skeleton.insertAdjacentHTML(
    "afterbegin",
    navigationHtml("summary", isCollapsed),
  );
  // Only a picture: nothing in it can be used before the dashboard opens.
  skeleton.inert = true;
  skeleton.style.visibility = "hidden";
  return skeleton;
}
