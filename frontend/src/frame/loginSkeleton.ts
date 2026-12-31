/*
 * The dashboard's skeleton for Django's login page, behind the card that leaves. `npm run sync:login` bundles
 * this file into expenses/static/expenses/skeleton.js.
 */
import { monthName } from "../dashboard/monthName";
import { framePart, measureScene } from "../glass/measureScene";
import { paintGlass } from "../glass/paintGlass";
import { skeletonHtml } from "./skeleton";

/** Adds the skeleton to the page, ready but invisible. The page must be as wide as the dashboard's. */
export function addSkeleton(page: HTMLElement): HTMLElement {
  page.insertAdjacentHTML("beforeend", skeletonHtml(monthName(new Date())));
  const skeleton = page.lastElementChild as HTMLElement;
  skeleton.style.visibility = "hidden";
  const scene = measureScene(page);
  const sheet = framePart(skeleton, "sheet");
  const lens = framePart<HTMLCanvasElement>(skeleton, "lens");
  if (scene && sheet && lens) {
    paintGlass(sheet, lens, scene.sheet, scene);
  }
  return skeleton;
}
