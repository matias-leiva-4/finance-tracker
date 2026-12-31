import { useQuery } from "@tanstack/react-query";
import { apiClient } from "./client";
import { load } from "./load";

export const dashboardSummaryKey = ["dashboard-summary"] as const;

/** The current month's total, its number of expenses and its totals per category. */
export function useDashboardSummary() {
  return useQuery({
    queryKey: dashboardSummaryKey,
    queryFn: (context) =>
      load(context, (signal) => apiClient.GET("/api/dashboard/", { signal })),
  });
}
