import {
  keepPreviousData,
  notifyManager,
  useInfiniteQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from "@tanstack/react-query";
import { useCallback, useEffect, useSyncExternalStore } from "react";
import { apiClient } from "./client";
import { load } from "./load";
import type { components } from "./schema";

export type Expense = components["schemas"]["Expense"];
type ExpensePage = components["schemas"]["ExpensePage"];
export type ExpenseDay = components["schemas"]["ExpenseDay"];

export const expenseListKey = ["expenses"] as const;

/**
 * The expenses by day, newest first, a page of whole days at a time. Each search is a query of its own, so an
 * answer that arrives late belongs to a search nobody is looking at; until the new one arrives, the last stays.
 */
export function useExpenseList(search: string) {
  return useInfiniteQuery({
    queryKey: [...expenseListKey, search],
    queryFn: (context) => {
      const query = {
        ...(search && { search }),
        ...(context.pageParam && { before: context.pageParam }),
      };
      return load(context, (signal) =>
        apiClient.GET("/api/expenses/", { params: { query }, signal }),
      );
    },
    initialPageParam: null as string | null,
    getNextPageParam: ({ next_before }) => next_before,
    placeholderData: keepPreviousData,
  });
}

/** The expense as the API last gave it: its category can change without anyone opening it. */
export function latestOf(client: QueryClient, expense: Expense): Expense {
  let latest = expense;
  let latestAt = 0;
  const lists = client
    .getQueryCache()
    .findAll({ queryKey: expenseListKey })
    .map(({ state }) => state);
  for (const { data, dataUpdatedAt } of lists) {
    const found = (data as InfiniteData<ExpensePage> | undefined)?.pages
      .flatMap(({ days }) => days)
      .flatMap(({ expenses }) => expenses)
      .find(({ id }) => id === expense.id);
    if (found && dataUpdatedAt >= latestAt) {
      latest = found;
      latestAt = dataUpdatedAt;
    }
  }
  return latest;
}

/** The same for what is on the screen: it is drawn again when a list brings another version of one of them. */
export function useLatest(expenses: readonly Expense[]): Expense[] {
  const client = useQueryClient();
  const latest = useSyncExternalStore(
    useCallback(
      (redraw) =>
        client.getQueryCache().subscribe(notifyManager.batchCalls(redraw)),
      [client],
    ),
    // As text, so that it only changes when what it says does.
    () => JSON.stringify(expenses.map((expense) => latestOf(client, expense))),
  );
  const isEmpty = expenses.length === 0;
  useEffect(() => {
    if (!isEmpty) {
      // Leaving the list cancels its request. The version that was on its way is still needed here.
      void client.refetchQueries({
        queryKey: expenseListKey,
        type: "inactive",
        predicate: ({ state }) => state.isInvalidated,
      });
    }
  }, [client, isEmpty]);
  return JSON.parse(latest) as Expense[];
}
