import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dashboardSummaryFixture } from "../test/server";
import { dropHandOver, handOver, takeHandOver } from "./handOver";

const month = { summary: dashboardSummaryFixture, html: "<main>1</main>" };

beforeEach(() => {
  sessionStorage.clear();
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("the month handed from the login to the next page", () => {
  it("can be read once, and nothing of it stays behind", () => {
    handOver(month);
    const at = Date.now();
    expect(takeHandOver()).toEqual({ ...month, at });
    expect(sessionStorage).toHaveLength(0);
    expect(takeHandOver()).toBeNull();
  });

  it("is dropped, unread, when it is old", () => {
    handOver(month);
    vi.advanceTimersByTime(61_000);
    expect(takeHandOver()).toBeNull();
    expect(sessionStorage).toHaveLength(0);
  });

  it("can be taken back when the page never leaves", () => {
    handOver(month);
    dropHandOver();
    expect(takeHandOver()).toBeNull();
  });

  it("is nothing when the storage is broken or blocked", () => {
    sessionStorage.setItem("finanzas:month", "{");
    expect(takeHandOver()).toBeNull();
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(() => handOver(month)).not.toThrow();
    expect(takeHandOver()).toBeNull();
  });
});
