import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dashboardSummaryFixture } from "../test/server";
import { handOver, takeHandOver } from "./handOver";
import { monthHtml } from "./month";
import { navigationHtml } from "./navigation";
import { expensesSkeletonHtml, skeletonHtml } from "./skeleton";

const root = () => document.getElementById("root")!;
const skeleton = () => root().querySelector("[data-skeleton]");
const alertText = () => root().querySelector('[role="alert"]')?.textContent;

/** Runs the inline script of index.html, as the browser does before React has loaded. */
async function showFirstFrame() {
  vi.resetModules();
  await import("./firstFrame");
}

/** What the browser does when a file cannot be loaded. */
function fail(html: string) {
  // Parsed on its own, so jsdom does not try to load anything.
  const file = new DOMParser()
    .parseFromString(html, "text/html")
    .querySelector("script, link, img")!;
  document.head.append(file);
  file.dispatchEvent(new Event("error"));
  file.remove();
}

/** The main script, as Vite writes it into index.html. */
const failMainScript = () =>
  fail(
    '<script type="module" crossorigin src="/assets/index-DChmYvhW.js"></script>',
  );

beforeEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.sidebar;
  window.history.replaceState(null, "", "/");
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
    expect(shape.textContent).toBe("Gastaste en diciembrePor categoría");
    expect(shape.querySelectorAll(".frame-glass")).toHaveLength(2);
    expect(shape.querySelectorAll(".frame-month .frame-ring")).toHaveLength(1);
  });
});

describe("the first frame, before React", () => {
  it("has the navigation, with the sidebar as it was left, and the button works", async () => {
    localStorage.setItem("finanzas:sidebar", "collapsed");
    await showFirstFrame();

    const nav = () => root().querySelector("nav")!;
    expect(nav().outerHTML).toBe(navigationHtml("summary", true));
    expect(document.documentElement.dataset.sidebar).toBe("collapsed");
    nav().querySelector("button")!.click();
    expect(nav().outerHTML).toBe(navigationHtml("summary", false));
    expect(document.documentElement.dataset.sidebar).toBeUndefined();
  });

  it("remembers that the form was asked for, until React can open it", async () => {
    await showFirstFrame();
    root().querySelector<HTMLElement>(".frame-nav-add")!.click();
    expect(window.finanzasAdd).toBe(true);
    delete window.finanzasAdd;
  });

  it("is the Gastos page at its address, with that page's error", async () => {
    window.history.replaceState(null, "", "/gastos");
    await showFirstFrame();

    expect(document.title).toBe("Gastos · Finanzas");
    expect(root().querySelector("h1")).toHaveTextContent("Gastos");
    const main = document.createElement("div");
    main.innerHTML = expensesSkeletonHtml();
    expect(skeleton()?.parentElement?.closest("main")?.innerHTML).toBe(
      main.innerHTML,
    );
    expect(root().querySelector("nav [aria-current]")).toHaveTextContent(
      "Gastos",
    );

    failMainScript();

    expect(root().querySelectorAll("h1")).toHaveLength(1);
    expect(root().querySelector("nav")).not.toBeNull();
    expect(root().querySelector(".frame-month")).toBeNull();
    expect(alertText()).toContain("No pudimos cargar tus gastos");
  });

  it("shows the skeleton of the current month over the waves, with nothing for a screen reader", async () => {
    await showFirstFrame();

    const expected = document.createElement("div");
    expected.innerHTML = skeletonHtml("diciembre");
    expect(skeleton()?.outerHTML).toBe(expected.innerHTML);
    expect(root().querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(alertText()).toBeUndefined();
  });

  it("is the finished month when the login has handed it over, and leaves it for React", async () => {
    const html = monthHtml(dashboardSummaryFixture, "diciembre");
    handOver({ summary: dashboardSummaryFixture, html });
    await showFirstFrame();

    expect(skeleton()).toBeNull();
    expect(root().querySelector("main")).toHaveTextContent("$13.480");
    expect(sessionStorage).toHaveLength(0);
    expect(takeHandOver()?.summary).toEqual(dashboardSummaryFixture);
    expect(takeHandOver()).toBeNull();
  });

  it("does not leave a month for Gastos to keep", async () => {
    handOver({ summary: dashboardSummaryFixture, html: "" });
    window.history.replaceState(null, "", "/gastos");
    await showFirstFrame();

    expect(sessionStorage).toHaveLength(0);
    expect(takeHandOver()).toBeNull();
  });

  it("gives way to a message and a way to retry when the main script fails", async () => {
    await showFirstFrame();

    failMainScript();

    expect(skeleton()).toBeNull();
    const card = root().querySelector(".frame-month.frame-glass")!;
    expect(card).toHaveTextContent("Gastaste en diciembre—");
    expect(card.querySelectorAll(".frame-ring circle")).toHaveLength(1);
    expect(alertText()).toBe(
      "No pudimos cargar tus gastosRevisa tu conexión e intenta de nuevo.",
    );
    const reload = vi.fn<(error: Error) => void>();
    jsdom.virtualConsole.on("jsdomError", reload);
    const button = root().querySelector<HTMLElement>(".frame-button")!;
    expect(button).toHaveTextContent("Reintentar");
    button.click();
    // jsdom cannot navigate: it reports the attempt as an error instead.
    expect(reload.mock.calls[0][0].message).toMatch(/navigation/);
  });

  it.each([
    [
      "another site's script",
      '<script src="https://tool.example/a.js"></script>',
    ],
    [
      "another site's module",
      '<script type="module" src="https://tool.example/assets/a.js"></script>',
    ],
    [
      "another script of this site",
      '<script src="/static/toolbar.js"></script>',
    ],
    ["a font", '<link rel="preload" as="font" href="/assets/bebas.woff2">'],
    ["an image", '<img src="/assets/a.png">'],
  ])("keeps the skeleton when what fails is %s", async (_, html) => {
    await showFirstFrame();

    fail(html);

    expect(skeleton()).not.toBeNull();
    expect(alertText()).toBeUndefined();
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
