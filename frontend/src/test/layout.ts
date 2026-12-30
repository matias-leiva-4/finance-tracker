import { act } from "@testing-library/react";
import { vi } from "vitest";

const observers = new Set<FakeResizeObserver>();

class FakeResizeObserver implements ResizeObserver {
  readonly notify: ResizeObserverCallback;
  constructor(notify: ResizeObserverCallback) {
    this.notify = notify;
    observers.add(this);
  }
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {
    observers.delete(this);
  }
}

/** jsdom has no ResizeObserver and no layout: every box is 0 × 0 until a test calls `layOut`. */
export function installResizeObserver(): void {
  observers.clear();
  globalThis.ResizeObserver = FakeResizeObserver;
}

/**
 * Lays the page out at this size, with every box inside it a quarter as tall, and tells the observers, like
 * a rotation or a new row.
 */
export function layOut(width: number, height: number): void {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    function (this: Element) {
      const isPage = this.querySelector("main") !== null;
      return new DOMRect(0, 0, width, isPage ? height : height / 4);
    },
  );
  act(() => {
    for (const observer of [...observers]) {
      // A callback may disconnect a later observer, which must then stay silent.
      if (observers.has(observer)) {
        observer.notify([], observer);
      }
    }
  });
}

/** The tokens the lens reads; the tests do not load the stylesheet. */
function installLensTokens(): void {
  const tokens = document.createElement("style");
  tokens.textContent =
    "* { --glass-sheet-radius: 30px; --glass-sheet-bezel: 36px; --glass-sheet-refraction: 40px; }";
  document.head.replaceChildren(tokens);
}

/** jsdom has no canvas, like a browser that refuses a context. */
export function installNoCanvas(): void {
  installLensTokens();
  HTMLCanvasElement.prototype.getContext = () => null;
}

/** A canvas that accepts every call. `paint` counts the finished drawings. */
export function installCanvas() {
  installLensTokens();
  const paint = vi.fn<() => void>();
  const context = {
    scale: () => {},
    translate: () => {},
    fillRect: () => {},
    fill: () => {},
    getImageData: (_x: number, _y: number, width: number, height: number) => ({
      width,
      height,
      data: new Uint8ClampedArray(width * height * 4),
    }),
    createImageData: (width: number, height: number) => ({
      width,
      height,
      data: new Uint8ClampedArray(width * height * 4),
    }),
    putImageData: paint,
  };
  HTMLCanvasElement.prototype.getContext = (() =>
    context) as unknown as HTMLCanvasElement["getContext"];
  vi.stubGlobal("Path2D", class {});
  return { paint, context };
}
