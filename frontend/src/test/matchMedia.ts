/** jsdom has no matchMedia. Install one whose answers the test decides. */
export function mockMatchMedia(matches: (query: string) => boolean): void {
  window.matchMedia = (query: string) =>
    ({
      matches: matches(query),
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList;
}

/** The user asked the system to reduce motion. */
export const prefersReducedMotion = (query: string) =>
  query.includes("prefers-reduced-motion: reduce");

/** Motion is allowed. */
export const allowsMotion = (query: string) =>
  query.includes("prefers-reduced-motion: no-preference");
