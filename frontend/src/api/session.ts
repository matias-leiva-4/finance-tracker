import { useSyncExternalStore } from "react";
import { routeAt, routes } from "../navigation/routes";
import { navigateTo, stopNavigation } from "./navigation";
import { LOGIN_PATH } from "./signOut";

/** A page still here this long after it was sent to the login has lost its way out. */
const LEAVING_MS = 15_000;

/**
 * "leaving": the session is over and the browser is on its way to the login. "stuck": it never left; nothing tells
 * a page that its navigation failed. In both, App shows nothing of what was loaded.
 */
type Session = {
  state: "open" | "leaving" | "stuck";
  /** Changes when the screens must start again from nothing. */
  visit: number;
};

let session: Session = { state: "open", visit: 0 };
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function set(next: Session) {
  session = next;
  listeners.forEach((listener) => listener());
}

function leaveTo(url: string) {
  if (session.state === "leaving") {
    return;
  }
  clearTimeout(timer);
  timer = setTimeout(() => set({ ...session, state: "stuck" }), LEAVING_MS);
  set({ ...session, state: "leaving" });
  navigateTo(url);
}

/** The session is over: to Django's login, which brings the person back to this page. */
export function leaveForLogin(): void {
  const { path } = routes[routeAt(window.location.pathname)];
  leaveTo(`${LOGIN_PATH}?next=${path}`);
}

/** The person signed out: to the login, which will open the app from its start. */
export const leaveSignedOut = () => leaveTo(LOGIN_PATH);

/** Starts again on this page. If there is no session, the first request says so. */
export function startAgain(): void {
  clearTimeout(timer);
  if (session.state === "stuck") {
    stopNavigation();
  }
  set({ state: "open", visit: session.visit + 1 });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useSession = (): Session =>
  useSyncExternalStore(subscribe, () => session);
