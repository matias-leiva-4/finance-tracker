import { queryOptions, useQuery } from "@tanstack/react-query";
import { apiClient } from "./client";
import { deletionsSettled } from "./deletions";
import { load } from "./load";
import type { components } from "./schema";

export type DashboardSummary = components["schemas"]["DashboardSummary"];

export const dashboardSummaryKey = ["dashboard-summary"] as const;

export const dashboardSummaryOptions = queryOptions({
  queryKey: dashboardSummaryKey,
  queryFn: async (context) => {
    const { signal } = context;
    await deletionsSettled();
    signal.throwIfAborted();
    return load(context, (limit) =>
      apiClient.GET("/api/dashboard/", { signal: limit }),
    );
  },
});

/** The current month's total, its number of expenses and its totals per category. */
export const useDashboardSummary = () => useQuery(dashboardSummaryOptions);
