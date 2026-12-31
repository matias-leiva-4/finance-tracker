import { QueryClient, type QueryClientConfig } from "@tanstack/react-query";
import { ApiError, TimeLimitError } from "./errors";

const MAX_RETRIES = 3;

/** Retries transient failures, but never a 403 (the session is gone) nor a load that ran out of time. */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && error.status === 403) {
    return false;
  }
  if (error instanceof TimeLimitError) {
    return false;
  }
  return failureCount < MAX_RETRIES;
}

type QueryDefaults = NonNullable<
  QueryClientConfig["defaultOptions"]
>["queries"];

export function createQueryClient(overrides: QueryDefaults = {}): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: shouldRetry, ...overrides },
      // Without a connection it fails and says so, instead of waiting for one without a word.
      mutations: { networkMode: "always" },
    },
  });
}
