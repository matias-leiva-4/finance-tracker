import type { Query, QueryFunctionContext } from "@tanstack/react-query";
import { ApiError } from "./errors";
import { leaveForLogin } from "./session";
import { withLimit } from "./withLimit";

/**
 * For one load with all its automatic retries. The last retry waits 4 s, so the error is on screen within 20 s.
 */
const LIMIT_MS = 16_000;

const deadlines = new WeakMap<Query, number>();

/** What is left for this attempt. The first attempt of a load starts the clock; its retries share it. */
function timeLeft({ client, queryKey }: QueryFunctionContext): number {
  const query = client.getQueryCache().find({ queryKey, exact: true });
  if (!query) {
    return LIMIT_MS;
  }
  if (!query.state.fetchFailureCount) {
    deadlines.set(query, performance.now() + LIMIT_MS);
  }
  return deadlines.get(query)! - performance.now();
}

/** Reads from the API for a query, within the time limit. A 403 means the session is over: to the login. */
export async function load<T>(
  context: QueryFunctionContext,
  call: (signal: AbortSignal) => Promise<{ data?: T; response: Response }>,
): Promise<T> {
  const { data, response } = await withLimit(
    timeLeft(context),
    call,
    context.signal,
  );
  if (response.status === 403) {
    leaveForLogin();
  }
  if (!response.ok || data === undefined) {
    throw new ApiError(response.status);
  }
  return data;
}
