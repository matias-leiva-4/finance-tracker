import { onlineManager, useQueryClient } from "@tanstack/react-query";
import { useCallback, useRef, useState } from "react";
import { apiClient } from "../api/client";
import { ApiError } from "../api/errors";
import { holdSummary } from "../api/deletions";
import { refreshExpenses, send } from "../api/send";
import {
  dashboardSummaryKey,
  dashboardSummaryOptions,
  type DashboardSummary,
} from "../api/useDashboardSummary";
import { expenseListKey, latestOf, type Expense } from "../api/useExpenseList";
import { summaryWithout } from "../expenses/without";
import { chileDay } from "../format/chileTime";

export type Notice = { key: number } & (
  | { kind: "message"; text: string; isError: boolean }
  | { kind: "deletion"; expense: Expense }
  | {
      kind: "question";
      expense: Expense;
      category: string;
      state: "asked" | "sending" | "failed";
    }
);

/** The same without its key, for each kind. */
type NewNotice = Notice extends infer N
  ? N extends Notice
    ? Omit<N, "key">
    : never
  : never;

/** The longest the screens wait to know what a deletion without an answer did. */
const TRUTH_MS = 4_000;

const isGone = (error: unknown) =>
  error instanceof ApiError && error.status === 404;

/** The server said no. Without its answer, or with a gateway's, nobody knows what it did. */
const isRefusal = (error: unknown) =>
  error instanceof ApiError && error.status !== 502 && error.status !== 504;

function filledIn(category: string, merchant: string, count: number): string {
  if (count === 0) {
    return `Listo. Usaremos ${category} para ${merchant}.`;
  }
  return count === 1
    ? `Listo. También quedó en ${category} 1 gasto que no tenía categoría.`
    : `Listo. También quedaron en ${category} ${count} gastos que no tenían categoría.`;
}

/**
 * The one notice on the screen, and the deletions behind it. A deletion waits for its notice to end; until then
 * the API knows nothing of it, so the screens leave the expense out themselves.
 */
export function useNotices() {
  const client = useQueryClient();
  const [notice, setNotice] = useState<Notice | null>(null);
  /** Not in the list. It stays here once it is deleted: ids are not used twice. */
  const [removed, setRemoved] = useState<Expense[]>([]);
  /** The ones the summary still counts. */
  const [counted, setCounted] = useState<Expense[]>([]);
  const lastKey = useRef(0);
  /** The notice on the screen. */
  const shown = useRef<Notice | null>(null);
  /** The deletion that can still be undone. */
  const waiting = useRef<Expense | null>(null);
  /** What came while a deletion was waiting: it must not take its "Deshacer" away. */
  const later = useRef<NewNotice[]>([]);
  const sending = useRef(new Set<Promise<void>>());
  /** Another one for each session: an answer from the last says nothing in this. */
  const session = useRef({});
  /** The questions already accepted, by expense, while the API has them. */
  const accepting = useRef(new Map<number, Promise<void>>());

  const put = useCallback((next: NewNotice | undefined) => {
    lastKey.current += 1;
    shown.current = next ? { ...next, key: lastKey.current } : null;
    setNotice(shown.current);
  }, []);

  const show = useCallback(
    (next: NewNotice) => {
      if (waiting.current) {
        later.current.push(next);
      } else {
        put(next);
      }
    },
    [put],
  );

  const sendDeletion = useCallback(
    async (expense: Expense) => {
      const { id, merchant } = expense;
      const ours = session.current;
      const others = (list: Expense[]) => list.filter((e) => e.id !== id);
      const summaryKey = { queryKey: dashboardSummaryKey };
      // The API would not find the expense to answer about.
      await accepting.current.get(id);

      const release = holdSummary();
      try {
        if (client.isFetching(summaryKey) > 0) {
          // Its answer may be from before or after the deletion. Another one waits for this to end.
          void client
            .cancelQueries(summaryKey)
            .then(() => client.invalidateQueries(summaryKey));
        }
        let failure: unknown;
        try {
          await send((signal) =>
            apiClient.DELETE("/api/expenses/{id}/", {
              params: { path: { id } },
              signal,
            }),
          );
        } catch (error) {
          failure = isGone(error) ? undefined : error;
        }
        if (ours !== session.current) {
          return;
        }

        if (failure === undefined) {
          await client.cancelQueries(summaryKey);
          if (ours !== session.current) {
            return;
          }
          const updatedAt =
            client.getQueryState(dashboardSummaryKey)?.dataUpdatedAt ?? 0;
          client.setQueryData<DashboardSummary>(
            dashboardSummaryKey,
            (summary) =>
              summary &&
              summaryWithout(
                summary,
                [latestOf(client, expense)],
                chileDay(new Date(updatedAt)).slice(0, 7),
              ),
            { updatedAt },
          );
          setCounted(others);
          release();
          void client.invalidateQueries(summaryKey);
          return;
        }

        if (isRefusal(failure)) {
          setCounted(others);
          setRemoved(others);
          show({
            kind: "message",
            text: `No pudimos borrar el gasto de ${merchant}. Sigue en tu lista.`,
            isError: true,
          });
          release();
          void refreshExpenses(client);
          return;
        }

        // It may be deleted or not. The screens stay as they are until they can show which.
        release();
        await Promise.race([
          Promise.all([
            client.invalidateQueries({ queryKey: expenseListKey }),
            // Not an invalidation: the new summary and the end of the subtraction must be drawn together.
            client
              .fetchQuery({ ...dashboardSummaryOptions, staleTime: 0 })
              .catch(() => undefined)
              .then(() => {
                if (ours === session.current) {
                  setCounted(others);
                }
              }),
          ]),
          // Without a connection there is nothing to wait for.
          new Promise((resolve) =>
            setTimeout(resolve, onlineManager.isOnline() ? TRUTH_MS : 0),
          ),
        ]);
        if (ours === session.current) {
          setCounted(others);
          setRemoved(others);
          show({
            kind: "message",
            text: `No supimos si se borró el gasto de ${merchant}. Revisa si sigue en tu lista.`,
            isError: true,
          });
        }
      } finally {
        release();
      }
    },
    [client, show],
  );

  /** Ends the wait of a deletion: it is sent now. */
  const flush = useCallback(() => {
    const expense = waiting.current;
    if (expense) {
      waiting.current = null;
      const request = sendDeletion(expense).finally(() =>
        sending.current.delete(request),
      );
      sending.current.add(request);
    }
  }, [sendDeletion]);

  const next = useCallback(() => put(later.current.shift()), [put]);

  /** The notice had its time. */
  const end = useCallback(() => {
    flush();
    next();
  }, [flush, next]);

  /** Sends what waits, and is done when nothing is on its way. */
  const settle = useCallback(async () => {
    end();
    await Promise.all(sending.current);
  }, [end]);

  const remove = useCallback(
    (expense: Expense) => {
      flush();
      // A question can be left unanswered, and this expense may be the one it was about.
      later.current = later.current.filter(({ kind }) => kind !== "question");
      waiting.current = expense;
      setRemoved((list) => [...list, expense]);
      setCounted((list) => [...list, expense]);
      put({ kind: "deletion", expense });
    },
    [flush, put],
  );

  const undo = useCallback(() => {
    const id = waiting.current?.id;
    waiting.current = null;
    const others = (list: Expense[]) => list.filter((e) => e.id !== id);
    setRemoved(others);
    setCounted(others);
    next();
  }, [next]);

  const ask = useCallback(
    (expense: Expense, category: string) =>
      show({ kind: "question", expense, category, state: "asked" }),
    [show],
  );

  /**
   * The expense is about to be saved again. A question that was already accepted is answered first: the API uses
   * the merchant and the category that the expense has by then.
   */
  const beforeSave = useCallback(
    async (id: number) => accepting.current.get(id),
    [],
  );

  /** What the question says of the expense is no longer so. */
  const withdraw = useCallback(
    (id: number) => {
      later.current = later.current.filter(
        (notice) => notice.kind !== "question" || notice.expense.id !== id,
      );
      if (
        shown.current?.kind === "question" &&
        shown.current.expense.id === id
      ) {
        next();
      }
    },
    [next],
  );

  const sendAnswer = useCallback(
    async (question: Notice & { kind: "question" }) => {
      const { expense, category, key } = question;
      const ours = session.current;
      const mark = (state: "sending" | "failed") =>
        setNotice((current) =>
          current?.key === key ? { ...question, state } : current,
        );
      mark("sending");
      try {
        const { categorized } = await send((signal) =>
          apiClient.POST("/api/expenses/{id}/remember-category/", {
            params: { path: { id: expense.id } },
            signal,
          }),
        );
        // Also the lists that are not on the screen: one that waits to be deleted may have a category now.
        await refreshExpenses(client, "all");
        if (ours === session.current) {
          show({
            kind: "message",
            text: filledIn(category, expense.merchant, categorized),
            isError: false,
          });
        }
      } catch (error) {
        if (ours !== session.current) {
          return;
        }
        if (isGone(error)) {
          show({
            kind: "message",
            text: "Este gasto ya no existe. Se borró en otro lugar.",
            isError: true,
          });
          void refreshExpenses(client);
        } else {
          mark("failed");
        }
      }
    },
    [client, show],
  );

  const accept = useCallback(
    (question: Notice & { kind: "question" }) => {
      const { id } = question.expense;
      const answer = sendAnswer(question).finally(() =>
        accepting.current.delete(id),
      );
      accepting.current.set(id, answer);
    },
    [sendAnswer],
  );

  /** Forgets everything, unsent: what was not sent did not happen. */
  const clear = useCallback(() => {
    session.current = {};
    waiting.current = null;
    later.current = [];
    setRemoved([]);
    setCounted([]);
    put(undefined);
  }, [put]);

  return {
    notice,
    removed,
    counted,
    show,
    ask,
    accept,
    beforeSave,
    withdraw,
    remove,
    undo,
    end,
    settle,
    clear,
  };
}
