import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { navigationHtml } from "../frame/navigation";
import { Navigation } from "./Navigation";

const root = document.documentElement;
const nav = () => screen.getByRole("navigation", { name: "Principal" });
const names = () =>
  Array.from(
    nav().querySelectorAll("a, button"),
    (control) => control.textContent,
  );
const toggle = () => screen.getByRole("button", { name: "Barra lateral" });

beforeEach(() => {
  localStorage.clear();
  delete root.dataset.sidebar;
});
afterEach(() => vi.restoreAllMocks());

describe("the navigation", () => {
  it("has both pages and announces the current one", () => {
    render(<Navigation route="expenses" />);

    expect(screen.getByRole("link", { name: "Gastos" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Resumen" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("has no button without an action", () => {
    render(<Navigation route="summary" />);
    expect(names()).toEqual(["Barra lateral", "Resumen", "Gastos"]);
  });

  it("shows each action it receives, in the order of the sidebar", async () => {
    const onAddExpense = vi.fn();
    const onSignOut = vi.fn();
    render(
      <Navigation
        route="summary"
        onAddExpense={onAddExpense}
        onSignOut={onSignOut}
      />,
    );
    expect(names()).toEqual([
      "Barra lateral",
      "Resumen",
      "Gastos",
      "Agregar gasto",
      "Cerrar sesión",
    ]);

    await userEvent.click(
      screen.getByRole("button", { name: "Agregar gasto" }),
    );
    expect(onAddExpense).toHaveBeenCalledTimes(1);
    await userEvent.click(
      screen.getByRole("button", { name: "Cerrar sesión" }),
    );
    expect(onSignOut).toHaveBeenCalledTimes(1);
  });

  it("collapses, keeps every name, and remembers it", async () => {
    const { unmount } = render(<Navigation route="summary" />);
    const before = names();
    expect(toggle()).toHaveAttribute("aria-expanded", "true");

    await userEvent.click(toggle());

    expect(toggle()).toHaveAttribute("aria-expanded", "false");
    expect(root.dataset.sidebar).toBe("collapsed");
    expect(names()).toEqual(before);

    unmount();
    delete root.dataset.sidebar;
    render(<Navigation route="summary" />);
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
    expect(root.dataset.sidebar).toBe("collapsed");

    await userEvent.click(toggle());
    expect(root.dataset.sidebar).toBeUndefined();
  });

  it("still collapses when the browser does not let it remember", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("denied");
    });
    render(<Navigation route="summary" />);
    await userEvent.click(toggle());
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
  });

  // index.html's first frame and the login page draw it without React.
  it.each([
    ["summary", false],
    ["expenses", true],
  ] as const)(
    "is the same without React (%s, collapsed: %s)",
    (route, collapsed) => {
      if (collapsed) {
        localStorage.setItem("finanzas:sidebar", "collapsed");
      }
      const { container } = render(
        <Navigation
          route={route}
          onAddExpense={() => {}}
          onSignOut={() => {}}
        />,
      );
      const plain = document.createElement("div");
      plain.innerHTML = navigationHtml(route, collapsed);
      expect(container.innerHTML).toBe(plain.innerHTML);
    },
  );
});
