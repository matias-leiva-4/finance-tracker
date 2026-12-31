import { screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DashboardScreen } from "../dashboard/DashboardScreen";
import { layOut } from "../test/layout";
import { renderWithClient } from "../test/renderWithClient";
import {
  dashboardSummaryFixture,
  emptyMonthFixture,
  serveDashboard,
} from "../test/server";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the ink backdrop", () => {
  it.each([
    ["loaded", 200, dashboardSummaryFixture, "$13.480"],
    ["empty", 200, emptyMonthFixture, "$0"],
    ["error", 500, {}, "No pudimos cargar tus gastos"],
  ])(
    "is drawn behind the %s state and hidden from assistive tech",
    async (_state, status, body, text) => {
      serveDashboard(status, body);
      const { container } = renderWithClient(<DashboardScreen />);
      await screen.findByText(text);
      layOut(375, 700);

      const backdrop = container.querySelector(".frame-backdrop");
      expect(backdrop).toHaveAttribute("aria-hidden", "true");
      // As tall as the page: in its flow, without a stylesheet, it would make the page grow forever.
      expect((backdrop as SVGElement).style.position).toBe("absolute");
      expect(backdrop?.querySelectorAll("path").length).toBeGreaterThanOrEqual(
        5,
      );
      expect(screen.getByRole("main")).not.toContainElement(
        backdrop as SVGElement,
      );
    },
  );
});
