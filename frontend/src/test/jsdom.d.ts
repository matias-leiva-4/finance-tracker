/** Vitest's jsdom environment puts its own instance here. */
declare const jsdom: {
  virtualConsole: {
    on(event: "jsdomError", listener: (error: Error) => void): void;
    off(event: "jsdomError", listener: (error: Error) => void): void;
  };
};
