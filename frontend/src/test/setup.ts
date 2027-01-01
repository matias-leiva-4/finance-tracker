import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll } from "vitest";
import { installDialog } from "./dialog";
import { installResizeObserver } from "./layout";
import { allowsMotion, mockMatchMedia } from "./matchMedia";
import { server } from "./server";

// Browsers resolve relative request URLs against the page; Node's Request does not.
// The API client uses same-origin paths (baseUrl ""), so mimic the browser here.
const NodeRequest = globalThis.Request;
globalThis.Request = class extends NodeRequest {
  constructor(input: RequestInfo | URL, init?: RequestInit) {
    const resolved =
      typeof input === "string" ? new URL(input, window.location.href) : input;
    super(resolved, init);
  }
};

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
// Default to a browser that allows motion; tests override it per case.
mockMatchMedia(allowsMotion);
installResizeObserver();
installDialog();
afterEach(() => {
  cleanup();
  mockMatchMedia(allowsMotion);
  installResizeObserver();
  server.resetHandlers();
});
afterAll(() => server.close());
