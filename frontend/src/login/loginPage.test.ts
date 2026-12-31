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

/** Vitest's jsdom environment puts its own instance here. */
declare const jsdom: {
  virtualConsole: {
    on(event: "jsdomError", listener: (error: Error) => void): void;
  };
};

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
