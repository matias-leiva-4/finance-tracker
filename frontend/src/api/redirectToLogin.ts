import { navigateTo } from "./navigation";

/** Django's login page; `next` brings the user back to the app. */
export const LOGIN_URL = "/accounts/login/?next=/";

export function redirectToLogin(): void {
  navigateTo(LOGIN_URL);
}
