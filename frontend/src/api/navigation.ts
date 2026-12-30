/** Sends the browser to another page, leaving the React app. */
export function navigateTo(url: string): void {
  window.location.assign(url);
}
