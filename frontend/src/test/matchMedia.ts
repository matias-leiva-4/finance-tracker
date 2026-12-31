/**
 * jsdom has no matchMedia. Install one whose answers the test decides. The returned function changes those
 * answers while the page is open and tells the listeners, like a user switching the system to dark mode.
 */
export function mockMatchMedia(
  matches: (query: string) => boolean,
): (next: (query: string) => boolean) => void {
  let answer = matches;
  const listeners = new Set<() => void>();
  window.matchMedia = (query: string) =>
    ({
      get matches() {
        return answer(query);
      },
      media: query,
      onchange: null,
      addEventListener: (_type: string, listener: () => void) => {
        listeners.add(listener);
      },
      removeEventListener: (_type: string, listener: () => void) => {
        listeners.delete(listener);
      },
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as unknown as MediaQueryList;
  return (next) => {
    answer = next;
    listeners.forEach((listener) => listener());
  };
}

/** The user asked the system to reduce motion. */
export const prefersReducedMotion = (query: string) =>
  query.includes("prefers-reduced-motion: reduce");

/** Motion is allowed. */
export const allowsMotion = (query: string) =>
  query.includes("prefers-reduced-motion: no-preference");
