import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mockMatchMedia, prefersReducedMotion } from "../test/matchMedia";
import { renderWithClient } from "../test/renderWithClient";
import { dashboardSummaryFixture, serveDashboard } from "../test/server";
import { DashboardScreen } from "./DashboardScreen";

vi.mock("../api/navigation", () => ({ navigateTo: vi.fn() }));

const anyAmount = /\$\s?\d/;

afterEach(() => {
  vi.useRealTimers();
});

describe("DashboardScreen", () => {
  it("shows the hero total and the ranked categories with their share of the month", async () => {
    // The final layout; the entrance has its own tests below.
    mockMatchMedia(prefersReducedMotion);
    serveDashboard(200, dashboardSummaryFixture);

    renderWithClient(<DashboardScreen />);

    const heading = await screen.findByRole("heading", { level: 1 });
    await waitFor(() => expect(heading).toHaveTextContent("$13.480"));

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
  });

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
  });

  it("shows the skeleton and no amount while loading", () => {
    serveDashboard(200, dashboardSummaryFixture);

    renderWithClient(<DashboardScreen />);

    expect(screen.getByRole("main")).toHaveAttribute("aria-busy", "true");
    expect(screen.getByText("Cargando tus gastos…")).toBeInTheDocument();
    expect(screen.queryByText(anyAmount)).not.toBeInTheDocument();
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
});
