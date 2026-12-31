import createClient from "openapi-fetch";
import { csrfToken } from "./csrf";
import type { paths } from "./schema";

/** Typed client for the Django API, served from the same origin. */
export const apiClient = createClient<paths>({
  baseUrl: "",
  credentials: "same-origin",
  // Look fetch up per request, so interceptors installed later (MSW in tests) apply.
  fetch: (request) => globalThis.fetch(request),
});

apiClient.use({
  onRequest({ request }) {
    if (request.method !== "GET") {
      request.headers.set("X-CSRFToken", csrfToken());
    }
  },
});
