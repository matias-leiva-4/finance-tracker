import { useEffect, useState } from "react";
import { useExpenseList, type Expense } from "../api/useExpenseList";
import { LoadError } from "../dashboard/LoadError";
import { chileDay } from "../format/chileTime";
import { formatCount } from "../format/formatCount";
import { loadErrorText } from "../frame/loadErrorText";
import { expenseRowsSkeletonHtml } from "../frame/skeleton";
import { routes } from "../navigation/routes";
import { ExpenseDays, focusDay } from "./ExpenseDays";
import styles from "./ExpensesScreen.module.css";
import { daysWithout } from "./without";
import { SearchField } from "./SearchField";
import { useSettled } from "./useSettled";

const { name } = routes.expenses;

/** Every expense, by day, and the search. */
export function ExpensesScreen({
  without = [],
  onOpen,
}: {
  /** Expenses the person has deleted. */
  without?: readonly Expense[];
  onOpen: (expense: Expense) => void;
}) {
  const [typed, setTyped] = useState("");
  const search = useSettled(typed.trim());
  const list = useExpenseList(search);
  const [skeleton] = useState(() => ({ __html: expenseRowsSkeletonHtml() }));

  // Nothing of this search yet: at most, the results of the last one.
  const isWaiting = list.isPending || list.isPlaceholderData;
  // A retry waits too, and so does a load without a connection: keep the error and its button meanwhile.
  const showError =
    list.isLoadingError ||
    (isWaiting && (list.errorUpdatedAt > 0 || list.fetchStatus === "paused"));

  const days = daysWithout(
    list.data?.pages.flatMap((page) => page.days) ?? [],
    without,
  );
  // All that was loaded has been deleted, and there is more: nothing to say until it is here.
  const isEmptied = !isWaiting && days.length === 0 && list.hasNextPage;
  const { fetchNextPage, isFetching, isFetchNextPageError } = list;
  useEffect(() => {
    if (isEmptied && !isFetching && !isFetchNextPageError) {
      void fetchNextPage();
    }
  }, [isEmptied, isFetching, isFetchNextPageError, fetchNextPage]);

  // The first of the older days, once they are on the screen.
  const [firstOlder, setFirstOlder] = useState<string>();
  useEffect(() => {
    const focused = document.activeElement;
    // Someone who is already somewhere else stays there.
    if (firstOlder && !focused?.matches("input")) {
      focusDay(firstOlder);
    }
  }, [firstOlder]);

  async function loadOlder() {
    const { data, isFetchNextPageError } = await list.fetchNextPage();
    if (!isFetchNextPageError) {
      setFirstOlder(data?.pages.at(-1)?.days[0]?.date);
    }
  }

  function status(): string {
    if (showError) {
      return "";
    }
    if (list.isPending) {
      return "Cargando tus gastos…";
    }
    if (!search || isWaiting || days.length === 0) {
      return "";
    }
    const count = days.reduce((sum, day) => sum + day.expenses.length, 0);
    const more = list.hasNextPage ? " Hay más en días anteriores." : "";
    return `${formatCount(count)} de «${search}».${more}`;
  }

  return (
    <main
      className="frame-screen"
      tabIndex={-1}
      aria-label={name}
      aria-busy={
        (isWaiting && !showError) || (isEmptied && !list.isFetchNextPageError)
      }
    >
      <h1 className="frame-page-title" data-frame="hero">
        {name}
      </h1>
      <SearchField value={typed} onChange={setTyped} />
      <p role="status" className="visually-hidden">
        {status()}
      </p>
      {showError ? (
        <LoadError
          heading="h2"
          onRetry={() => void list.refetch()}
          retrying={list.fetchStatus === "fetching"}
        />
      ) : isEmptied && list.isFetchNextPageError ? null : (
        <div className="frame-sheet frame-glass" data-frame="sheet">
          {list.isPending || isEmptied ? (
            <div dangerouslySetInnerHTML={skeleton} />
          ) : days.length > 0 ? (
            <ExpenseDays
              days={days}
              today={chileDay(new Date())}
              onOpen={onOpen}
            />
          ) : (
            <p className={styles.empty} role={search ? "status" : undefined}>
              {search
                ? `No encontramos gastos de «${search}».`
                : "Aún no tienes gastos."}
            </p>
          )}
        </div>
      )}
      {!showError &&
        list.hasNextPage &&
        (!isEmptied || list.isFetchNextPageError) && (
          <div className={styles.older}>
            {list.isFetchNextPageError && (
              <p role="alert" className="load-error-body">
                No pudimos cargar los días anteriores.
              </p>
            )}
            {/* One button for every state, so it keeps the focus. */}
            <button
              type="button"
              className="frame-button"
              aria-disabled={list.isFetchingNextPage}
              onClick={() => {
                if (!list.isFetchingNextPage) {
                  void loadOlder();
                }
              }}
            >
              {list.isFetchingNextPage
                ? "Cargando…"
                : list.isFetchNextPageError
                  ? loadErrorText.retry
                  : "Ver días anteriores"}
            </button>
          </div>
        )}
    </main>
  );
}
