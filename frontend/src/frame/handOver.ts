/*
 * The month that the login has just drawn, for the page that comes next, so it opens with the same picture. It goes
 * through this tab's storage, and whoever reads it takes it away: nothing of a session may stay readable after it.
 */
import type { components } from "../api/schema";

type Month = {
  summary: components["schemas"]["DashboardSummary"];
  /** The page Resumen, from monthHtml(). */
  html: string;
};
type HandedMonth = Month & { /** When it was handed over. */ at: number };

declare global {
  interface Window {
    /** Where the first frame leaves it for React. */
    finanzasMonth?: HandedMonth;
  }
}

const KEY = "finanzas:month";

/** Longer than any page load. Something older was meant for a page that never came. */
const MAX_AGE_MS = 60_000;

export function handOver(month: Month): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ ...month, at: Date.now() }));
  } catch {
    // Storage may be blocked: the next page loads its own.
  }
}

/** The next page never came. */
export function dropHandOver(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Then there is nothing in it either.
  }
}

/** Reads it, once. */
export function takeHandOver(): HandedMonth | null {
  let month = window.finanzasMonth ?? null;
  delete window.finanzasMonth;
  try {
    month ??= JSON.parse(
      sessionStorage.getItem(KEY) ?? "null",
    ) as HandedMonth | null;
  } catch {
    // Blocked, or not ours.
  }
  dropHandOver();
  return month && Date.now() - month.at < MAX_AGE_MS ? month : null;
}
