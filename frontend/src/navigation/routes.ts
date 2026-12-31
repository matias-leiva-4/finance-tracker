/** The pages of the app. index.html's first frame reads this too, so it must stay small and free of React. */
export const routes = {
  summary: { path: "/", name: "Resumen" },
  expenses: { path: "/gastos", name: "Gastos" },
} as const;

export type Route = keyof typeof routes;

/** An unknown address shows the summary, as the only page did before there were two. */
export const routeAt = (path: string): Route =>
  path.replace(/\/+$/, "") === routes.expenses.path ? "expenses" : "summary";

export const titleOf = (route: Route) => `${routes[route].name} · Finanzas`;
