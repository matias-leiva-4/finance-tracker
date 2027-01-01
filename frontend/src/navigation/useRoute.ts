import { useSyncExternalStore } from "react";
import { routeAt, routes, type Route } from "./routes";

/** history.pushState() tells nobody, so openRoute() does. */
const CHANGE = "finanzas:route";

function subscribe(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  window.addEventListener(CHANGE, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(CHANGE, onChange);
  };
}

/** The page of the current address. */
export const useRoute = (): Route =>
  useSyncExternalStore(subscribe, () => routeAt(window.location.pathname));

/** Goes to a page without loading the site again. It opens from its top, as a new page does. */
export function openRoute(route: Route): void {
  const { path } = routes[route];
  if (window.location.pathname !== path) {
    window.history.pushState(null, "", path);
    window.dispatchEvent(new Event(CHANGE));
  }
  window.scrollTo(0, 0);
}
