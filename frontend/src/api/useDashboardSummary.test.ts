import { waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { dashboardSummaryFixture, serveDashboard } from "../test/server";
import { renderHookWithClient } from "../test/renderWithClient";
import { navigateTo } from "./navigation";
import { useDashboardSummary } from "./useDashboardSummary";

// The browser boundary: jsdom cannot really navigate.
vi.mock("./navigation", () => ({ navigateTo: vi.fn() }));

describe("useDashboardSummary", () => {
  beforeEach(() => {
    vi.mocked(navigateTo).mockClear();
  });

  it("returns the month total and the category totals on 200", async () => {
    serveDashboard(200, dashboardSummaryFixture);

    const { result } = renderHookWithClient(useDashboardSummary);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.month_total).toBe(13480);
    expect(result.current.data?.category_totals).toEqual([
      { category: "Supermercado", icon: "cart", total: 8990 },
      { category: null, icon: "tag", total: 4490 },
    ]);
    expect(navigateTo).not.toHaveBeenCalled();
  });

  it("redirects to the Django login on 403, once, without data", async () => {
    const calls = serveDashboard(403, { detail: "Forbidden" });

    const { result } = renderHookWithClient(useDashboardSummary);

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(navigateTo).toHaveBeenCalledTimes(1);
    expect(navigateTo).toHaveBeenCalledWith("/accounts/login/?next=/");
    expect(result.current.data).toBeUndefined();
    expect(calls.count).toBe(1);
  });

  it("exposes an error state on 500 and does not redirect", async () => {
    serveDashboard(500, { detail: "Server error" });

    const { result } = renderHookWithClient(useDashboardSummary);

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.data).toBeUndefined();
    expect(navigateTo).not.toHaveBeenCalled();
  });
});
