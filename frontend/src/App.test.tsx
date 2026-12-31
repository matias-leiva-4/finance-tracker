import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { dashboardSummaryFixture, serveDashboard } from "./test/server";
import { renderWithClient } from "./test/renderWithClient";
import App from "./App";

vi.mock("./api/navigation", () => ({ navigateTo: vi.fn() }));

beforeEach(() => {
  window.history.replaceState(null, "", "/");
  window.scrollTo = vi.fn();
});

const link = (name: string) => screen.getByRole("link", { name });
const total = () => screen.queryByText("$13.480");

describe("App", () => {
  it("has a title for each page, and moves the focus to the one that opens", async () => {
    serveDashboard(200, dashboardSummaryFixture);
    renderWithClient(<App />);
    expect(document.title).toBe("Resumen · Finanzas");
    expect(document.body).toHaveFocus();

    await userEvent.click(link("Gastos"));

    expect(document.title).toBe("Gastos · Finanzas");
    expect(
      screen.getByRole("heading", { level: 1, name: "Gastos" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("main", { name: "Gastos" })).toHaveFocus();
    expect(link("Gastos")).toHaveAttribute("aria-current", "page");
    expect(document.querySelectorAll(".frame-backdrop, main")).toHaveLength(1);
  });

  it("opens /gastos directly, without asking for the month", async () => {
    const calls = serveDashboard(200, dashboardSummaryFixture);
    window.history.replaceState(null, "", "/gastos");
    renderWithClient(<App />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Gastos" }),
    ).toBeInTheDocument();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(calls.count).toBe(0);
  });

  it("comes back to the month at once: no skeleton and no second entrance", async () => {
    serveDashboard(200, dashboardSummaryFixture);
    renderWithClient(<App />);
    await screen.findByText("$13.480");
    await waitFor(
      () => expect(document.querySelector("[data-skeleton]")).toBeNull(),
      { timeout: 2000 },
    );
    await userEvent.click(link("Gastos"));
    expect(total()).not.toBeInTheDocument();

    await userEvent.click(link("Resumen"));

    expect(total()).toBeInTheDocument();
    expect(total()!.style.transform).toBe("");
    expect(document.querySelector("[data-skeleton]")).toBeNull();
  });

  it("renders the formatted month total and every category", async () => {
    serveDashboard(200, dashboardSummaryFixture);

    renderWithClient(<App />);

    expect(await screen.findByText("$13.480")).toBeInTheDocument();
    expect(screen.getByText("Supermercado")).toBeInTheDocument();
    expect(screen.getByText("$8.990")).toBeInTheDocument();
    expect(screen.getByText("Sin categoría")).toBeInTheDocument();
    expect(screen.getByText("$4.490")).toBeInTheDocument();
  });
});
