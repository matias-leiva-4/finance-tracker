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

const metro: Expense = {
  ...expenseOn("2026-12-30", "Metro", 6490, categories.transporte),
  id: 7,
  occurred_at: "2026-12-30T23:40:15-03:00",
};

type Sent = {
  method: string;
  path: string;
  token: string | null;
  body: unknown;
};

/** Serves what the form sends. */
function serveSaving(answer: () => Response | Promise<Response>) {
  const sent: Sent[] = [];
  const save = async ({ request }: { request: Request }) => {
    sent.push({
      method: request.method,
      path: new URL(request.url).pathname,
      token: request.headers.get("X-CSRFToken"),
      body: await request.json(),
    });
    return answer();
  };
  server.use(
    http.post(EXPENSES_URL, save),
    http.patch(`${EXPENSES_URL}:id/`, save),
  );
  return sent;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-31T18:05:30Z"));
  vi.mocked(navigateTo).mockClear();
  startAgain();
  mockMatchMedia(prefersReducedMotion);
  document.cookie = "csrftoken=token-1";
  window.history.replaceState(null, "", "/gastos");
  serveExpenses(() => pageOf([metro]));
  serveCategories(Object.values(categories));
});
afterEach(() => {
  vi.useRealTimers();
});

const dialog = () => screen.queryByRole("dialog");
const field = (name: string) => screen.getByLabelText(name);
const press = (name: string) =>
  userEvent.click(within(dialog()!).getByRole("button", { name }));

async function openNew() {
  renderWithClient(<App />);
  await screen.findByText("Metro");
  await userEvent.click(screen.getByRole("button", { name: "Agregar gasto" }));
  await screen.findByRole("option", { name: "Transporte" });
}
async function openMetro() {
  renderWithClient(<App />);
  await userEvent.click(await screen.findByRole("button", { name: /^Metro/ }));
  await screen.findByRole("option", { name: "Supermercado" });
}

describe("a new expense", () => {
  it("opens by itself, once, when it was asked for before React arrived", async () => {
    window.finanzasAdd = true;
    renderWithClient(<App />);
    expect(
      await screen.findByRole("dialog", { name: "Agregar gasto" }),
    ).toBeInTheDocument();
    expect(window.finanzasAdd).toBeUndefined();
  });

  it("starts now in Chile, with the category left to the rules", async () => {
    await openNew();

    expect(dialog()).toHaveAccessibleName("Agregar gasto");
    expect(field("Monto")).toHaveValue("");
    expect(field("Monto")).toHaveFocus();
    expect(field("Monto")).toHaveAttribute("inputmode", "numeric");
    expect(field("Comercio")).toHaveValue("");
    expect(field("Fecha")).toHaveValue("2026-12-31");
    expect(field("Hora")).toHaveValue("15:05");
    expect(field("Categoría")).toHaveDisplayValue("Automática");
    expect(
      within(field("Categoría"))
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual(["Automática", "Supermercado", "Transporte"]);
  });

  it.each([
    ["12.990,50", "12.990"],
    ["12990,5", "12.990"],
    ["12990.50", "12.990"],
    ["12.990", "12.990"],
    ["12,990", "12.990"],
    ["1.250.000", "1.250.000"],
    ["1,250,000", "1.250.000"],
  ])("reads %s the same typed as pasted", async (text, amount) => {
    const sent = serveSaving(() => HttpResponse.json(metro, { status: 201 }));
    await openNew();
    await userEvent.click(field("Monto"));
    await userEvent.paste(text);
    expect(field("Monto")).toHaveValue(amount);
    await userEvent.clear(field("Monto"));
    await userEvent.type(field("Monto"), text);
    // Also with Enter, before the field is left.
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0].body).toMatchObject({
      amount: Number(amount.replaceAll(".", "")),
    });
  });

  it("drops the typed cents when the field is left", async () => {
    await openNew();
    await userEvent.type(field("Monto"), "12.990,50");
    await userEvent.tab();
    expect(field("Monto")).toHaveValue("12.990");
  });

  it("is saved with what was typed, and the list has it", async () => {
    const sent = serveSaving(() => HttpResponse.json(metro, { status: 201 }));
    await openNew();
    await userEvent.type(field("Monto"), "12990");
    expect(field("Monto")).toHaveValue("12.990");
    await userEvent.type(field("Comercio"), "Farmacia Sur");
    serveExpenses(() =>
      pageOf([expenseOn("2026-12-31", "Farmacia Sur", 12990), metro]),
    );

    await press("Guardar");

    await waitFor(() => expect(dialog()).toBeNull());
    expect(screen.getByText("Farmacia Sur")).toBeInTheDocument();
    expect(sent).toEqual([
      {
        method: "POST",
        path: "/api/expenses/",
        token: "token-1",
        // Without a category_id, the API applies the rules.
        body: {
          amount: 12990,
          merchant: "Farmacia Sur",
          occurred_at: "2026-12-31T15:05",
        },
      },
    ]);
    expect(screen.getByRole("button", { name: "Agregar gasto" })).toHaveFocus();
  });

  it("sends the category that was chosen", async () => {
    const sent = serveSaving(() => HttpResponse.json(metro, { status: 201 }));
    await openNew();
    await userEvent.selectOptions(field("Categoría"), "Transporte");
    await press("Guardar");
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0].body).toMatchObject({ category_id: 2, amount: null });
  });

  it("takes a pasted amount", async () => {
    await openNew();
    await userEvent.click(field("Monto"));
    await userEvent.paste("$12.990");
    expect(field("Monto")).toHaveValue("12.990");
  });

  it("is saved once for two presses, and says that it is saving", async () => {
    let answer: (() => void) | undefined;
    const sent = serveSaving(
      () =>
        new Promise((resolve) => {
          answer = () => resolve(HttpResponse.json(metro, { status: 201 }));
        }),
    );
    await openNew();
    await userEvent.type(field("Comercio"), "Metro");

    await userEvent.dblClick(screen.getByRole("button", { name: "Guardar" }));
    await userEvent.type(field("Comercio"), "{Enter}");

    await waitFor(() => expect(answer).toBeDefined());
    expect(screen.getByRole("button", { name: "Guardando…" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    answer!();
    await waitFor(() => expect(dialog()).toBeNull());
    expect(sent).toHaveLength(1);
  });
});

describe("the edit of an expense", () => {
  it("has its data, and its source in words", async () => {
    await openMetro();

    expect(dialog()).toHaveAccessibleName("Editar gasto");
    expect(field("Monto")).toHaveValue("6.490");
    expect(field("Comercio")).toHaveValue("Metro");
    expect(field("Fecha")).toHaveValue("2026-12-30");
    expect(field("Hora")).toHaveValue("23:40");
    expect(field("Categoría")).toHaveDisplayValue("Transporte");
    expect(dialog()).toHaveTextContent("Registrado con el atajo del iPhone");
  });

  it("sends only what changed, and none as null", async () => {
    const sent = serveSaving(() => HttpResponse.json(metro));
    await openMetro();
    await userEvent.selectOptions(field("Categoría"), "Sin categoría");
    await press("Guardar");

    await waitFor(() => expect(dialog()).toBeNull());
    expect(sent).toMatchObject([
      {
        method: "PATCH",
        path: "/api/expenses/7/",
        body: { category_id: null },
      },
    ]);
    expect(Object.keys(sent[0].body as object)).toEqual(["category_id"]);
    expect(screen.getByRole("button", { name: /^Metro/ })).toHaveFocus();
  });

  it("sends the day and the hour together when one of them changes", async () => {
    const sent = serveSaving(() => HttpResponse.json(metro));
    await openMetro();
    fireEvent.change(field("Hora"), { target: { value: "09:15" } });
    await press("Guardar");
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0].body).toEqual({ occurred_at: "2026-12-30T09:15" });
  });

  it("lets the API say that the day is missing, beside it", async () => {
    const sent = serveSaving(() =>
      HttpResponse.json(
        { occurred_at: ["Ingresa la fecha."] },
        { status: 400 },
      ),
    );
    await openMetro();
    fireEvent.change(field("Fecha"), { target: { value: "" } });
    fireEvent.change(field("Hora"), { target: { value: "" } });
    await press("Guardar");
    await waitFor(() => expect(field("Fecha")).toHaveFocus());
    expect(sent[0].body).toEqual({ occurred_at: null });
    expect(field("Fecha")).toHaveAccessibleDescription("Ingresa la fecha.");
    expect(field("Hora")).toHaveAccessibleDescription("Ingresa la fecha.");
    expect(screen.getAllByRole("alert")).toHaveLength(1);
  });

  it("sends nothing when nothing changed", async () => {
    const sent = serveSaving(() => HttpResponse.json(metro));
    await openMetro();
    await userEvent.type(field("Comercio"), "x{Backspace}");
    await press("Guardar");
    await waitFor(() => expect(dialog()).toBeNull());
    expect(sent).toEqual([]);
  });

  it("shows the new values in Resumen too", async () => {
    serveSaving(() => HttpResponse.json(metro));
    serveDashboard(200, dashboardSummaryFixture);
    renderWithClient(<App />);
    await screen.findByText("Metro");
    await userEvent.click(screen.getByRole("link", { name: "Resumen" }));
    await screen.findByText("$13.480");
    await userEvent.click(screen.getByRole("link", { name: "Gastos" }));
    await userEvent.click(
      await screen.findByRole("button", { name: /^Metro/ }),
    );
    serveDashboard(200, { ...dashboardSummaryFixture, month_total: 20000 });
    await userEvent.type(field("Monto"), "0");
    await press("Guardar");
    await waitFor(() => expect(dialog()).toBeNull());

    await userEvent.click(screen.getByRole("link", { name: "Resumen" }));
    expect(await screen.findByText("$20.000")).toBeInTheDocument();
  });

  it("says so when the expense was deleted somewhere else", async () => {
    serveSaving(() => HttpResponse.json({}, { status: 404 }));
    await openMetro();
    await userEvent.type(field("Comercio"), " Sur");
    serveExpenses(() => pageOf([]));
    await press("Guardar");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Este gasto ya no existe. Se borró en otro lugar.",
    );
    expect(screen.queryByRole("button", { name: "Guardar" })).toBeNull();
    await press("Volver a la lista");
    expect(dialog()).toBeNull();
    expect(await screen.findByText("Aún no tienes gastos.")).toBeVisible();
    // Its row is gone, so the page has the focus.
    expect(screen.getByRole("main")).toHaveFocus();
  });
});

describe("what cannot be saved", () => {
  it("shows the API's errors beside their fields, announced, and goes to the first", async () => {
    serveSaving(() =>
      HttpResponse.json(
        {
          merchant: ["Ingresa el comercio."],
          amount: ["El monto debe ser mayor que cero."],
        },
        { status: 400 },
      ),
    );
    await openNew();
    await userEvent.type(field("Monto"), "0");
    await press("Guardar");

    await waitFor(() => expect(field("Monto")).toHaveFocus());
    expect(field("Monto")).toBeInvalid();
    expect(field("Monto")).toHaveAccessibleDescription(
      "El monto debe ser mayor que cero.",
    );
    expect(field("Comercio")).toHaveAccessibleDescription(
      "Ingresa el comercio.",
    );
    expect(field("Categoría")).toBeValid();
    expect(screen.getAllByRole("alert")).toHaveLength(2);

    await userEvent.type(field("Comercio"), "M");
    expect(field("Comercio")).toBeValid();
    expect(field("Monto")).toBeInvalid();
  });

  it.each([
    ["the network fails", () => HttpResponse.error()],
    ["the server fails", () => new HttpResponse(null, { status: 500 })],
  ])("keeps what was typed when %s, and tries again", async (_, answer) => {
    const failed = serveSaving(answer);
    await openNew();
    await userEvent.type(field("Monto"), "500");
    await userEvent.type(field("Comercio"), "Kiosko");
    await press("Guardar");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No pudimos guardar el gasto. Revisa tu conexión e intenta de nuevo.",
    );
    expect(failed).toHaveLength(1);
    expect(field("Comercio")).toHaveValue("Kiosko");

    const sent = serveSaving(() => HttpResponse.json(metro, { status: 201 }));
    await press("Reintentar");
    await waitFor(() => expect(dialog()).toBeNull());
    expect(sent[0].body).toMatchObject({ amount: 500, merchant: "Kiosko" });
  });

  it("goes to the login when the session is over", async () => {
    serveSaving(() => HttpResponse.json({}, { status: 403 }));
    await openNew();
    await userEvent.type(field("Comercio"), "Kiosko");
    await press("Guardar");
    await waitFor(() =>
      expect(navigateTo).toHaveBeenCalledWith("/accounts/login/?next=/gastos"),
    );
    expect(dialog()).toBeNull();
    // Nor does it come back with the next session.
    act(() => startAgain());
    expect(await screen.findByText("Metro")).toBeInTheDocument();
    expect(dialog()).toBeNull();
  });

  it("can still leave the category alone when the categories do not load", async () => {
    serveCategories(500);
    renderWithClient(<App />);
    await userEvent.click(
      await screen.findByRole("button", { name: /^Metro/ }),
    );
    expect(field("Categoría")).toHaveDisplayValue("Transporte");
    expect(
      await screen.findByText("No pudimos cargar las categorías."),
    ).toBeInTheDocument();
    serveCategories(Object.values(categories));
    await press("Cargar categorías");
    expect(
      await screen.findByRole("option", { name: "Supermercado" }),
    ).toBeInTheDocument();
  });
});

describe("closing", () => {
  it.each([
    ["Escape", () => userEvent.keyboard("{Escape}")],
    ["Cancelar", () => press("Cancelar")],
  ])("with %s is immediate when nothing was typed", async (_, close) => {
    await openNew();
    await close();
    expect(dialog()).toBeNull();
    expect(screen.getByRole("button", { name: "Agregar gasto" })).toHaveFocus();
  });

  it("asks first when something would be lost", async () => {
    await openNew();
    await userEvent.type(field("Comercio"), "Kiosko");
    await userEvent.keyboard("{Escape}");

    expect(screen.getByRole("alert")).toHaveTextContent(
      "¿Descartar lo que escribiste?",
    );
    const stay = screen.getByRole("button", { name: "Seguir editando" });
    expect(stay).toHaveFocus();
    await userEvent.click(stay);
    expect(field("Comercio")).toHaveValue("Kiosko");
    expect(screen.queryByRole("alert")).toBeNull();

    await press("Cancelar");
    await press("Descartar");
    expect(dialog()).toBeNull();
  });
});
