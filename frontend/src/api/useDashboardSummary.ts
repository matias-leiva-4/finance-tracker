import { useQuery, type QueryFunctionContext } from "@tanstack/react-query";
import { ApiError, apiClient, TimeLimitError } from "./client";
import type { DashboardSummary } from "./pendingFields";
import { redirectToLogin } from "./redirectToLogin";

export const dashboardSummaryKey = ["dashboard-summary"] as const;

/**
 * For one load with all its automatic retries. The last retry waits 4 s, so the error is on screen within 20 s.
 */
const LIMIT_MS = 16_000;

let deadline = 0;

/** What is left for this attempt. The first attempt of a load starts the clock; its retries share it. */
function timeLeft({ client, queryKey }: QueryFunctionContext): number {
  if (!client.getQueryState(queryKey)?.fetchFailureCount) {
    deadline = performance.now() + LIMIT_MS;
  }
  return deadline - performance.now();
}

/** Rejects when `load` takes longer than `ms`, and drops its request. */
async function withLimit<T>(
  ms: number,
  load: (signal: AbortSignal) => Promise<T>,
): Promise<T> {
  if (ms <= 0) {
    throw new TimeLimitError();
  }
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(new TimeLimitError()), ms);
  try {
    return await load(abort.signal);
  } catch (error) {
    // Some browsers reject with their own error instead of the reason given to abort().
    throw abort.signal.aborted ? new TimeLimitError() : error;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchDashboardSummary(context: QueryFunctionContext) {
  const { data, response } = await withLimit(timeLeft(context), (signal) =>
    apiClient.GET("/api/dashboard/", { signal }),
  );
  if (response.status === 403) {
    redirectToLogin();
  }
  if (!response.ok || data === undefined) {
    throw new ApiError(response.status);
  }
  return data as DashboardSummary;
}

/** The current month's total and per-category totals. A 403 sends the user to login. */
export function useDashboardSummary() {
  return useQuery({
    queryKey: dashboardSummaryKey,
    queryFn: fetchDashboardSummary,
  });
}
