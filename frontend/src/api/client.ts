import createClient from "openapi-fetch";
import type { paths } from "./schema";

/** Typed client for the Django API, served from the same origin. */
export const apiClient = createClient<paths>({
  baseUrl: "",
  credentials: "same-origin",
  // Look fetch up per request, so interceptors installed later (MSW in tests) apply.
  fetch: (request) => globalThis.fetch(request),
});

/** The server did not answer in time. */
export class TimeLimitError extends Error {
  constructor() {
    super("The API did not answer in time");
    this.name = "TimeLimitError";
  }
}

/** A non-2xx API response. */
export class ApiError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`API request failed with status ${status}`);
    this.name = "ApiError";
    this.status = status;
  }
}
