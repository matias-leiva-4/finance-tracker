import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppLink } from "./AppLink";
import { routeAt } from "./routes";
import { useRoute } from "./useRoute";

function Page() {
  return (
    <>
      <p>{useRoute()}</p>
      <AppLink to="summary">Resumen</AppLink>
      <AppLink to="expenses">Gastos</AppLink>
    </>
  );
}

const link = (name: string) => screen.getByRole("link", { name });

beforeEach(() => {
  window.history.replaceState(null, "", "/");
  vi.stubGlobal("scrollTo", vi.fn());
});
afterEach(() => {
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/");
});

describe("the routes", () => {
  it.each([
    ["/", "summary"],
    ["/gastos", "expenses"],
    ["/gastos/", "expenses"],
    ["/otra/cosa", "summary"],
  ])("%s shows %s", (path, route) => {
    expect(routeAt(path)).toBe(route);
  });

  it("opens the page of the address", () => {
    window.history.replaceState(null, "", "/gastos");
    render(<Page />);
    expect(screen.getByText("expenses")).toBeInTheDocument();
  });

  it("changes page without loading the site again, from its top", async () => {
    render(<Page />);
    expect(link("Gastos")).toHaveAttribute("href", "/gastos");

    await userEvent.click(link("Gastos"));

    expect(screen.getByText("expenses")).toBeInTheDocument();
    expect(window.location.pathname).toBe("/gastos");
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
  });

  it("follows the back button", async () => {
    render(<Page />);
    await userEvent.click(link("Gastos"));

    await act(async () => {
      const left = new Promise((r) =>
        window.addEventListener("popstate", r, { once: true }),
      );
      window.history.back();
      await left;
    });

    expect(screen.getByText("summary")).toBeInTheDocument();
  });

  it("adds nothing to the history for the page already open", async () => {
    render(<Page />);
    const before = window.history.length;
    await userEvent.click(link("Resumen"));
    expect(window.history.length).toBe(before);
  });

  it.each([
    ["Command", { metaKey: true }],
    ["Control", { ctrlKey: true }],
    ["Shift", { shiftKey: true }],
    ["the middle button", { button: 1 }],
  ])("leaves a click with %s to the browser", (_, init) => {
    render(<Page />);
    // jsdom cannot open tabs; what counts is that nobody prevented it.
    let prevented = true;
    window.addEventListener(
      "click",
      (event) => {
        prevented = event.defaultPrevented;
        event.preventDefault();
      },
      { once: true },
    );
    fireEvent.click(link("Gastos"), init);
    expect(prevented).toBe(false);
    expect(screen.getByText("summary")).toBeInTheDocument();
  });
});
