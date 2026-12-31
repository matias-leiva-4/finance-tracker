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
