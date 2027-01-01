import { focusManager, onlineManager } from "@tanstack/react-query";
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw/http";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";
import { navigateTo } from "../api/navigation";
import { startAgain } from "../api/session";
import { mockMatchMedia, prefersReducedMotion } from "../test/matchMedia";
import { renderWithClient } from "../test/renderWithClient";
import {
  categories,
  dashboardSummaryFixture,
  expenseOn,
  EXPENSES_URL,
  LOGOUT_URL,
  pageOf,
  serveCategories,
  serveDashboard,
  serveExpenses,
  server,
  type Expense,
} from "../test/server";

vi.mock("../api/navigation", () => ({
  navigateTo: vi.fn(),
  stopNavigation: vi.fn(),
}));

const uno: Expense = {
  ...expenseOn("2026-12-31", "Supermercado Uno", 8990),
  id: 1,
};
const kiosko: Expense = {
  ...expenseOn("2026-12-31", "Kiosko", 4490, null),
  id: 2,
};

const log: string[] = [];
let saved: Expense[] = [];

/** A small Django: it deletes, and answers with what is left. */
function serveApi(
  deletion: () => Response | Promise<Response> = () =>
    new HttpResponse(null, { status: 204 }),
) {
  serveExpenses(() => pageOf(saved));
  serveCategories(Object.values(categories));
  serveDashboard(200, dashboardSummaryFixture);
  server.use(
    http.delete(`${EXPENSES_URL}:id/`, async ({ params }) => {
      log.push(`DELETE ${String(params.id)}`);
      const answer = await deletion();
      if (answer.status === 204 || answer.status === 404) {
        saved = saved.filter(({ id }) => id !== Number(params.id));
      }
      return answer;
    }),
    http.post(LOGOUT_URL, () => {
      log.push("sign out");
      return new HttpResponse();
    }),
  );
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date("2026-12-31T15:00:00-03:00"));
  vi.mocked(navigateTo).mockClear();
  startAgain();
  mockMatchMedia(prefersReducedMotion);
  window.history.replaceState(null, "", "/gastos");
  log.length = 0;
  saved = [uno, kiosko];
  serveApi();
});
afterEach(() => {
  vi.useRealTimers();
});

const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const row = (name: string) =>
  screen.queryByRole("button", { name: new RegExp(`^${name}`) });
const undo = () => screen.queryByRole("button", { name: "Deshacer" });
const press = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));

async function open() {
  renderWithClient(<App />);
  await screen.findByText("Kiosko");
}
async function remove(name: string) {
  await userEvent.click(row(name)!);
  await press("Borrar gasto");
}

describe("a deletion", () => {
  it("takes the expense away at once, and sends it when the wait is over", async () => {
    await open();
    await remove("Kiosko");

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(row("Kiosko")).toBeNull();
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
      "Hoy $8.990",
    );
    expect(undo()!.closest('[role="status"]')).toHaveTextContent(
      "Gasto borrado",
    );
    // Announced, but the focus is the page's.
    expect(screen.getByRole("main")).toHaveFocus();

    await userEvent.click(screen.getByRole("link", { name: "Resumen" }));
    expect(await screen.findByText("$8.990", { selector: "[data-enter]" }));
    expect(screen.getByText("2 gastos")).toBeInTheDocument();
    expect(screen.queryByText("Sin categoría")).toBeNull();

    await wait(4_000);
    expect(log).toEqual([]);
    await wait(2_500);
    expect(log).toEqual(["DELETE 2"]);
    expect(undo()).toBeNull();
  });

  it("loads the older days when it was the last of the ones on screen", async () => {
    const old = { ...expenseOn("2026-12-01", "Cine", 7000), id: 3 };
    const queries = serveExpenses(({ before }) =>
      before ? pageOf([old]) : pageOf(saved, "2026-12-30"),
    );
    await open();
    await remove("Kiosko");
    await remove("Supermercado Uno");
    expect(screen.queryByText("Aún no tienes gastos.")).toBeNull();
    expect(await screen.findByText("Cine")).toBeInTheDocument();
    expect(queries.filter(({ before }) => before)).toHaveLength(1);
    // Nobody asked for them: the focus stays.
    expect(screen.getByRole("main")).toHaveFocus();
  });

  it("offers to try again when those older days fail", async () => {
    let fails = true;
    const old = { ...expenseOn("2026-12-01", "Cine", 7000), id: 3 };
    serveExpenses(({ before }) =>
      before ? (fails ? 400 : pageOf([old])) : pageOf(saved, "2026-12-30"),
    );
    await open();
    await remove("Kiosko");
    await remove("Supermercado Uno");
    expect(
      await screen.findByText("No pudimos cargar los días anteriores."),
    ).toBeInTheDocument();
    expect(screen.queryByText("Aún no tienes gastos.")).toBeNull();
    fails = false;
    await press("Reintentar");
    expect(await screen.findByText("Cine")).toBeInTheDocument();
  });

  it("is not brought back by a refetch", async () => {
    await open();
    await remove("Kiosko");
    const queries = serveExpenses(() => pageOf(saved));
    act(() => {
      focusManager.setFocused(false);
      focusManager.setFocused(true);
    });
    await waitFor(() => expect(queries).toHaveLength(1));
    await wait(100);
    expect(row("Kiosko")).toBeNull();
    focusManager.setFocused(undefined);
  });

  it("can be undone: nothing is sent, and the expense is where it was", async () => {
    await open();
    await remove("Kiosko");
    await press("Deshacer");

    expect(row("Kiosko")).toHaveFocus();
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
      "Hoy $13.480",
    );
    await wait(10_000);
    expect(log).toEqual([]);
    expect(undo()).toBeNull();
  });

  it("waits while the notice has the pointer or the focus", async () => {
    await open();
    await remove("Kiosko");
    await wait(5_000);
    fireEvent.pointerMove(undo()!.parentElement!, { clientX: 40 });
    fireEvent.pointerMove(undo()!.parentElement!, { clientX: 41 });
    await wait(20_000);
    expect(log).toEqual([]);
    fireEvent.pointerLeave(undo()!.parentElement!);
    act(() => undo()!.focus());
    await wait(20_000);
    expect(log).toEqual([]);
    act(() => screen.getByRole("main").focus());
    await wait(1_500);
    expect(log).toEqual(["DELETE 2"]);
  });

  it("does not wait for a pointer that was already there when the notice came", async () => {
    await open();
    await remove("Kiosko");
    // What Chrome says when something appears under a mouse at rest: also a move, to where it was.
    const at = { clientX: 40, clientY: 700 };
    fireEvent.pointerEnter(undo()!.parentElement!, at);
    fireEvent.pointerMove(undo()!.parentElement!, at);
    fireEvent.pointerMove(undo()!.parentElement!, at);
    await wait(6_500);
    expect(log).toEqual(["DELETE 2"]);
  });

  it("gives someone with a keyboard the time to get there", async () => {
    await open();
    await remove("Kiosko");
    await wait(5_000);
    // From the page, it is one step back.
    await userEvent.tab({ shift: true });
    expect(undo()).toHaveFocus();
    await userEvent.tab();
    await wait(5_000);
    expect(log).toEqual([]);
  });

  it("waits while a form covers the notice", async () => {
    await open();
    await remove("Kiosko");
    await userEvent.click(row("Supermercado Uno")!);
    await wait(20_000);
    expect(log).toEqual([]);
    await userEvent.keyboard("{Escape}");
    expect(undo()).toBeInTheDocument();
  });

  it("sends the first one when there is a second", async () => {
    await open();
    await remove("Kiosko");
    await remove("Supermercado Uno");
    await waitFor(() => expect(log).toEqual(["DELETE 2"]));
    expect(screen.getAllByRole("button", { name: "Deshacer" })).toHaveLength(1);
    expect(screen.getByText("Aún no tienes gastos.")).toBeInTheDocument();
    await press("Deshacer");
    await wait(500);
    expect(row("Supermercado Uno")).toBeInTheDocument();
    expect(row("Kiosko")).toBeNull();
  });

  it("is sent before signing out", async () => {
    await open();
    await remove("Kiosko");
    await press("Cerrar sesión");
    await waitFor(() => expect(navigateTo).toHaveBeenCalled());
    expect(log).toEqual(["DELETE 2", "sign out"]);
  });

  it("counts as done when the expense was already gone", async () => {
    serveApi(() => new HttpResponse(null, { status: 404 }));
    await open();
    await remove("Kiosko");
    await wait(6_500);
    expect(row("Kiosko")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("puts the expense back and says so when the server refuses", async () => {
    serveApi(() => new HttpResponse(null, { status: 500 }));
    await open();
    await remove("Kiosko");
    await wait(6_500);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No pudimos borrar el gasto de Kiosko. Sigue en tu lista.",
    );
    expect(row("Kiosko")).toBeInTheDocument();
  });

  const unknown =
    "No supimos si se borró el gasto de Kiosko. Revisa si sigue en tu lista.";

  it.each([
    ["lost", () => HttpResponse.error()],
    ["the gateway's", () => new HttpResponse(null, { status: 504 })],
  ])(
    "only says what it knows when the answer is %s, and the list has the truth",
    async (_, answer) => {
      // Django deletes it; the answer never comes.
      serveApi(() => {
        saved = [uno];
        return answer();
      });
      await open();
      await remove("Kiosko");
      await wait(6_500);
      expect(await screen.findByRole("alert")).toHaveTextContent(unknown);
      expect(row("Kiosko")).toBeNull();
      expect(row("Supermercado Uno")).toBeInTheDocument();
    },
  );

  it("shows the expense again when the request never arrived", async () => {
    serveApi(() => HttpResponse.error());
    await open();
    await remove("Kiosko");
    await wait(6_500);
    expect(await screen.findByRole("alert")).toHaveTextContent(unknown);
    expect(row("Kiosko")).toBeInTheDocument();
  });

  it("says so at once without a connection", async () => {
    serveApi(() => HttpResponse.error());
    await open();
    await remove("Kiosko");
    act(() => onlineManager.setOnline(false));
    await wait(6_500);
    expect(screen.getByRole("alert")).toHaveTextContent(unknown);
    expect(row("Kiosko")).toBeInTheDocument();
    act(() => onlineManager.setOnline(true));
  });

  describe("on its way, with Resumen open", () => {
    const without = {
      month_total: 8990,
      expense_count: 2,
      category_totals: [dashboardSummaryFixture.category_totals[0]],
    };
    const numeral = () =>
      document.querySelector("main .frame-numeral")?.textContent;
    const refocus = () =>
      act(() => {
        focusManager.setFocused(false);
        focusManager.setFocused(true);
      });
    afterEach(() => focusManager.setFocused(undefined));

    /** Django has deleted it, and its answer waits for `answer`. */
    async function deleteSlowly(answer: () => Response) {
      let finish = () => {};
      serveApi(async () => {
        saved = [uno];
        serveDashboard(200, without);
        await new Promise<void>((resolve) => {
          finish = resolve;
        });
        return answer();
      });
      await open();
      await userEvent.click(screen.getByRole("link", { name: "Resumen" }));
      await waitFor(() => expect(numeral()).toBe("$13.480"));
      await userEvent.click(screen.getByRole("link", { name: "Gastos" }));
      await screen.findByText("Kiosko");
      await remove("Kiosko");
      await userEvent.click(screen.getByRole("link", { name: "Resumen" }));
      expect(numeral()).toBe("$8.990");
      await wait(6_500);
      expect(log).toEqual(["DELETE 2"]);
      return () => finish();
    }

    it.each([
      ["arrives", () => new HttpResponse(null, { status: 204 })],
      ["is lost", () => HttpResponse.error()],
    ])(
      "is subtracted once when Resumen asks again and then the answer %s",
      async (_, answer) => {
        const finish = await deleteSlowly(answer);
        const seen = new Set<string | null | undefined>();
        const watcher = new MutationObserver(() => seen.add(numeral()));
        watcher.observe(document.body, {
          subtree: true,
          childList: true,
          characterData: true,
        });
        refocus();
        await wait(500);
        expect(numeral()).toBe("$8.990");
        finish();
        await wait(500);
        watcher.disconnect();
        expect(numeral()).toBe("$8.990");
        expect([...seen].filter((text) => text !== "$8.990")).toEqual([]);
      },
    );
  });

  it("is forgotten, unsent, when the session is over", async () => {
    await open();
    await remove("Kiosko");
    serveExpenses(() => 403);
    act(() => {
      focusManager.setFocused(false);
      focusManager.setFocused(true);
    });
    await waitFor(() => expect(navigateTo).toHaveBeenCalled());
    focusManager.setFocused(undefined);
    await wait(10_000);
    expect(undo()).toBeNull();
    expect(log).toEqual([]);
  });
});

describe("the question about a merchant", () => {
  const { transporte } = categories;
  let categorized = 0;
  let answer: () => Response | Promise<Response>;

  beforeEach(() => {
    categorized = 0;
    answer = () => HttpResponse.json({ categorized });
    server.use(
      http.patch(`${EXPENSES_URL}:id/`, async ({ request, params }) => {
        log.push(`PATCH ${String(params.id)}`);
        const body = (await request.json()) as {
          merchant?: string;
          category_id?: number | null;
        };
        const before = saved.find(({ id }) => id === Number(params.id))!;
        const after = {
          ...before,
          merchant: body.merchant ?? before.merchant,
        };
        if (body.category_id !== undefined) {
          after.category =
            Object.values(categories).find(
              ({ id }) => id === body.category_id,
            ) ?? null;
        }
        saved = saved.map((expense) => (expense === before ? after : expense));
        return HttpResponse.json(after);
      }),
      http.post(`${EXPENSES_URL}:id/remember-category/`, ({ params }) => {
        log.push(`REMEMBER ${String(params.id)}`);
        return answer();
      }),
    );
  });

  const always = () => screen.queryByRole("button", { name: "Usar siempre" });
  async function change(name: string, category: string) {
    await userEvent.click(row(name)!);
    const dialog = within(screen.getByRole("dialog"));
    await dialog.findByRole("option", { name: "Supermercado" });
    await userEvent.selectOptions(dialog.getByLabelText("Categoría"), category);
    await press("Guardar");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  }

  it("comes after a new category, and does nothing when it is ignored", async () => {
    await open();
    await change("Kiosko", "Transporte");

    expect(always()!.closest('[role="status"]')).toHaveTextContent(
      "¿Usar Transporte siempre para Kiosko?",
    );
    expect(row("Kiosko")).toHaveFocus();
    await wait(15_000);
    expect(always()).toBeNull();
    expect(log).toEqual(["PATCH 2"]);
  });

  it("does not come without a category, nor when it stayed the same", async () => {
    await open();
    await change("Supermercado Uno", "Sin categoría");
    expect(always()).toBeNull();
    await userEvent.click(row("Kiosko")!);
    await userEvent.type(screen.getByLabelText("Monto"), "0");
    await press("Guardar");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(always()).toBeNull();
  });

  it.each([
    [0, "Listo. Usaremos Transporte para Kiosko."],
    [1, "Listo. También quedó en Transporte 1 gasto que no tenía categoría."],
    [
      3,
      "Listo. También quedaron en Transporte 3 gastos que no tenían categoría.",
    ],
  ])("accepted, says that it filled in %i", async (count, message) => {
    categorized = count;
    await open();
    await change("Kiosko", "Transporte");
    saved = [{ ...uno, category: transporte }, ...saved.slice(1)];
    await press("Usar siempre");

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(log).toEqual(["PATCH 2", "REMEMBER 2"]);
    expect(row("Supermercado Uno")).toHaveTextContent("Transporte");
    expect(screen.getByRole("main")).toHaveFocus();
    await wait(10_000);
    expect(screen.queryByText(message)).toBeNull();
  });

  it("stays when it fails, to try again", async () => {
    answer = () => new HttpResponse(null, { status: 500 });
    await open();
    await change("Kiosko", "Transporte");
    await press("Usar siempre");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No pudimos guardarlo. Intenta de nuevo.",
    );
    answer = () => HttpResponse.json({ categorized: 0 });
    await press("Usar siempre");
    expect(
      await screen.findByText("Listo. Usaremos Transporte para Kiosko."),
    ).toBeInTheDocument();
  });

  /** Saves the expense again, with another merchant. */
  async function rename(from: string, to: string) {
    await userEvent.click(row(from)!);
    const merchant = screen.getByLabelText("Comercio");
    await userEvent.clear(merchant);
    await userEvent.type(merchant, to);
    await press("Guardar");
  }
  const closed = () =>
    waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

  describe("when the expense is saved again", () => {
    it("goes away with another merchant", async () => {
      await open();
      await change("Kiosko", "Transporte");
      await rename("Kiosko", "Almacén");
      await closed();
      expect(row("Almacén")).toBeInTheDocument();
      expect(always()).toBeNull();
    });

    it("goes away without a category", async () => {
      await open();
      await change("Kiosko", "Transporte");
      await change("Kiosko", "Sin categoría");
      expect(always()).toBeNull();
    });

    it("gives way to the one about another category", async () => {
      await open();
      await change("Kiosko", "Transporte");
      await change("Kiosko", "Supermercado");
      expect(screen.getAllByText(/^¿Usar/)).toHaveLength(1);
      expect(
        screen.getByText("¿Usar Supermercado siempre para Kiosko?"),
      ).toBeInTheDocument();
    });

    it("goes away also while it waits for its turn", async () => {
      saved = [...saved, { ...uno, id: 3, merchant: "Cine" }];
      await open();
      await remove("Cine");
      await change("Kiosko", "Transporte");
      await rename("Kiosko", "Almacén");
      await closed();
      expect(undo()).toBeInTheDocument();
      await wait(6_500);
      expect(log).toContain("DELETE 3");
      expect(always()).toBeNull();
      expect(screen.queryByText(/^¿Usar/)).toBeNull();
    });

    it("goes away when nobody knows if it was saved", async () => {
      await open();
      await change("Kiosko", "Transporte");
      server.use(http.patch(`${EXPENSES_URL}:id/`, () => HttpResponse.error()));
      await rename("Kiosko", "Almacén");
      await screen.findByText(/^No pudimos guardar el gasto/);
      await press("Cancelar");
      await press("Descartar");
      expect(always()).toBeNull();
    });

    it("stays when the API refused what was typed", async () => {
      await open();
      await change("Kiosko", "Transporte");
      server.use(
        http.patch(`${EXPENSES_URL}:id/`, () =>
          HttpResponse.json({ merchant: ["No."] }, { status: 400 }),
        ),
      );
      await rename("Kiosko", "Almacén");
      await screen.findByText("No.");
      await press("Cancelar");
      await press("Descartar");
      expect(always()).toBeInTheDocument();
    });

    it("is answered first when it was already being sent", async () => {
      let finish = () => {};
      answer = async () => {
        await new Promise<void>((resolve) => {
          finish = resolve;
        });
        // What Django does: it uses the merchant the expense has now.
        log.push(`RULE ${saved.find(({ id }) => id === 2)!.merchant}`);
        return HttpResponse.json({ categorized: 0 });
      };
      await open();
      await change("Kiosko", "Transporte");
      await press("Usar siempre");
      await rename("Kiosko", "Almacén");
      await wait(1_000);
      expect(log).toEqual(["PATCH 2", "REMEMBER 2"]);
      finish();
      await closed();
      expect(log).toEqual(["PATCH 2", "REMEMBER 2", "RULE Kiosko", "PATCH 2"]);
      expect(always()).toBeNull();
      expect(
        screen.getByText("Listo. Usaremos Transporte para Kiosko."),
      ).toBeInTheDocument();
    });
  });

  describe("that fills in a deleted expense which waits", () => {
    const total = (category: string | null, amount: number) => ({
      category,
      icon: "tag" as const,
      total: amount,
    });
    const month = (category: string | null) => ({
      month_total: 14480,
      expense_count: 3,
      category_totals: [total("Supermercado", 8990), total(category, 5490)],
    });
    let finish = () => {};
    const resumen = async () => {
      await userEvent.click(screen.getByRole("link", { name: "Resumen" }));
      await screen.findByText("Supermercado");
      await wait(100);
    };
    const rows = () =>
      Array.from(
        document.querySelectorAll("main .frame-row"),
        (line) => line.textContent,
      ).join();
    /** The next answer of the list waits for what this returns. */
    const holdList = () => {
      let release = () => {};
      const held = new Promise<void>((resolve) => {
        release = resolve;
      });
      server.use(
        http.get(EXPENSES_URL, async () => {
          const page = pageOf(saved);
          await held;
          return HttpResponse.json(page);
        }),
      );
      return release;
    };

    beforeEach(async () => {
      // Both of the same merchant and without a category; the answer fills in the deleted one too.
      const other = { ...kiosko, id: 3, merchant: "KIOSKO", amount: 1000 };
      saved = [uno, kiosko, other];
      serveDashboard(200, month(null));
      answer = async () => {
        await new Promise<void>((resolve) => {
          finish = resolve;
        });
        saved = saved.map((expense) => ({
          ...expense,
          category: expense.category ?? transporte,
        }));
        serveDashboard(200, month("Transporte"));
        return HttpResponse.json({ categorized: 1 });
      };
      await open();
      await change("Kiosko", "Transporte");
      await press("Usar siempre");
      await remove("KIOSKO");
    });

    it("does not leave it in the category it no longer has", async () => {
      await resumen();
      finish();
      await wait(500);
      expect(rows()).toContain("$4.490");
      expect(rows()).not.toContain("$5.490");
    });

    it("nor when the list answers after the summary on screen", async () => {
      await resumen();
      const release = holdList();
      finish();
      await wait(500);
      expect(rows()).toContain("Transporte");
      release();
      await wait(500);
      expect(undo()).toBeInTheDocument();
      expect(rows()).toContain("$4.490");
      expect(rows()).not.toContain("$5.490");
    });

    it("nor when Resumen opens between the two answers", async () => {
      const release = holdList();
      finish();
      await wait(500);
      await resumen();
      expect(rows()).toContain("Transporte");
      release();
      await wait(500);
      expect(undo()).toBeInTheDocument();
      expect(rows()).toContain("$4.490");
      expect(rows()).not.toContain("$5.490");
    });

    it("nor once deleted, with the list still to answer", async () => {
      await resumen();
      const release = holdList();
      finish();
      await wait(500);
      server.use(
        http.delete(`${EXPENSES_URL}:id/`, () => {
          serveDashboard(200, {
            month_total: 13480,
            expense_count: 2,
            category_totals: [
              total("Supermercado", 8990),
              total("Transporte", 4490),
            ],
          });
          return new HttpResponse(null, { status: 204 });
        }),
      );
      await wait(7_000);
      expect(undo()).toBeNull();
      expect(rows()).toContain("$4.490");
      expect(rows()).not.toContain("$5.490");
      release();
      await wait(500);
      expect(rows()).toContain("$4.490");
    });
  });

  it("gives way to a deletion", async () => {
    await open();
    await change("Kiosko", "Transporte");
    await remove("Supermercado Uno");
    expect(always()).toBeNull();
    expect(undo()).toBeInTheDocument();
    await wait(7_000);
    expect(always()).toBeNull();
  });
});
