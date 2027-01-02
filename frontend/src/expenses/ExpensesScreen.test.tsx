import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expensesSkeletonHtml } from "../frame/skeleton";
import { categoryIcons } from "../icons/categoryIcons";
import { renderWithClient } from "../test/renderWithClient";
import {
  categories,
  expenseOn,
  pageOf,
  serveExpenses,
  type ExpensePage,
} from "../test/server";
import { ExpensesScreen } from "./ExpensesScreen";

const { transporte } = categories;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-31T15:00:00-03:00"));
});
afterEach(() => {
  vi.useRealTimers();
});

const days = () =>
  screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
const merchants = () =>
  screen.getAllByRole("listitem").map((row) => row.textContent);
const search = () => screen.getByRole("searchbox", { name: "Buscar comercio" });
const status = () => screen.getByRole("status");
const older = () => screen.getByRole("button", { name: "Ver días anteriores" });

const december = pageOf([
  expenseOn("2026-12-31", "Supermercado Uno", 24990),
  expenseOn("2026-12-31", "Metro", 6490, transporte),
  expenseOn("2026-12-30", "Comercio 4821", 23500, null),
  expenseOn("2026-12-28", "Bencinera", 18200, transporte),
]);

describe("the list", () => {
  it("has the expenses by day, each day with its total", async () => {
    serveExpenses(() => december);
    renderWithClient(<ExpensesScreen onOpen={() => {}} />);

    await screen.findByText("Metro");

    expect(days()).toEqual(["Hoy $31.480", "Ayer $23.500", "Lunes 28 $18.200"]);
    expect(merchants()).toEqual([
      "Supermercado Uno Supermercado $24.990",
      "Metro Transporte $6.490",
      "Comercio 4821 Sin categoría $23.500",
      "Bencinera Transporte $18.200",
    ]);
    const today = screen.getByRole("region", { name: /^Hoy/ });
    expect(within(today).getAllByRole("listitem")).toHaveLength(2);
    const icons = screen
      .getAllByRole("listitem")
      .map((row) => row.querySelector("path")!.getAttribute("d"));
    expect(icons).toEqual([
      categoryIcons.cart,
      categoryIcons.bus,
      categoryIcons.tag,
      categoryIcons.bus,
    ]);
  });

  it("opens an expense when it is pressed", async () => {
    serveExpenses(() => december);
    const onOpen = vi.fn();
    renderWithClient(<ExpensesScreen onOpen={onOpen} />);

    await userEvent.click(
      await screen.findByRole("button", { name: /^Metro/ }),
    );

    expect(onOpen).toHaveBeenCalledExactlyOnceWith(
      december.days[0].expenses[1],
    );
  });

  it("shows a skeleton while it loads, and says so", async () => {
    serveExpenses(() => new Promise<never>(() => {}));
    renderWithClient(<ExpensesScreen onOpen={() => {}} />);

    expect(screen.getByRole("main")).toHaveAttribute("aria-busy", "true");
    expect(status()).toHaveTextContent("Cargando tus gastos…");
    expect(document.querySelector("[data-skeleton]")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("loads with the picture of the first frame", () => {
    serveExpenses(() => new Promise<never>(() => {}));
    renderWithClient(<ExpensesScreen onOpen={() => {}} />);

    const main = screen.getByRole("main").cloneNode(true) as HTMLElement;
    main.querySelector('[role="status"]')!.remove();
    const plain = main.cloneNode() as HTMLElement;
    plain.innerHTML = expensesSkeletonHtml();
    for (const page of [main, plain]) {
      page
        .querySelector<HTMLElement>("[data-skeleton]")!
        .removeAttribute("style");
    }
    expect(main.isEqualNode(plain)).toBe(true);
  });

  it("says when there are no expenses yet", async () => {
    serveExpenses(() => pageOf([]));
    renderWithClient(<ExpensesScreen onOpen={() => {}} />);
    expect(await screen.findByText("Aún no tienes gastos.")).toBeVisible();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("says when it cannot load, and loads with Reintentar", async () => {
    serveExpenses(() => 500);
    renderWithClient(<ExpensesScreen onOpen={() => {}} />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No pudimos cargar tus gastos",
    );
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);

    serveExpenses(() => december);
    await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("Metro")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("the older days", () => {
  const november = pageOf([expenseOn("2026-11-30", "Farmacia Sur", 12890)]);
  const first: ExpensePage = { ...december, next_before: "2026-12-28" };

  it("load below with a button, which gives the focus to the first of them", async () => {
    const queries = serveExpenses(({ before }) => (before ? november : first));
    renderWithClient(<ExpensesScreen onOpen={() => {}} />);
    await screen.findByText("Metro");
    const button = older();
    button.focus();

    await userEvent.keyboard("{Enter}");

    await screen.findByText("Farmacia Sur");
    expect(queries.map(({ before }) => before)).toEqual(["", "2026-12-28"]);
    expect(days()).toEqual([
      "Hoy $31.480",
      "Ayer $23.500",
      "Lunes 28 $18.200",
      "Lunes 30 de noviembre $12.890",
    ]);
    // There are no more, so the button has gone with the focus it had.
    expect(button).not.toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: /^Lunes 30/ })).toHaveFocus(),
    );
  });

  it("that fail to load leave the others alone, and can be asked for again", async () => {
    serveExpenses(({ before }) => (before ? 500 : first));
    renderWithClient(<ExpensesScreen onOpen={() => {}} />);
    await screen.findByText("Metro");

    await userEvent.click(older());

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No pudimos cargar los días anteriores.",
    );
    expect(screen.getByText("Metro")).toBeInTheDocument();
    const retry = screen.getByRole("button", { name: "Reintentar" });
    expect(retry).toHaveFocus();

    serveExpenses(({ before }) => (before ? november : first));
    await userEvent.click(retry);
    expect(await screen.findByText("Farmacia Sur")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("the search", () => {
  const metro = pageOf([expenseOn("2026-12-31", "Metro", 6490, transporte)]);
  const uno = pageOf([expenseOn("2026-12-31", "Supermercado Uno", 24990)]);

  it("waits for a pause in the typing, and announces what it found", async () => {
    const queries = serveExpenses((q) => (q.search ? metro : december));
    renderWithClient(<ExpensesScreen onOpen={() => {}} />);
    await screen.findByText("Bencinera");

    await userEvent.type(search(), " metro ");

    await waitFor(() => expect(merchants()).toHaveLength(1));
    expect(queries.map((q) => q.search)).toEqual(["", "metro"]);
    expect(status()).toHaveTextContent("1 gasto de «metro».");
  });

  it("keeps the last results until the new ones arrive", async () => {
    let answer: (() => void) | undefined;
    serveExpenses((q) =>
      q.search
        ? new Promise<ExpensePage>((resolve) => {
            answer = () => resolve(metro);
          })
        : december,
    );
    renderWithClient(<ExpensesScreen onOpen={() => {}} />);
    await screen.findByText("Bencinera");

    await userEvent.type(search(), "metro");
    await waitFor(() =>
      expect(screen.getByRole("main")).toHaveAttribute("aria-busy", "true"),
    );
    await waitFor(() => expect(answer).toBeDefined());
    expect(merchants()).toHaveLength(4);
    expect(document.querySelector("[data-skeleton]")).toBeNull();

    answer!();
    await waitFor(() => expect(merchants()).toHaveLength(1));
    expect(screen.getByRole("main")).toHaveAttribute("aria-busy", "false");
  });

  it("ignores an answer that arrives after a newer search", async () => {
    let answerLate: (() => void) | undefined;
    serveExpenses((q) => {
      if (q.search === "metro") {
        return new Promise<ExpensePage>((resolve) => {
          answerLate = () => resolve(metro);
        });
      }
      return q.search === "uno" ? uno : december;
    });
    renderWithClient(<ExpensesScreen onOpen={() => {}} />);
    await screen.findByText("Bencinera");

    await userEvent.type(search(), "metro");
    await waitFor(() =>
      expect(screen.getByRole("main")).toHaveAttribute("aria-busy", "true"),
    );
    await waitFor(() => expect(answerLate).toBeDefined());
    await userEvent.clear(search());
    await userEvent.type(search(), "uno");
    await waitFor(() => expect(merchants()).toHaveLength(1));
    answerLate!();
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(merchants()[0]).toMatch(/^Supermercado Uno/);
  });

  it("says when nothing matches, and clearing it brings everything back", async () => {
    serveExpenses((q) => (q.search ? pageOf([]) : december));
    renderWithClient(<ExpensesScreen onOpen={() => {}} />);
    await screen.findByText("Bencinera");
    expect(screen.queryByRole("button", { name: /Borrar/ })).toBeNull();

    await userEvent.type(search(), "xyz");
    expect(
      await screen.findByText("No encontramos gastos de «xyz»."),
    ).toBeVisible();

    await userEvent.click(
      screen.getByRole("button", { name: "Borrar búsqueda" }),
    );
    expect(search()).toHaveValue("");
    expect(search()).toHaveFocus();
    expect(await screen.findByText("Bencinera")).toBeInTheDocument();
  });

  it("keeps what was typed when it fails, and tries again", async () => {
    serveExpenses((q) => (q.search ? 500 : december));
    renderWithClient(<ExpensesScreen onOpen={() => {}} />);
    await screen.findByText("Bencinera");
    await userEvent.type(search(), "metro");

    const retry = await screen.findByRole("button", { name: "Reintentar" });
    expect(search()).toHaveValue("metro");

    serveExpenses(() => metro);
    await userEvent.click(retry);
    expect(await screen.findByText("Metro")).toBeInTheDocument();
  });

  it("does not load the page when Enter sends it", async () => {
    serveExpenses((q) => (q.search ? metro : december));
    renderWithClient(<ExpensesScreen onOpen={() => {}} />);
    await screen.findByText("Bencinera");
    const sent = vi.fn<(event: Event) => void>();
    window.addEventListener("submit", sent, { once: true });

    await userEvent.type(search(), "metro{Enter}");

    expect(sent.mock.calls[0][0].defaultPrevented).toBe(true);
    await waitFor(() => expect(merchants()).toHaveLength(1));
  });
});
