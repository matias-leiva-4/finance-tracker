import { http, HttpResponse } from "msw/http";
import { setupServer } from "msw/node";
import type { components } from "../api/schema";

type Schemas = components["schemas"];
export type DashboardSummary = Schemas["DashboardSummary"];
export type Expense = Schemas["Expense"];
export type ExpensePage = Schemas["ExpensePage"];

export const DASHBOARD_URL = "/api/dashboard/";
export const EXPENSES_URL = "/api/expenses/";
export const CATEGORIES_URL = "/api/categories/";
export const LOGOUT_URL = "/accounts/logout/";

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

export const categories = {
  supermercado: { id: 1, name: "Supermercado", icon: "cart" },
  transporte: { id: 2, name: "Transporte", icon: "bus" },
} as const satisfies Record<string, Schemas["Category"]>;

let lastId = 0;

/** An expense at noon in Chile. */
export function expenseOn(
  day: string,
  merchant: string,
  amount: number,
  category: Expense["category"] = categories.supermercado,
): Expense {
  lastId += 1;
  return {
    id: lastId,
    amount,
    merchant,
    occurred_at: `${day}T12:00:00-03:00`,
    source: "shortcut",
    category,
  };
}

/** What the API answers for these expenses, newest first: whole days, each with its total. */
export function pageOf(
  expenses: Expense[],
  next_before: string | null = null,
): ExpensePage {
  const days = new Map<string, Expense[]>();
  for (const expense of expenses) {
    const date = expense.occurred_at.slice(0, 10);
    days.set(date, [...(days.get(date) ?? []), expense]);
  }
  return {
    days: Array.from(days, ([date, ofDay]) => ({
      date,
      total: ofDay.reduce((sum, { amount }) => sum + amount, 0),
      expenses: ofDay,
    })),
    next_before,
  };
}

type Query = { search: string; before: string };

/** Serves the list. `answer` returns a page, or the status of an error. Returns the queries it received. */
export function serveExpenses(
  answer: (
    query: Query,
  ) => ExpensePage | number | Promise<ExpensePage | number>,
) {
  const queries: Query[] = [];
  server.use(
    http.get(EXPENSES_URL, async ({ request }) => {
      const params = new URL(request.url).searchParams;
      const query = {
        search: params.get("search") ?? "",
        before: params.get("before") ?? "",
      };
      queries.push(query);
      const body = await answer(query);
      return typeof body === "number"
        ? HttpResponse.json({}, { status: body })
        : HttpResponse.json(body);
    }),
  );
  return queries;
}

/** Serves the categories, or the status of an error. */
export function serveCategories(answer: Schemas["Category"][] | number) {
  server.use(
    http.get(CATEGORIES_URL, () =>
      typeof answer === "number"
        ? HttpResponse.json({}, { status: answer })
        : HttpResponse.json(answer),
    ),
  );
}
