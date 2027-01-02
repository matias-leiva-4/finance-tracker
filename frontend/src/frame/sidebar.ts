/*
 * Whether the Mac's sidebar is collapsed to its icons. It is remembered in this browser, and written on <html> so
 * that frame.css can make room for it on every page: React, the first frame and the login's skeleton.
 */
const KEY = "finanzas:sidebar";
const COLLAPSED = "collapsed";

export function isSidebarCollapsed(): boolean {
  try {
    return localStorage.getItem(KEY) === COLLAPSED;
  } catch {
    // Storage may be blocked: then it only lasts as long as the page.
    return document.documentElement.dataset.sidebar === COLLAPSED;
  }
}

export function setSidebarCollapsed(isCollapsed: boolean): void {
  if (isCollapsed) {
    document.documentElement.dataset.sidebar = COLLAPSED;
  } else {
    delete document.documentElement.dataset.sidebar;
  }
  try {
    if (isCollapsed) {
      localStorage.setItem(KEY, COLLAPSED);
    } else {
      localStorage.removeItem(KEY);
    }
  } catch {
    // See above.
  }
}
