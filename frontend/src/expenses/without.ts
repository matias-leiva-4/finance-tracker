import type { DashboardSummary } from "../api/useDashboardSummary";
import type { Expense, ExpenseDay } from "../api/useExpenseList";
import { chileDay } from "../format/chileTime";

const sumOf = (expenses: Expense[]) =>
  expenses.reduce((sum, { amount }) => sum + amount, 0);

/** The list as it will be without `gone`: also each day's total, and no empty days. */
export function daysWithout(
  days: ExpenseDay[],
  gone: readonly Expense[],
): ExpenseDay[] {
  if (gone.length === 0) {
    return days;
  }
  const ids = new Set(gone.map(({ id }) => id));
  return days.flatMap((day) => {
    const removed = day.expenses.filter(({ id }) => ids.has(id));
    if (removed.length === 0) {
      return [day];
    }
    const expenses = day.expenses.filter(({ id }) => !ids.has(id));
    return expenses.length === 0
      ? []
      : [{ ...day, total: day.total - sumOf(removed), expenses }];
  });
}

/**
 * A month's summary as the API will answer it without `gone`.
 * @param month The month it is of, "2026-12".
 */
export function summaryWithout(
  summary: DashboardSummary,
  gone: readonly Expense[],
  month: string,
): DashboardSummary {
  const removed = gone.filter(({ occurred_at }) =>
    chileDay(new Date(occurred_at)).startsWith(month),
  );
  if (removed.length === 0) {
    return summary;
  }
  return {
    month_total: summary.month_total - sumOf(removed),
    expense_count: summary.expense_count - removed.length,
    category_totals: summary.category_totals
      .map((line) => ({
        ...line,
        total:
          line.total -
          sumOf(
            removed.filter(
              ({ category }) => (category?.name ?? null) === line.category,
            ),
          ),
      }))
      .filter(({ total }) => total > 0)
      // A stable sort: a tie keeps the API's order.
      .sort((a, b) => b.total - a.total),
  };
}
