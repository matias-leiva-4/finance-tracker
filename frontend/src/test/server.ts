import { http, HttpResponse } from "msw/http";
import { setupServer } from "msw/node";
import type { DashboardSummary } from "../api/pendingFields";

export const DASHBOARD_URL = "/api/dashboard/";

export const dashboardSummaryFixture: DashboardSummary = {
  month_total: 13480,
  expense_count: 3,
  category_totals: [
    { category: "Supermercado", icon: "cart", total: 8990 },
    { category: null, icon: "tag", total: 4490 },
  ],
};

export const emptyMonthFixture: DashboardSummary = {
  month_total: 0,
  expense_count: 0,
  category_totals: [],
};

export const server = setupServer();

/** Serves the dashboard endpoint with the given status and counts the hits. */
export function serveDashboard(status: number, body: unknown = {}) {
  const calls = { count: 0 };
  server.use(
    http.get(DASHBOARD_URL, () => {
      calls.count += 1;
      return HttpResponse.json(body as never, { status });
    }),
  );
  return calls;
}
