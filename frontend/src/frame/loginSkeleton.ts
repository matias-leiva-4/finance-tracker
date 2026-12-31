/*
 * What Django's login page shows of the dashboard: its skeleton with the navigation, and the month itself when it
 * arrives in time. The login card gives way to it, and the next page opens with the same picture.
 * `npm run sync:login` bundles this file into expenses/static/expenses/skeleton.js.
 */
import type { components } from "../api/schema";
import { monthName } from "../format/chileTime";
import { monthHtml } from "./month";
import { navigationHtml } from "./navigation";
import { isSidebarCollapsed, setSidebarCollapsed } from "./sidebar";
import { skeletonHtml } from "./skeleton";

export { dropHandOver, handOver } from "./handOver";

type Summary = components["schemas"]["DashboardSummary"];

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

/** Puts the month in the skeleton's place, as invisible as it was. Returns what the next page needs. */
export function showMonth(skeleton: HTMLElement, summary: Summary) {
  const html = monthHtml(summary, monthName(new Date()));
  // It is no longer waiting: no blocks, no pulse.
  skeleton.removeAttribute("data-skeleton");
  skeleton.querySelector(".frame-screen")!.outerHTML = html;
  return { summary, html };
}
