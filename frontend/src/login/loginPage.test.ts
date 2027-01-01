/// <reference types="node" />
import { readFileSync } from "node:fs";
import { join } from "node:path";
import gsap from "gsap";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
// @ts-expect-error -- Django serves this file as it is: plain JavaScript, without type declarations.
import { createCard } from "../../../expenses/static/expenses/loginCard.js";
import { addSkeleton, showMonth } from "../frame/loginSkeleton";
import { dashboardSummaryFixture } from "../test/server";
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

  it("lets the page leave after 2.4 s even when the animation stalls", async () => {
    // A stalled animation: its clock never ticks, so it never completes.
    vi.spyOn(gsap.ticker, "add").mockImplementation((callback) => callback);
    gsap.ticker.sleep();
    const left = vi.fn();

    void newCard().play("owner").then(left);
    await vi.advanceTimersByTimeAsync(2390);
    expect(left).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(20);

    expect(left).toHaveBeenCalledTimes(1);
  });
});

describe("the card after the check", () => {
  /** On the Mac the month's card stands beside the sidebar: higher and further right than the login card. */
  const LOGIN_CARD_TOP = 149;
  const LOGIN_CARD_LEFT = 20;
  const MONTH_CARD_TOP = 56;
  const MONTH_CARD_LEFT = 148;

  beforeEach(() => {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
      function (this: Element) {
        return this.closest(".skeleton")
          ? new DOMRect(MONTH_CARD_LEFT, MONTH_CARD_TOP, 335, 280)
          : new DOMRect(LOGIN_CARD_LEFT, LOGIN_CARD_TOP, 335, 211);
      },
    );
  });

  /** Plays the card with GSAP's clock driven by hand. */
  function playByHand(shape: HTMLElement | null, prepare = () => {}) {
    vi.spyOn(gsap.ticker, "add").mockImplementation((callback) => callback);
    gsap.ticker.sleep();
    const { play, reset } = newCard();
    void play("owner", shape, prepare);
    const timeline = gsap.globalTimeline
      .getChildren(false, false, true)
      .at(-1)! as gsap.core.Timeline;
    return { timeline, reset };
  }

  const x = (element: Element) => Number(gsap.getProperty(element, "x"));
  const y = (element: Element) => Number(gsap.getProperty(element, "y"));
  /** What the skeleton is made of. Never the skeleton itself: its glass would lose sight of the waves. */
  const parts = () =>
    Array.from(document.querySelectorAll<HTMLElement>("[data-frame]"));
  const opacity = (selector: string) =>
    Number(gsap.getProperty($(selector), "opacity"));

  it("shows nothing of the dashboard before the check is drawn", () => {
    const shape = addSkeleton(document.body);
    const { timeline } = playByHand(shape);

    timeline.time(0.01);
    // It starts where the form is.
    expect([x(card()), y(card())]).toEqual([0, 0]);
    timeline.time(1.04);

    expect(shape.style.visibility).toBe("hidden");
    expect(opacity("[data-login-card-check]")).toBe(1);
    expect(opacity(".login-card-owner")).toBe(1);
  });

  it("brings the navigation, which nobody can reach before the dashboard opens", () => {
    const shape = addSkeleton(document.body);
    expect(shape.querySelector("nav")).not.toBeNull();
    expect(shape.inert).toBe(true);
    // Everything in sight belongs to a part that fades in.
    for (const control of Array.from(shape.querySelectorAll("a, button"))) {
      expect(control.closest("[data-frame]")).not.toBeNull();
    }
  });

  it("goes to the month's card and gives way to it, with the rest of the skeleton", () => {
    const shape = addSkeleton(document.body);
    const { timeline, reset } = playByHand(shape);

    timeline.time(1.12);
    // Half way there is never less than one card on the screen.
    timeline.time(1.22);
    expect(
      opacity("[data-login-card]") + opacity('[data-frame="hero"]'),
    ).toBeCloseTo(1, 1);

    timeline.progress(1);

    const hero = $('[data-frame="hero"]');
    expect([x(hero), y(hero)]).toEqual([0, 0]);
    expect(gsap.getProperty(hero, "scaleY")).toBe(1);
    expect(opacity("[data-login-card]")).toBe(0);
    expect(shape.style.visibility).toBe("visible");
    for (const { style } of parts()) {
      expect(style.opacity).toBe("1");
    }

    reset();
    expect(shape.isConnected).toBe(false);
    expect(card().style.transform).toBe("");
    expect($(".login-card-name").style.visibility).toBe("");
  });

  it("grows into the month when its data is there: the total, the ring once, then the rows and the bar", () => {
    const shape = addSkeleton(document.body);
    // The answer arrives while the card plays.
    const { timeline } = playByHand(shape, () =>
      showMonth(shape, dashboardSummaryFixture),
    );
    timeline.time(1.12);
    const S = 1.12;
    const total = '[data-enter="numeral"]';
    const drawn = () =>
      Array.from(shape.querySelectorAll('[data-enter="segment"]'), (segment) =>
        parseFloat(segment.getAttribute("stroke-dasharray")!),
      );
    const full = drawn();
    timeline.time(S + 0.01);
    expect(shape.querySelector("[data-skeleton]")).toBeNull();
    expect($(total)).toHaveTextContent("$13.480");
    // It starts as big as the login card.
    expect(gsap.getProperty($('[data-frame="hero"]'), "scaleY")).toBeCloseTo(
      211 / 280,
      2,
    );
    expect([
      opacity(".frame-figures"),
      opacity('[data-frame="sheet"]'),
    ]).toEqual([0, 0]);
    expect(drawn()).toEqual([0, 0]);

    timeline.time(S + 0.55);
    expect(opacity(".frame-figures")).toBe(1);
    expect(drawn()[0]).toBeGreaterThan(0);
    expect(drawn()[1]).toBe(0);
    expect(opacity('[data-enter="row"]:last-child')).toBeLessThan(1);

    timeline.progress(1);
    expect(drawn()[0]).toBeGreaterThan(drawn()[1]);
    expect(drawn()[1]).toBeGreaterThan(0);
    expect(full).toHaveLength(2);
    for (const part of Array.from(
      shape.querySelectorAll<HTMLElement>("[data-frame], [data-enter=row]"),
    )) {
      expect(Number(gsap.getProperty(part, "opacity"))).toBe(1);
      expect(y(part)).toBe(0);
    }
    expect(timeline.duration()).toBeLessThan(2.3);
  });

  it("leaves upwards when the login leads somewhere else", () => {
    const { timeline } = playByHand(null);

    timeline.progress(1);

    expect(y(card())).toBeLessThan(-(LOGIN_CARD_TOP + 211));
  });

  it("is over when time runs out, even if the animation stalled", async () => {
    playByHand(addSkeleton(document.body));

    await vi.advanceTimersByTimeAsync(2410);

    expect(opacity("[data-login-card]")).toBe(0);
    expect(opacity('[data-frame="hero"]')).toBe(1);
  });
});

describe("the dashboard's skeleton without the card", () => {
  it.each([
    ["reduced motion", () => mockMatchMedia(prefersReducedMotion)],
    ["no GSAP", () => vi.stubGlobal("gsap", undefined)],
  ])("takes the form's place at once with %s", async (_, arrange) => {
    arrange();
    const shape = addSkeleton(document.body);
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
  async function logIn(
    path: string,
    summary: () => Promise<Response> = () => new Promise(() => {}),
  ) {
    const landing = new Response("<p></p>");
    Object.defineProperty(landing, "redirected", { value: true });
    Object.defineProperty(landing, "url", {
      value: window.location.origin + path,
    });
    // Django fills this in.
    form().insertAdjacentHTML("beforeend", '<input name="username">');
    vi.stubGlobal(
      "fetch",
      vi
        .fn<typeof fetch>()
        .mockImplementation((url) =>
          url === "/api/dashboard/" ? summary() : Promise.resolve(landing),
        ),
    );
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

  /** As logIn(), and the API answers `summary` after `ms`. */
  async function logInWith(summary: () => Promise<Response>) {
    await logIn("/", summary);
  }
  const handed = () => sessionStorage.getItem("finanzas:month");

  it("hands the month over to the next page when the card has shown it", async () => {
    mockMatchMedia(allowsMotion);
    const attempts = await startPage();
    await logInWith(() =>
      Promise.resolve(Response.json(dashboardSummaryFixture)),
    );
    expect(handed()).toBeNull();
    await vi.advanceTimersByTimeAsync(2_500);

    expect(attempts).toHaveBeenCalledTimes(1);
    expect(document.querySelector(".frame-total")).toHaveTextContent("$13.480");
    expect(JSON.parse(handed()!).summary).toEqual(dashboardSummaryFixture);

    // The next page never came: nothing of the month stays with the form.
    await vi.advanceTimersByTimeAsync(15_000);
    expect(handed()).toBeNull();
    expect(document.body).not.toHaveTextContent("$13.480");
  });

  it.each([
    ["is late", () => new Promise<Response>(() => {})],
    ["fails", () => Promise.resolve(new Response("", { status: 500 }))],
    ["cannot be asked for", () => Promise.reject(new Error("offline"))],
  ])("leaves with the skeleton when the summary %s", async (_, answer) => {
    mockMatchMedia(allowsMotion);
    const attempts = await startPage();
    await logInWith(answer);
    await vi.advanceTimersByTimeAsync(2_500);

    expect(attempts).toHaveBeenCalledTimes(1);
    expect(skeleton()?.style.visibility).toBe("visible");
    expect(handed()).toBeNull();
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
