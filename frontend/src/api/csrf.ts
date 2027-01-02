/** Django's CSRF token. Read for each request: a login in another tab replaces it. */
export const csrfToken = (): string =>
  /(?:^|; )csrftoken=([^;]*)/.exec(document.cookie)?.[1] ?? "";
