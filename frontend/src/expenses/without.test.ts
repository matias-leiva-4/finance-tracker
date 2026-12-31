import { describe, expect, it } from "vitest";
import {
  categories,
  dashboardSummaryFixture,
  expenseOn,
  pageOf,
} from "../test/server";
import { daysWithout, summaryWithout } from "./without";

const { supermercado, transporte } = categories;
const metro = expenseOn("2026-12-31", "Metro", 6490, transporte);
const uno = expenseOn("2026-12-31", "Supermercado Uno", 8990, supermercado);
const loose = expenseOn("2026-12-30", "Comercio", 4490, null);

describe("the list without some expenses", () => {
  it("takes them out of their day and its total, and the day when it was the last", () => {
    const { days } = pageOf([metro, uno, loose]);
    expect(daysWithout(days, [metro, loose])).toEqual([
      { date: "2026-12-31", total: 8990, expenses: [uno] },
    ]);
    expect(daysWithout(days, [])).toBe(days);
  });
});

describe("the month without some expenses", () => {
  const summary = {
    month_total: 19970,
    expense_count: 4,
    category_totals: [
      { category: "Supermercado", icon: "cart", total: 8990 },
      { category: "Transporte", icon: "bus", total: 6490 },
      { category: null, icon: "tag", total: 4490 },
    ],
  } as const;
  const month = { ...summary, category_totals: [...summary.category_totals] };

  it("has another total, count and categories, still ranked", () => {
    const part = { ...uno, amount: 5000 };
    expect(summaryWithout(month, [part, loose], "2026-12")).toEqual({
      month_total: 10480,
      expense_count: 2,
      category_totals: [
        { category: "Transporte", icon: "bus", total: 6490 },
        { category: "Supermercado", icon: "cart", total: 3990 },
      ],
    });
  });

  it("is the same when they are of another month in Chile", () => {
    const other = { ...uno, occurred_at: "2027-01-01T03:00:00Z" };
    expect(summaryWithout(month, [other], "2026-12")).toEqual(month);
    const last = { ...uno, occurred_at: "2027-01-01T02:59:00Z" };
    expect(summaryWithout(month, [last], "2026-12").expense_count).toBe(3);
    expect(summaryWithout(dashboardSummaryFixture, [], "2026-12")).toBe(
      dashboardSummaryFixture,
    );
  });
});
