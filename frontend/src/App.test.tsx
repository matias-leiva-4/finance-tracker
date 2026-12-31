import { focusManager } from "@tanstack/react-query";
import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { navigateTo, stopNavigation } from "./api/navigation";
import { startAgain } from "./api/session";
import {
  dashboardSummaryFixture,
  pageOf,
  serveDashboard,
  serveExpenses,
} from "./test/server";
import { renderWithClient } from "./test/renderWithClient";
import App from "./App";

vi.mock("./api/navigation", () => ({
  navigateTo: vi.fn(),
  stopNavigation: vi.fn(),
}));

beforeEach(() => {
  vi.mocked(navigateTo).mockClear();
  vi.mocked(stopNavigation).mockClear();
  startAgain();
  window.history.replaceState(null, "", "/");
  window.scrollTo = vi.fn();
});

afterEach(() => vi.useRealTimers());

const link = (name: string) => screen.getByRole("link", { name });
const total = () => screen.queryByText("$13.480");

describe("App", () => {
  beforeEach(() => {
    serveExpenses(() => pageOf([]));
  });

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

const skeleton = () => document.querySelector("[data-skeleton]");

describe("a session that is over", () => {
  it.each([
    ["/", "/accounts/login/?next=/"],
    ["/gastos", "/accounts/login/?next=/gastos"],
  ])("on %s goes once to the login, which comes back", async (path, login) => {
    window.history.replaceState(null, "", path);
    const calls = serveDashboard(403, { detail: "Forbidden" });
    const queries = serveExpenses(() => 403);
    renderWithClient(<App />);

    await waitFor(() => expect(navigateTo).toHaveBeenCalledWith(login));
    // Let the query settle into its error, which must not reach the screen.
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));

    expect(navigateTo).toHaveBeenCalledTimes(1);
    expect(calls.count + queries.length).toBe(1);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("main")).toHaveAttribute("aria-busy", "true");
    expect(skeleton()).toBeInTheDocument();
  });

  it("takes what was loaded off the screen, and out of the memory", async () => {
    serveDashboard(200, dashboardSummaryFixture);
    renderWithClient(<App />);
    await screen.findByText("$13.480");

    serveDashboard(403, { detail: "Forbidden" });
    act(() => {
      focusManager.setFocused(false);
      focusManager.setFocused(true);
    });
    await waitFor(() => expect(navigateTo).toHaveBeenCalledTimes(1));

    expect(document.body).not.toHaveTextContent(/\$\d/);
    // The back button may bring this page back as it was, with a new session or none.
    act(() => startAgain());
    expect(document.body).not.toHaveTextContent(/\$\d/);
    focusManager.setFocused(undefined);
  });

  it("offers a way out when the browser never leaves for the login", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    serveDashboard(403, { detail: "Forbidden" });
    renderWithClient(<App />);
    await waitFor(() => expect(navigateTo).toHaveBeenCalledTimes(1));

    await act(() => vi.advanceTimersByTimeAsync(14_000));
    expect(skeleton()).toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(1_100));

    expect(skeleton()).toBeNull();
    // Until then the login page may still arrive. After it, WebKit would refuse the new request.
    expect(stopNavigation).not.toHaveBeenCalled();
    act(() => screen.getByRole("button", { name: "Reintentar" }).click());
    expect(stopNavigation).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(navigateTo).toHaveBeenCalledTimes(2));
  });
});

describe("the back button", () => {
  it("never shows what this page had loaded before asking again", async () => {
    serveDashboard(200, dashboardSummaryFixture);
    renderWithClient(<App />);
    await screen.findByText("$13.480");
    const calls = serveDashboard(403, { detail: "Forbidden" });

    act(() => {
      window.dispatchEvent(
        Object.assign(new Event("pageshow"), { persisted: true }),
      );
    });

    expect(document.body).not.toHaveTextContent(/\$\d/);
    await waitFor(() => expect(navigateTo).toHaveBeenCalledTimes(1));
    expect(calls.count).toBe(1);
  });
});
