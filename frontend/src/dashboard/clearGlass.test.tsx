import { act, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installCanvas, layOut } from "../test/layout";
import { mockMatchMedia } from "../test/matchMedia";
import { renderWithClient } from "../test/renderWithClient";
import { dashboardSummaryFixture, serveDashboard } from "../test/server";
import { DashboardScreen } from "./DashboardScreen";

const reducedMotion = "prefers-reduced-motion: reduce";
const light = (query: string) => query.includes(reducedMotion);
const dark = (query: string) =>
  light(query) || query.includes("prefers-color-scheme: dark");
const reducedTransparency = (query: string) =>
  light(query) || query.includes("prefers-reduced-transparency: reduce");

/** The sheet is the solid one unless the lens was drawn and marked it as clear. */
function sheetMaterial(): string {
  const sheet = screen.getByRole("heading", {
    name: "Por categoría",
  }).parentElement!;
  return sheet.dataset.glass ?? "solid";
}

async function renderLoaded() {
  serveDashboard(200, dashboardSummaryFixture);
  const view = renderWithClient(<DashboardScreen />);
  await screen.findByText("$13.480");
  return view;
}

beforeEach(() => {
  mockMatchMedia(light);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("the ink backdrop", () => {
  it.each([
    ["loaded", 200, dashboardSummaryFixture, "$13.480"],
    ["empty", 200, { month_total: 0, category_totals: [] }, "$0"],
    ["error", 500, {}, "No pudimos cargar tus gastos"],
  ])(
    "is drawn behind the %s state and hidden from assistive tech",
    async (_state, status, body, text) => {
      serveDashboard(status, body);
      const { container } = renderWithClient(<DashboardScreen />);
      await screen.findByText(text);
      layOut(375, 700);

      const backdrop = container.querySelector("svg");
      expect(backdrop).toHaveAttribute("aria-hidden", "true");
      // As tall as the page: in its flow, without a stylesheet, it would make the page grow forever.
      expect(backdrop?.style.position).toBe("absolute");
      expect(backdrop?.querySelectorAll("path").length).toBeGreaterThanOrEqual(
        5,
      );
      expect(screen.getByRole("main")).not.toContainElement(
        backdrop as SVGElement,
      );
    },
  );
});

describe("the clear sheet", () => {
  it("stays solid, with all its text, when the browser gives no canvas", async () => {
    await renderLoaded();
    layOut(375, 700);

    expect(sheetMaterial()).toBe("solid");
    expect(screen.getByText("Supermercado")).toBeInTheDocument();
  });

  it("turns clear once the lens is drawn", async () => {
    const { paint } = installCanvas();
    await renderLoaded();
    layOut(375, 700);

    expect(sheetMaterial()).toBe("clear");
    expect(paint).toHaveBeenCalled();
  });

  it("goes back to solid when a later drawing fails", async () => {
    const { context } = installCanvas();
    await renderLoaded();
    layOut(375, 700);
    expect(sheetMaterial()).toBe("clear");

    context.getImageData = () => {
      throw new Error("out of memory");
    };
    layOut(812, 375);

    expect(sheetMaterial()).toBe("solid");
  });

  it("redraws when the size changes, and only then", async () => {
    const { paint } = installCanvas();
    await renderLoaded();
    layOut(375, 700);
    paint.mockClear();

    layOut(375, 700);
    expect(paint).not.toHaveBeenCalled();

    layOut(812, 375);
    expect(paint).toHaveBeenCalledTimes(1);
  });

  it("redraws when the system switches between light and dark", async () => {
    const setMedia = mockMatchMedia(light);
    const { paint } = installCanvas();
    await renderLoaded();
    layOut(375, 700);
    paint.mockClear();

    act(() => setMedia(dark));

    expect(paint).toHaveBeenCalledTimes(1);
    expect(sheetMaterial()).toBe("clear");
  });

  it("stays solid and draws nothing under prefers-reduced-transparency", async () => {
    mockMatchMedia(reducedTransparency);
    const { paint } = installCanvas();
    await renderLoaded();
    layOut(375, 700);

    expect(sheetMaterial()).toBe("solid");
    expect(paint).not.toHaveBeenCalled();
  });
});
