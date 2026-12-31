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

describe("the login page after the back button", () => {
  const show = (persisted: boolean) =>
    window.dispatchEvent(Object.assign(new Event("pageshow"), { persisted }));

  it("restored as it was left, it hides the used card and loads a new form", async () => {
    // jsdom cannot navigate: it reports each attempt as an error instead.
    const attempts = vi.fn<(error: Error) => void>();
    jsdom.virtualConsole.on("jsdomError", attempts);
    vi.resetModules();
    // @ts-expect-error -- plain JavaScript, see above.
    await import("../../../expenses/static/expenses/login.js");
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
