import { useQuery } from "@tanstack/react-query";
import { ApiError, apiClient } from "./client";
import { redirectToLogin } from "./redirectToLogin";

export const dashboardSummaryKey = ["dashboard-summary"] as const;

async function fetchDashboardSummary() {
  const { data, response } = await apiClient.GET("/api/dashboard/");
  if (response.status === 403) {
    redirectToLogin();
  }
  if (!response.ok || data === undefined) {
    throw new ApiError(response.status);
  }
  return data;
}

/** The current month's total and per-category totals. A 403 sends the user to login. */
export function useDashboardSummary() {
  return useQuery({
    queryKey: dashboardSummaryKey,
    queryFn: fetchDashboardSummary,
  });
}
