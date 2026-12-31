/** Sends the browser to another page, leaving the React app. */
export function navigateTo(url: string): void {
  window.location.assign(url);
}

/** Gives up a navigation that is still pending. WebKit refuses new requests while there is one. */
export function stopNavigation(): void {
  window.stop();
}
