/**
 * Review data for screenshots (`VITE_DEMO=loaded|empty|error|loading npm run dev`), so the screen can be
 * rendered without Django. Development only: main.tsx imports this behind `import.meta.env.DEV`, so the
 * production build drops it.
 */
import gsap from "gsap";
import type { components } from "../api/schema";

type DashboardSummary = components["schemas"]["DashboardSummary"];

export const demoStates = ["loaded", "empty", "error", "loading"] as const;
export type DemoState = (typeof demoStates)[number];

export function isDemoState(value: unknown): value is DemoState {
  return demoStates.includes(value as DemoState);
}

const loadedMonth: DashboardSummary = {
  month_total: 325130,
  expense_count: 23,
  category_totals: [
    { category: "Supermercado", icon: "cart", total: 182450 },
    { category: "Transporte", icon: "bus", total: 64300 },
    { category: "Restaurantes", icon: "utensils", total: 41990 },
    { category: null, icon: "tag", total: 23500 },
    { category: "Farmacia", icon: "pill", total: 12890 },
  ],
};

const emptyMonth: DashboardSummary = {
  month_total: 0,
  expense_count: 0,
  category_totals: [],
};

function respond(state: DemoState): Promise<Response> {
  switch (state) {
    case "loaded":
      return Promise.resolve(Response.json(loadedMonth));
    case "empty":
      return Promise.resolve(Response.json(emptyMonth));
    case "error":
      return Promise.resolve(Response.json({}, { status: 500 }));
    case "loading":
      return new Promise(() => {});
  }
}

/**
 * Headless screenshot tools advance time in large virtual jumps, and GSAP's lag smoothing turns each jump
 * into 33 ms, so the entrance would be caught half-way. Review renders play it in real time instead.
 */
export function playMotionInRealTime(): void {
  gsap.ticker.lagSmoothing(0);
}

/** Answers the dashboard endpoint with the given state; every other request goes to the network. */
export function installDemoFetch(state: DemoState): void {
  const networkFetch = globalThis.fetch.bind(globalThis);
  globalThis.fetch = (input, init) => {
    const url = new URL(
      input instanceof Request ? input.url : String(input),
      window.location.href,
    );
    return url.pathname === "/api/dashboard/"
      ? respond(state)
      : networkFetch(input, init);
  };
}
