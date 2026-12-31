import { focusManager } from "@tanstack/react-query";
import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { navigateTo, stopNavigation } from "./api/navigation";
import { startAgain } from "./api/session";
import {
  dashboardSummaryFixture,
  emptyMonthFixture,
  expenseOn,
  LOGOUT_URL,
  pageOf,
  server,
  serveDashboard,
  serveExpenses,
} from "./test/server";
import { mockMatchMedia, prefersReducedMotion } from "./test/matchMedia";
import { http, HttpResponse } from "msw/http";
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

describe("signing out", () => {
  // The button of Resumen comes in with the rows: here it is there at once.
  beforeEach(() => {
    mockMatchMedia(prefersReducedMotion);
  });

  const buttons = () =>
    screen.getAllByRole("button", { name: "Cerrar sesión" });

  /** Serves the logout like Django: only with the token of its cookie. */
  function serveLogout(answer: () => Response | Promise<Response>) {
    const tokens: (string | null)[] = [];
    document.cookie = "csrftoken=token-1";
    server.use(
      http.post(LOGOUT_URL, ({ request }) => {
        tokens.push(request.headers.get("X-CSRFToken"));
        return answer();
      }),
    );
    return tokens;
  }

  it("is in the sidebar, and at the end of Resumen for the phone", async () => {
    serveDashboard(200, dashboardSummaryFixture);
    renderWithClient(<App />);
    // Nothing below the skeleton: it would move when the data arrives.
    expect(buttons()).toHaveLength(1);
    await screen.findByText("$13.480");

    await waitFor(() => expect(buttons()).toHaveLength(2));
    const [inSidebar, atTheEnd] = buttons();
    expect(inSidebar.closest("nav")).not.toBeNull();
    expect(screen.getByRole("main").lastElementChild).toBe(atTheEnd);
    await userEvent.click(link("Gastos"));
    expect(buttons()).toHaveLength(1);
  });

  it("posts with the token, clears the page and goes to the login", async () => {
    serveDashboard(200, dashboardSummaryFixture);
    const tokens = serveLogout(() => new HttpResponse("<form></form>"));
    renderWithClient(<App />);
    await screen.findByText("$13.480");

    await waitFor(() => expect(buttons()).toHaveLength(2));
    await userEvent.click(buttons()[1]);

    await waitFor(() =>
      expect(navigateTo).toHaveBeenCalledWith("/accounts/login/"),
    );
    expect(tokens).toEqual(["token-1"]);
    expect(document.body).not.toHaveTextContent(/\$\d/);
  });

  it("sends one request for two presses", async () => {
    serveDashboard(200, emptyMonthFixture);
    let answer = () => {};
    const tokens = serveLogout(
      () =>
        new Promise((resolve) => {
          answer = () => resolve(new HttpResponse());
        }),
    );
    renderWithClient(<App />);
    await screen.findByText("$0");

    await userEvent.dblClick(buttons()[0]);

    await waitFor(() => expect(tokens).toHaveLength(1));
    answer();
    await waitFor(() => expect(navigateTo).toHaveBeenCalledTimes(1));
    expect(tokens).toHaveLength(1);
  });

  it.each([
    ["refuses", () => new HttpResponse(null, { status: 403 })],
    ["does not answer", () => HttpResponse.error()],
  ])("stays and says so when the server %s", async (_, answer) => {
    serveExpenses(() => pageOf([expenseOn("2026-12-31", "Metro", 6490)]));
    window.history.replaceState(null, "", "/gastos");
    serveLogout(answer);
    renderWithClient(<App />);
    await screen.findByText("Metro");

    await userEvent.click(buttons()[0]);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No pudimos cerrar tu sesión. Intenta de nuevo.",
    );
    expect(navigateTo).not.toHaveBeenCalled();
    expect(screen.getByText("Metro")).toBeInTheDocument();
  });
});
