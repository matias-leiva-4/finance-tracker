import type { QueryClient } from "@tanstack/react-query";
import { ApiError } from "./errors";
import { leaveForLogin } from "./session";
import { dashboardSummaryKey } from "./useDashboardSummary";
import { expenseListKey } from "./useExpenseList";
import { withLimit } from "./withLimit";

const LIMIT_MS = 20_000;

/** The longest a change that is already saved waits to be seen. */
const REFRESH_MS = 4_000;

/** The API's messages for each field. */
export type FieldErrors = Record<string, string[] | undefined>;

/** The API refused what was sent, and says why. */
export class RefusedError extends ApiError {
  readonly fields: FieldErrors;

  constructor(fields: FieldErrors) {
    super(400);
    this.fields = fields;
  }
}

/** Sends a change to the API, within a time limit. A 403 means the session is over: to the login. */
export async function send<T>(
  call: (
    signal: AbortSignal,
  ) => Promise<{ data?: T; error?: unknown; response: Response }>,
): Promise<T> {
  const { data, error, response } = await withLimit(LIMIT_MS, call);
  if (response.status === 403) {
    leaveForLogin();
  }
  if (response.status === 400 && typeof error === "object") {
    throw new RefusedError(error as FieldErrors);
  }
  if (!response.ok) {
    throw new ApiError(response.status);
  }
  return data as T;
}

/**
 * Asks again for everything that shows expenses. Done when the screen has the new values, or soon after.
 * @param lists Which lists: the one on the screen, or also the ones that were on it.
 */
export async function refreshExpenses(
  client: QueryClient,
  lists: "active" | "all" = "active",
): Promise<void> {
  await Promise.race([
    Promise.all([
      client.invalidateQueries({
        queryKey: expenseListKey,
        refetchType: lists,
      }),
      client.invalidateQueries({ queryKey: dashboardSummaryKey }),
    ]),
    new Promise((resolve) => setTimeout(resolve, REFRESH_MS)),
  ]);
}
