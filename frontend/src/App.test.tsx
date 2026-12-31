import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { dashboardSummaryFixture, serveDashboard } from "./test/server";
import { renderWithClient } from "./test/renderWithClient";
import App from "./App";

vi.mock("./api/navigation", () => ({ navigateTo: vi.fn() }));

describe("App", () => {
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
