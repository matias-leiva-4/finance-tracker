/**
 * Review data for screenshots (`VITE_DEMO=loaded npm run dev`, then `/?demo=many` for another state), so the
 * screen can be rendered without Django. Development only: main.tsx imports this behind `import.meta.env.DEV`, so the
 * production build drops it.
 */
import gsap from "gsap";
import type { CategoryTotal, DashboardSummary } from "../api/pendingFields";

const demoStates = [
  "loaded",
  "one",
  "many",
  "long",
  "empty",
  "error",
  "loading",
] as const;
type DemoState = (typeof demoStates)[number];

export function isDemoState(value: unknown): value is DemoState {
  return demoStates.includes(value as DemoState);
}

type Row = [category: string | null, icon: string, total: number];

const monthOf = (expense_count: number, rows: Row[]): DashboardSummary => ({
  month_total: rows.reduce((sum, [, , total]) => sum + total, 0),
  expense_count,
  category_totals: rows.map(([category, icon, total]): CategoryTotal => ({
    category,
    icon,
    total,
  })),
});

const months: Record<
  Exclude<DemoState, "error" | "loading">,
  DashboardSummary
> = {
  loaded: monthOf(23, [
    ["Supermercado", "cart", 182450],
    ["Transporte", "bus", 64300],
    ["Restaurantes", "utensils", 41990],
    [null, "tag", 23500],
    ["Farmacia", "pill", 12890],
  ]),
  one: monthOf(1, [["Supermercado", "cart", 24990]]),
  many: monthOf(148, [
    ["Hogar", "house", 420000],
    ["Supermercado", "cart", 182450],
    ["Transporte", "bus", 64300],
    ["Restaurantes", "utensils", 41990],
    [null, "tag", 33500],
    ["Cuentas", "bolt", 32900],
    ["Entretención", "ticket", 28000],
    ["Cuidado personal", "scissors", 19990],
    ["Suscripciones", "repeat", 16480],
    ["Deporte", "dumbbell", 14900],
    ["Educación", "book", 9990],
    ["Viajes", "plane", 1200],
  ]),
  long: monthOf(1204, [
    ["Viajes", "plane", 7300000],
    ["Hogar", "house", 5100000],
    ["Supermercado", "cart", 91000],
    ["Entretención", "ticket", 6000],
    ["Restaurantes", "utensils", 3000],
  ]),
  empty: monthOf(0, []),
};

function respond(state: DemoState): Promise<Response> {
  switch (state) {
    case "error":
      return Promise.resolve(Response.json({}, { status: 500 }));
    case "loading":
      return new Promise(() => {});
    default:
      return Promise.resolve(Response.json(months[state]));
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
