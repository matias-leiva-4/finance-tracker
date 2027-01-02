import { csrfToken } from "./csrf";
import { ApiError } from "./errors";
import { withLimit } from "./withLimit";

export const LOGIN_PATH = "/accounts/login/";
const LOGOUT_PATH = "/accounts/logout/";
const LIMIT_MS = 20_000;

async function post() {
  const response = await withLimit(LIMIT_MS, (signal) =>
    fetch(LOGOUT_PATH, {
      method: "POST",
      headers: { "X-CSRFToken": csrfToken() },
      signal,
    }),
  );
  if (!response.ok) {
    throw new ApiError(response.status);
  }
}

let current: Promise<void> | null = null;

/** Ends the session in Django. Two presses are one request. The first frame uses it too, so no React here. */
export function signOut(): Promise<void> {
  current ??= post().finally(() => {
    current = null;
  });
  return current;
}
