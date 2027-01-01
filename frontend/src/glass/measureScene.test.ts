import { afterEach, describe, expect, it, vi } from "vitest";
import { skeletonHtml } from "../frame/skeleton";
import { measureScene } from "./measureScene";

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

/** The page at 375 px, scrolled by 100 px, with the card `top` px from its top. */
function layOutCard(cardHeight: number, top = 56) {
  document.body.innerHTML = skeletonHtml("diciembre");
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    function (this: Element) {
      return this.matches('[data-frame="hero"]')
        ? new DOMRect(20, top - 100, 335, cardHeight)
        : new DOMRect(0, -100, 375, 900);
    },
  );
}

describe("measureScene", () => {
  it("starts the waves behind the card, near its top", () => {
    layOutCard(211);
    const { waterline } = measureScene(document.body)!;
    expect(waterline).toBeGreaterThan(56 + 211 * 0.25);
    expect(waterline).toBeLessThan(56 + 211 * 0.35);
  });

  it("keeps them there when large text makes the card taller", () => {
    layOutCard(211);
    const usual = measureScene(document.body)!.waterline;
    layOutCard(320);
    expect(measureScene(document.body)!.waterline).toBe(usual);
  });

  // The Mac's card stands higher than the login's column, beside the sidebar. The waves must not jump between them.
  it("keeps them there when the card stands higher", () => {
    layOutCard(280);
    const usual = measureScene(document.body)!.waterline;
    layOutCard(280, 24);
    expect(measureScene(document.body)!.waterline).toBe(usual);
  });
});
