import { QueryClient, type QueryClientConfig } from "@tanstack/react-query";
import { ApiError } from "./client";

const MAX_RETRIES = 3;

/** Retries transient failures, but never a 403: the session is gone. */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && error.status === 403) {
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
    },
  });
}
