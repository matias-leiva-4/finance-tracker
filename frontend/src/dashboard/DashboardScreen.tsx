import { useCallback, useRef, useState } from "react";
import { useDashboardSummary } from "../api/useDashboardSummary";
import { latestOf, type Expense } from "../api/useExpenseList";
import { useQueryClient } from "@tanstack/react-query";
import { summaryWithout } from "../expenses/without";
import { DashboardSkeleton } from "../frame/DashboardSkeleton";
import { navigationIcons } from "../frame/navigationIcons";
import { LineIcon } from "../icons/LineIcon";
import { routes } from "../navigation/routes";
import { CategorySheet } from "./CategorySheet";
import { LoadError } from "./LoadError";
import { MonthHero } from "./MonthHero";
import { chileDay, monthName } from "../format/chileTime";
import { ringOf } from "./ring";
import { useEntrance } from "./useEntrance";

/** "Cuánto gasté este mes": the month total in the ring of its categories, the breakdown on a sheet of the same glass. */
export function DashboardScreen({
  without = [],
  onSignOut,
}: {
  /** Expenses the API still counts, and the person has already deleted. */
  without?: readonly Expense[];
  onSignOut?: () => void;
}) {
  const {
    data: loaded,
    dataUpdatedAt,
    errorUpdatedAt,
    fetchStatus,
    isError,
    refetch,
  } = useDashboardSummary();
  const viewRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const data =
    loaded &&
    summaryWithout(
      loaded,
      without.map((expense) => latestOf(queryClient, expense)),
      chileDay(new Date(dataUpdatedAt)).slice(0, 7),
    );
  const hasData = data !== undefined;
  // The API does not say which month its total is for, so the label names the month the data was fetched in:
  // a December total stays "diciembre" after midnight on 1 January, even when the next refetch fails.
  const month = monthName(hasData ? new Date(dataUpdatedAt) : new Date());

  // A retry puts a query with no data back to "pending", and offline it is "paused". Once a load has failed,
  // or while it waits for the network, keep the error and its button on screen instead of a bare skeleton.
  const showError =
    !hasData && (isError || errorUpdatedAt > 0 || fetchStatus === "paused");
  const view = hasData ? "data" : showError ? "error" : "loading";

  // The skeleton stays over the data until the entrance has faded it. Data that never had to load, or that
  // comes after an error, has no skeleton to fade.
  const [previousView, setPreviousView] = useState(view);
  const [isSkeletonLeaving, setSkeletonLeaving] = useState(false);
  if (view !== previousView) {
    setPreviousView(view);
    setSkeletonLeaving(previousView === "loading" && view === "data");
  }
  const removeSkeleton = useCallback(() => setSkeletonLeaving(false), []);

  const ring = data && ringOf(data.category_totals);
  useEntrance(viewRef, hasData, removeSkeleton);

  return (
    <div ref={viewRef} className="frame-view">
      <main
        className="frame-screen"
        tabIndex={-1}
        aria-label={routes.summary.name}
        aria-busy={view === "loading"}
      >
        {view === "loading" && (
          <h1 className="visually-hidden">Cargando tus gastos…</h1>
        )}
        {view === "error" && (
          <>
            <MonthHero month={month} spent={null} />
            <LoadError
              onRetry={() => void refetch()}
              retrying={fetchStatus === "fetching"}
            />
          </>
        )}
        {data && ring && (
          <>
            <MonthHero
              month={month}
              spent={{
                total: data.month_total,
                count: data.expense_count,
                segments: ring.segments,
              }}
            />
            <CategorySheet
              month={month}
              monthTotal={data.month_total}
              categoryTotals={data.category_totals}
              tones={ring.tones}
            />
          </>
        )}
        {view !== "loading" && onSignOut && (
          <button
            type="button"
            className="frame-sign-out"
            data-enter="row"
            onClick={onSignOut}
          >
            <LineIcon path={navigationIcons.signOut} />
            Cerrar sesión
          </button>
        )}
      </main>
      {(view === "loading" || isSkeletonLeaving) && (
        <DashboardSkeleton month={month} />
      )}
    </div>
  );
}
