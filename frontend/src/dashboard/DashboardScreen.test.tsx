import {
  focusManager,
  onlineManager,
  QueryClientProvider,
} from "@tanstack/react-query";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay } from "msw";
import { http, HttpResponse } from "msw/http";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { navigateTo, stopNavigation } from "../api/navigation";
import { createQueryClient } from "../api/queryClient";
import { dashboardSummaryKey } from "../api/useDashboardSummary";
import { mockMatchMedia, prefersReducedMotion } from "../test/matchMedia";
import { renderWithClient } from "../test/renderWithClient";
import {
  DASHBOARD_URL,
  dashboardSummaryFixture,
  server,
  serveDashboard,
} from "../test/server";
import { DashboardScreen } from "./DashboardScreen";

vi.mock("../api/navigation", () => ({
  navigateTo: vi.fn(),
  stopNavigation: vi.fn(),
}));

const anyAmount = /\$\s?\d/;
const skeleton = () => document.querySelector("[data-skeleton]");

// Reset focus and network before rendering: resetting them after a test would refetch the previous
// screen before cleanup unmounts it, and that request would land in the next test.
beforeEach(() => {
  vi.mocked(navigateTo).mockClear();
  vi.mocked(stopNavigation).mockClear();
  onlineManager.setOnline(true);
  focusManager.setFocused(undefined);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("DashboardScreen", () => {
  it("shows the hero total and the ranked categories with their share of the month", async () => {
    // The final layout; the entrance has its own tests below.
    mockMatchMedia(prefersReducedMotion);
    serveDashboard(200, dashboardSummaryFixture);

    renderWithClient(<DashboardScreen />);

    expect(
      await screen.findByRole("heading", { level: 1, name: /\$13\.480/ }),
    ).toHaveTextContent("Gastado en");

    const rows = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent("Supermercado");
    expect(rows[0]).toHaveTextContent("$8.990");
    expect(rows[1]).toHaveTextContent("Sin categoría");
    expect(rows[1]).toHaveTextContent("$4.490");

    // 8990 / 13480 = 66.69 % and 4490 / 13480 = 33.31 %, rounded to whole percent.
    const meters = screen.getAllByRole("meter");
    expect(meters.map((m) => m.getAttribute("aria-valuenow"))).toEqual([
      "67",
      "33",
    ]);
    expect(meters[0]).toHaveAccessibleName(/67\s%\sdel mes/);
    expect(meters[1]).toHaveAccessibleName(/33\s%\sdel mes/);
    // The bar's visible width is the exact share, not the rounded one.
    expect(
      parseFloat((meters[0].firstElementChild as HTMLElement).style.width),
    ).toBeCloseTo(66.69, 1);
  });

  it.each([
    ["loaded", 200, dashboardSummaryFixture, "$13.480"],
    ["empty", 200, { month_total: 0, category_totals: [] }, "$0"],
    ["error", 500, {}, "—"],
  ])(
    "puts the label and the total in one glass card when %s, with a mark nobody hears",
    async (_state, status, body, total) => {
      mockMatchMedia(prefersReducedMotion);
      serveDashboard(status, body);

      renderWithClient(<DashboardScreen />);

      const card = (await screen.findByText(total)).closest(".frame-hero")!;
      expect(card).toHaveClass("frame-glass");
      expect(card).toHaveTextContent(/^Gastado en/);
      const marks = card.querySelectorAll("svg");
      expect(marks).toHaveLength(1);
      expect(marks[0]).toHaveAttribute("aria-hidden", "true");
      expect(marks[0].querySelectorAll("path")).toHaveLength(3);
    },
  );

  it("shows $0 and the empty copy for a month without expenses, with no list", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 30, 12));
    serveDashboard(200, { month_total: 0, category_totals: [] });

    renderWithClient(<DashboardScreen />);

    expect(
      await screen.findByText("Aún no tienes gastos en diciembre."),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("$0");
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("keeps the hero shape on error: label, a decorative dash, the message, no amount, and Reintentar refetches", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 30, 12));
    serveDashboard(500);

    renderWithClient(<DashboardScreen />);

    expect(
      await screen.findByText("No pudimos cargar tus gastos"),
    ).toBeInTheDocument();
    expect(screen.getByText("Gastado en diciembre")).toBeInTheDocument();
    // The poster-scale dash stands where the number goes, hidden from assistive tech.
    const dash = screen.getByText("—");
    expect(dash.closest('[aria-hidden="true"]')).not.toBeNull();
    // Screen readers still hear the message.
    expect(screen.getByRole("alert")).toHaveTextContent(
      "No pudimos cargar tus gastos",
    );
    expect(
      screen.getByText("Revisa tu conexión e intenta de nuevo."),
    ).toBeInTheDocument();
    expect(screen.queryByText(anyAmount)).not.toBeInTheDocument();

    const calls = serveDashboard(200, dashboardSummaryFixture);
    await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));

    expect(await screen.findByText("$13.480")).toBeInTheDocument();
    expect(calls.count).toBe(1);
    expect(stopNavigation).not.toHaveBeenCalled();
  });

  it("shows the skeleton while loading, and says so once to a screen reader", () => {
    serveDashboard(200, dashboardSummaryFixture);

    const { container } = renderWithClient(<DashboardScreen />);

    expect(screen.getByRole("main")).toHaveAttribute("aria-busy", "true");
    expect(skeleton()).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByText(anyAmount)).not.toBeInTheDocument();
    const heard = container.cloneNode(true) as HTMLElement;
    heard.querySelectorAll('[aria-hidden="true"]').forEach((e) => e.remove());
    expect(heard.textContent).toBe("Cargando tus gastos…");
  });

  it("replaces the skeleton with the data, and removes it when the entrance ends", async () => {
    serveDashboard(200, dashboardSummaryFixture);

    renderWithClient(<DashboardScreen />);
    await screen.findByText("$13.480");

    // It fades while the total and the rows come in.
    expect(skeleton()).toBeInTheDocument();
    expect(screen.queryByText("Cargando tus gastos…")).not.toBeInTheDocument();
    await waitFor(() => expect(skeleton()).not.toBeInTheDocument(), {
      timeout: 2000,
    });
    expect(screen.getByText("$13.480")).toBeInTheDocument();
  });

  it("never dims an element around the glass, which would stop its blur", async () => {
    serveDashboard(200, dashboardSummaryFixture);

    renderWithClient(<DashboardScreen />);
    await screen.findByText("$13.480");

    const shape = skeleton()!;
    await waitFor(() =>
      expect(
        shape.querySelector<HTMLElement>(".frame-sheet")!.style.opacity,
      ).not.toBe(""),
    );
    for (const glass of Array.from(document.querySelectorAll(".frame-glass"))) {
      for (let e = glass.parentElement; e; e = e.parentElement) {
        expect(e.style.opacity).toBe("");
      }
    }
    // The real card is the same as the skeleton's, so it is there at once.
    expect(
      document.querySelector<HTMLElement>("main .frame-hero")!.style.opacity,
    ).toBe("");
  });

  it("swaps the skeleton for the data at once under reduced motion", async () => {
    mockMatchMedia(prefersReducedMotion);
    serveDashboard(200, dashboardSummaryFixture);

    renderWithClient(<DashboardScreen />);
    await screen.findByText("$13.480");

    expect(skeleton()).not.toBeInTheDocument();
  });

  it("never shows the skeleton when the data is already there", async () => {
    serveDashboard(200, dashboardSummaryFixture);
    const client = createQueryClient({ staleTime: Infinity });
    client.setQueryData(dashboardSummaryKey, dashboardSummaryFixture);

    render(
      <QueryClientProvider client={client}>
        <DashboardScreen />
      </QueryClientProvider>,
    );

    expect(screen.getByText("$13.480")).toBeInTheDocument();
    expect(skeleton()).not.toBeInTheDocument();
  });

  it("gives way to the error, and does not come back with a retry", async () => {
    serveDashboard(500);
    renderWithClient(<DashboardScreen />);
    const button = await screen.findByRole("button", { name: "Reintentar" });
    expect(skeleton()).not.toBeInTheDocument();

    serveDashboard(200, dashboardSummaryFixture);
    await userEvent.click(button);
    expect(skeleton()).not.toBeInTheDocument();
    await screen.findByText("$13.480");
    expect(skeleton()).not.toBeInTheDocument();
  });

  it("does not wait behind a skeleton when there is no connection", async () => {
    onlineManager.setOnline(false);

    renderWithClient(<DashboardScreen />);

    expect(
      await screen.findByText("No pudimos cargar tus gastos"),
    ).toBeInTheDocument();
    expect(skeleton()).not.toBeInTheDocument();
  });

  it("labels the month with the current month in es-CL", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 2, 15, 12));
    serveDashboard(200, dashboardSummaryFixture);

    renderWithClient(<DashboardScreen />);

    expect(await screen.findByText("Gastado en marzo")).toBeInTheDocument();
  });

  it("plays the entrance once data first arrives when motion is allowed", async () => {
    serveDashboard(200, dashboardSummaryFixture);

    renderWithClient(<DashboardScreen />);

    const total = await screen.findByText("$13.480");
    // gsap.from() renders its start state at once: the number starts below its line, the rows hidden.
    await waitFor(() => expect(total.style.transform).toMatch(/translate/));
    const rows = screen.getAllByRole("listitem", { hidden: true });
    expect(rows[0].style.visibility).toBe("hidden");
  });

  it("does not animate at all under reduced motion: the final layout is there at once", async () => {
    mockMatchMedia(prefersReducedMotion);
    serveDashboard(200, dashboardSummaryFixture);

    renderWithClient(<DashboardScreen />);

    const total = await screen.findByText("$13.480");
    const sheet = screen.getByRole("region", { name: "Por categoría" });
    for (const element of [
      total,
      sheet,
      ...screen.getAllByRole("listitem"),
      ...screen.getAllByRole("meter"),
    ]) {
      expect(element.getAttribute("style") ?? "").not.toMatch(
        /visibility|opacity|transform|translate/,
      );
    }
  });

  it("writes each row's share as visible text, heard once, with <1 % for a tiny share", async () => {
    mockMatchMedia(prefersReducedMotion);
    serveDashboard(200, {
      month_total: 100000,
      category_totals: [
        { category: "Supermercado", total: 56000 },
        { category: "Transporte", total: 43700 },
        { category: "Farmacia", total: 300 },
      ],
    });

    renderWithClient(<DashboardScreen />);

    const rows = await screen.findAllByRole("listitem");
    expect(rows[0]).toHaveTextContent(/Supermercado\s*56\s%/);
    expect(rows[1]).toHaveTextContent(/44\s%/);
    expect(rows[2]).toHaveTextContent(/<1\s%/);
    // The meter already announces the share, so the visible text is hidden from screen readers.
    const visibleShare = within(rows[0]).getByText(/^56\s%$/);
    expect(visibleShare.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(within(rows[2]).getByRole("meter")).toHaveAccessibleName(
      /Farmacia: menos de 1\s%\sdel mes/,
    );
  });

  it("names the month the shown data was fetched in, even after the month changes and the refetch fails", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 31, 23, 50));
    serveDashboard(200, dashboardSummaryFixture);

    renderWithClient(<DashboardScreen />);
    await screen.findByText("$13.480");

    vi.setSystemTime(new Date(2027, 0, 1, 0, 10));
    const failing = serveDashboard(500);
    act(() => {
      focusManager.setFocused(false);
      focusManager.setFocused(true);
    });

    await waitFor(() => expect(failing.count).toBe(4));
    expect(screen.getByText("$13.480")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Gastado en diciembre",
    );
    expect(screen.queryByText("Gastado en enero")).not.toBeInTheDocument();
  });

  it("keeps Reintentar mounted and focused while it retries, and shows that it is working", async () => {
    serveDashboard(500);
    renderWithClient(<DashboardScreen />);
    const button = await screen.findByRole("button", { name: "Reintentar" });

    server.use(
      http.get(DASHBOARD_URL, async () => {
        await delay(100);
        return HttpResponse.json({}, { status: 500 });
      }),
    );
    await userEvent.click(button);

    const retrying = await screen.findByRole("button", {
      name: "Reintentando…",
    });
    expect(retrying).toBe(button);
    expect(retrying).toHaveFocus();
    expect(retrying).toHaveAttribute("aria-disabled", "true");
    expect(
      screen.getByText("No pudimos cargar tus gastos"),
    ).toBeInTheDocument();

    expect(
      await screen.findByRole(
        "button",
        { name: "Reintentar" },
        { timeout: 2000 },
      ),
    ).toHaveFocus();
  });

  it("shows the error message, not a bare skeleton, when retrying offline, and recovers when back online", async () => {
    serveDashboard(500);
    renderWithClient(<DashboardScreen />);
    const button = await screen.findByRole("button", { name: "Reintentar" });

    act(() => onlineManager.setOnline(false));
    const calls = serveDashboard(200, dashboardSummaryFixture);
    await userEvent.click(button);

    expect(
      screen.getByText("No pudimos cargar tus gastos"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Cargando tus gastos…")).not.toBeInTheDocument();
    expect(calls.count).toBe(0);

    act(() => onlineManager.setOnline(true));
    expect(await screen.findByText("$13.480")).toBeInTheDocument();
  });

  it("stays in the loading state on 403 until the browser leaves, redirecting once", async () => {
    const calls = serveDashboard(403, { detail: "Forbidden" });

    renderWithClient(<DashboardScreen />);

    await waitFor(() => expect(navigateTo).toHaveBeenCalledTimes(1));
    // Let the query settle into its error, which must not reach the screen.
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(
      screen.queryByText("No pudimos cargar tus gastos"),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveAttribute("aria-busy", "true");
    expect(skeleton()).toBeInTheDocument();
    expect(navigateTo).toHaveBeenCalledWith("/accounts/login/?next=/");
    expect(navigateTo).toHaveBeenCalledTimes(1);
    expect(calls.count).toBe(1);
  });

  it("offers a way out when the browser never leaves for the login page", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    serveDashboard(403, { detail: "Forbidden" });
    renderWithClient(<DashboardScreen />);
    await waitFor(() => expect(navigateTo).toHaveBeenCalledTimes(1));

    await act(() => vi.advanceTimersByTimeAsync(14_000));
    expect(skeleton()).toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(1_100));

    expect(skeleton()).not.toBeInTheDocument();
    // Until then the login page may still arrive. After it, WebKit would refuse the new request.
    expect(stopNavigation).not.toHaveBeenCalled();
    act(() => screen.getByRole("button", { name: "Reintentar" }).click());
    expect(stopNavigation).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(navigateTo).toHaveBeenCalledTimes(2));
  });

  describe("when the server stops answering", () => {
    /** Accepts the request and never answers it. */
    const never = () => new Promise<never>(() => {});
    const errorTitle = () => screen.queryByText("No pudimos cargar tus gastos");
    const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

    /** With the app's real retries and their waits. */
    function renderApp() {
      render(
        <QueryClientProvider client={createQueryClient()}>
          <DashboardScreen />
        </QueryClientProvider>,
      );
    }

    beforeEach(() => {
      mockMatchMedia(prefersReducedMotion);
      vi.useFakeTimers({
        toFake: ["setTimeout", "clearTimeout", "performance"],
      });
    });

    it("shows the error within 20 s, and Reintentar loads the data", async () => {
      server.use(http.get(DASHBOARD_URL, never));
      renderApp();

      await advance(15_000);
      expect(skeleton()).toBeInTheDocument();
      await advance(5_000);
      expect(errorTitle()).toBeInTheDocument();
      expect(skeleton()).not.toBeInTheDocument();

      serveDashboard(200, dashboardSummaryFixture);
      vi.useRealTimers();
      await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));
      expect(await screen.findByText("$13.480")).toBeInTheDocument();
    });

    it("counts the automatic retries in the same 20 s", async () => {
      let calls = 0;
      server.use(
        http.get(DASHBOARD_URL, async () => {
          calls += 1;
          await new Promise((resolve) => setTimeout(resolve, 5_000));
          return HttpResponse.json({}, { status: 500 });
        }),
      );
      renderApp();

      for (let second = 0; second < 20; second++) {
        await advance(1_000);
      }

      expect(calls).toBeGreaterThan(1);
      expect(errorTitle()).toBeInTheDocument();
    });

    it("waits for an answer that takes 8 s", async () => {
      server.use(
        http.get(DASHBOARD_URL, async () => {
          await new Promise((resolve) => setTimeout(resolve, 8_000));
          return HttpResponse.json(dashboardSummaryFixture);
        }),
      );
      renderApp();

      await advance(7_900);
      expect(skeleton()).toBeInTheDocument();
      await advance(200);
      vi.useRealTimers();
      expect(await screen.findByText("$13.480")).toBeInTheDocument();
    });
  });

  it("renders a real category named Sin categoría beside the uncategorized row without a key clash", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    serveDashboard(200, {
      month_total: 3000,
      category_totals: [
        { category: "Sin categoría", total: 2000 },
        { category: null, total: 1000 },
      ],
    });

    renderWithClient(<DashboardScreen />);

    await screen.findByText("$3.000");
    expect(screen.getAllByRole("listitem", { hidden: true })).toHaveLength(2);
    const logged = consoleError.mock.calls.flat().map(String).join(" ");
    expect(logged).not.toMatch(/same key/);
  });
});
