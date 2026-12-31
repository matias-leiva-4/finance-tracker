/// <reference types="node" />
import { readFileSync } from "node:fs";
import { join } from "node:path";
import gsap from "gsap";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
// @ts-expect-error -- Django serves this file as it is: plain JavaScript, without type declarations.
import { createCard } from "../../../expenses/static/expenses/loginCard.js";
import {
  allowsMotion,
  mockMatchMedia,
  prefersReducedMotion,
} from "../test/matchMedia";

const template = readFileSync(
  join(
    import.meta.dirname,
    "../../../expenses/templates/registration/login.html",
  ),
  "utf8",
);
/** The real template's body, without what Django fills in. */
const body = /<body>([\s\S]*)<\/body>/
  .exec(template)![1]
  .replace(/\{%[^%]*%\}|\{\{[^}]*\}\}|\{#[^#]*#\}/g, "");

const $ = (selector: string) => document.querySelector<HTMLElement>(selector)!;
const card = () => $("[data-login-card]");
const form = () => $("[data-login-form]");
const newCard = () =>
  createCard({ card: card(), form: form(), head: $("[data-login-head]") });

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("gsap", gsap);
  vi.stubGlobal("scrollTo", vi.fn());
  document.body.innerHTML = body;
  mockMatchMedia(allowsMotion);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("the waves behind the login", () => {
  it("stay out of the page's flow even without a stylesheet", () => {
    // They are as tall as the page: inside it, they would make it grow forever and the button could not be tapped.
    expect($("[data-login-backdrop]").style.position).toBe("absolute");
  });
});

describe("the contactless card", () => {
  it("shows the username, and hides again on reset", () => {
    const { play, reset } = newCard();

    void play("owner");
    expect(card().hidden).toBe(false);
    expect($("[data-login-card-user]")).toHaveTextContent("owner");

    reset();
    expect(card().hidden).toBe(true);
    expect(form().getAttribute("style") ?? "").not.toMatch(
      /opacity|visibility/,
    );
  });

  it("does not play under reduced motion", async () => {
    mockMatchMedia(prefersReducedMotion);

    await newCard().play("owner");

    expect(card().hidden).toBe(true);
    expect(form().getAttribute("style")).toBeNull();
  });

  it("does not hold the page when GSAP is missing", async () => {
    vi.stubGlobal("gsap", undefined);

    await newCard().play("owner");

    expect(card().hidden).toBe(true);
  });

  it("lets the page leave after 1.6 s even when the animation stalls", async () => {
    // A stalled animation: its clock never ticks, so it never completes.
    vi.spyOn(gsap.ticker, "add").mockImplementation((callback) => callback);
    gsap.ticker.sleep();
    const left = vi.fn();

    void newCard().play("owner").then(left);
    await vi.advanceTimersByTimeAsync(1590);
    expect(left).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(20);

    expect(left).toHaveBeenCalledTimes(1);
  });
});

describe("the dashboard's skeleton behind the card", () => {
  const skeleton = () => {
    const element = document.createElement("div");
    element.style.visibility = "hidden";
    document.body.append(element);
    return element;
  };

  it("is there before the card has left", () => {
    // Drives GSAP's clock by hand.
    vi.spyOn(gsap.ticker, "add").mockImplementation((callback) => callback);
    gsap.ticker.sleep();
    const shape = skeleton();

    void newCard().play("owner", shape);
    const timeline = gsap.globalTimeline
      .getChildren(false, false, true)
      .at(-1)!;
    timeline.time(0.5);
    expect(shape.style.visibility).toBe("hidden");

    timeline.time(1.3);
    expect(shape.style.opacity).toBe("1");
    expect(shape.style.visibility).toBe("inherit");
    // The card has only started to leave.
    expect(card().style.opacity).toBe("1");
  });

  it.each([
    ["reduced motion", () => mockMatchMedia(prefersReducedMotion)],
    ["no GSAP", () => vi.stubGlobal("gsap", undefined)],
  ])("takes the form's place at once with %s", async (_, arrange) => {
    arrange();
    const shape = skeleton();
    const { play, reset } = newCard();

    await play("owner", shape);
    expect(card().hidden).toBe(true);
    expect(shape.style.visibility).toBe("visible");
    expect(form().style.visibility).toBe("hidden");

    reset();
    expect(shape.isConnected).toBe(false);
    expect(form().style.visibility).toBe("");
  });
});

let stopPage = () => {};
afterEach(() => stopPage());

/** Runs the page's own script. jsdom cannot navigate: it reports each attempt as an error instead. */
async function startPage() {
  const attempts = vi.fn<(error: Error) => void>();
  jsdom.virtualConsole.on("jsdomError", attempts);
  const added = vi.spyOn(window, "addEventListener");
  vi.resetModules();
  // @ts-expect-error -- plain JavaScript, see above.
  await import("../../../expenses/static/expenses/login.js");
  const listeners = added.mock.calls.slice();
  added.mockRestore();
  // The next test runs the script again; only that one may then answer the window's events.
  stopPage = () => {
    jsdom.virtualConsole.off("jsdomError", attempts);
    for (const [type, listener] of listeners) {
      window.removeEventListener(type, listener);
    }
  };
  return attempts;
}

describe("the way out of the login page", () => {
  const button = () => form().querySelector("button")!;
  const skeleton = () => document.querySelector<HTMLElement>("[data-skeleton]");

  /** Logs in, with Django answering that the next page is `path`. */
  async function logIn(path: string) {
    const landing = new Response("<p></p>");
    Object.defineProperty(landing, "redirected", { value: true });
    Object.defineProperty(landing, "url", {
      value: window.location.origin + path,
    });
    // Django fills this in.
    form().insertAdjacentHTML("beforeend", '<input name="username">');
    vi.stubGlobal("fetch", vi.fn<typeof fetch>().mockResolvedValue(landing));
    button().click();
    await vi.advanceTimersByTimeAsync(0);
  }

  beforeEach(() => {
    window.history.replaceState(null, "", "/accounts/login/");
    mockMatchMedia(prefersReducedMotion);
    // jsdom has no layout.
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 375, 700),
    );
  });

  afterEach(() => {
    window.history.replaceState(null, "", "/");
  });

  it.each([
    ["/", "visible"],
    ["/admin/", "hidden"],
  ])("to %s, the dashboard's skeleton is %s", async (path, visibility) => {
    await startPage();

    await logIn(path);

    expect(skeleton()?.style.visibility).toBe(visibility);
  });

  it("brings the form back when the next page never comes", async () => {
    const attempts = await startPage();
    await logIn("/");
    expect(attempts).toHaveBeenCalledTimes(1);
    expect(form().style.visibility).toBe("hidden");

    await vi.advanceTimersByTimeAsync(15_000);

    expect(form().style.visibility).toBe("");
    expect(skeleton()).toBeNull();
    expect(button()).toHaveTextContent("Entrar");
    expect($('[role="alert"]')).toHaveTextContent(
      "No pudimos iniciar sesión. Intenta de nuevo.",
    );
  });
});

describe("the login page after the back button", () => {
  const show = (persisted: boolean) =>
    window.dispatchEvent(Object.assign(new Event("pageshow"), { persisted }));

  it("restored as it was left, it hides the used card and loads a new form", async () => {
    const attempts = await startPage();
    card().hidden = false;

    show(false);
    expect(card().hidden).toBe(false);
    expect(attempts).not.toHaveBeenCalled();

    show(true);
    expect(card().hidden).toBe(true);
    expect(attempts).toHaveBeenCalledTimes(1);
    expect(attempts.mock.calls[0][0].message).toMatch(/navigation/);
  });
});
