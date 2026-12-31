import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { skeletonHtml } from "./skeleton";

const root = () => document.getElementById("root")!;
const skeleton = () => root().querySelector("[data-skeleton]");
const alertText = () => root().querySelector('[role="alert"]')?.textContent;

/** Runs the inline script of index.html, as the browser does before React has loaded. */
async function showFirstFrame() {
  vi.resetModules();
  await import("./firstFrame");
}

/** What the browser does when the main script cannot be loaded. */
function failMainScript() {
  const script = document.createElement("script");
  script.src = "/assets/index.js";
  // jsdom does not load scripts by itself.
  document.head.append(script);
  script.dispatchEvent(new Event("error"));
  script.remove();
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 30, 12));
  document.body.innerHTML = '<div id="root"></div>';
  // jsdom has no layout.
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, 0, 375, 700),
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

describe("the skeleton", () => {
  it("has the label, the title and three rows, and invents no amount, share or category", () => {
    document.body.innerHTML = skeletonHtml("diciembre");

    const shape = document.querySelector("[data-skeleton]")!;
    expect(shape).toHaveAttribute("aria-hidden", "true");
    expect(shape.querySelectorAll(".frame-row")).toHaveLength(3);
    expect(shape.textContent).toBe("Gastado en diciembrePor categoría");
  });
});

describe("the first frame, before React", () => {
  it("shows the skeleton of the current month over the waves, with nothing for a screen reader", async () => {
    await showFirstFrame();

    expect(skeleton()?.outerHTML).toBe(skeletonHtml("diciembre"));
    expect(root().querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(alertText()).toBeUndefined();
  });

  it("gives way to a message and a way to retry when the main script fails", async () => {
    await showFirstFrame();

    failMainScript();

    expect(skeleton()).toBeNull();
    expect(alertText()).toBe(
      "No pudimos cargar tus gastosRevisa tu conexión e intenta de nuevo.",
    );
    const reload = vi.fn<(error: Error) => void>();
    jsdom.virtualConsole.on("jsdomError", reload);
    const button = root().querySelector("button")!;
    expect(button).toHaveTextContent("Reintentar");
    button.click();
    // jsdom cannot navigate: it reports the attempt as an error instead.
    expect(reload.mock.calls[0][0].message).toMatch(/navigation/);
  });

  it("gives way after 15 s when the main script never answers", async () => {
    await showFirstFrame();

    vi.advanceTimersByTime(14_900);
    expect(skeleton()).not.toBeNull();
    vi.advanceTimersByTime(200);

    expect(skeleton()).toBeNull();
    expect(alertText()).toContain("No pudimos cargar tus gastos");
  });

  it("leaves the page alone once React has taken over", async () => {
    await showFirstFrame();
    root().innerHTML = "<main>React</main>";

    failMainScript();
    vi.advanceTimersByTime(60_000);

    expect(root().innerHTML).toBe("<main>React</main>");
  });
});
