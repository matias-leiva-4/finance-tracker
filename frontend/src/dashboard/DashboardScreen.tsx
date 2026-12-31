import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "../api/client";
import { stopNavigation } from "../api/navigation";
import { useDashboardSummary } from "../api/useDashboardSummary";
import { DashboardSkeleton } from "../frame/DashboardSkeleton";
import { InkBackdrop } from "../glass/InkBackdrop";
import { useInkScene } from "../glass/useInkScene";
import { CategorySheet } from "./CategorySheet";
import { LoadError } from "./LoadError";
import { MonthHero } from "./MonthHero";
import { monthName } from "./monthName";
import { ringOf } from "./ring";
import { useEntrance } from "./useEntrance";

/** A page still here this long after it was sent to the login has lost its way out. */
const LEAVING_MS = 15_000;

/** True once the browser has not left for `LEAVING_MS`: nothing tells a page that its navigation failed. */
function useStillHere(isLeaving: boolean): boolean {
  const [isStillHere, setStillHere] = useState(false);
  useEffect(() => {
    if (!isLeaving) {
      return;
    }
    const timer = setTimeout(() => setStillHere(true), LEAVING_MS);
    return () => {
      clearTimeout(timer);
      setStillHere(false);
    };
  }, [isLeaving]);
  return isLeaving && isStillHere;
}

/** "Cuánto gasté este mes": the month total in the ring of its categories, the breakdown on a sheet of the same glass. */
export function DashboardScreen() {
  const {
    data,
    dataUpdatedAt,
    error,
    errorUpdatedAt,
    fetchStatus,
    isError,
    refetch,
  } = useDashboardSummary();
  const pageRef = useRef<HTMLDivElement>(null);
  const hasData = data !== undefined;
  // The API does not say which month its total is for, so the label names the month the data was fetched in:
  // a December total stays "diciembre" after midnight on 1 January, even when the next refetch fails.
  const month = monthName(hasData ? new Date(dataUpdatedAt) : new Date());

  // A 403 has already sent the browser to the login page: stay in the loading state until it leaves.
  const isSentToLogin = error instanceof ApiError && error.status === 403;
  const isLeavingForLogin = !useStillHere(isSentToLogin) && isSentToLogin;
  // A retry puts a query with no data back to "pending", and offline it is "paused". Once a load has failed,
  // or while it waits for the network, keep the error and its button on screen instead of a bare skeleton.
  const showError =
    !hasData &&
    !isLeavingForLogin &&
    (isError || errorUpdatedAt > 0 || fetchStatus === "paused");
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

  function retry() {
    if (isSentToLogin) {
      stopNavigation();
    }
    void refetch();
  }

  const ring = data && ringOf(data.category_totals);
  const scene = useInkScene(pageRef, view);
  useEntrance(pageRef, hasData, removeSkeleton);

  return (
    <div ref={pageRef} className="frame-page">
      <InkBackdrop scene={scene} />
      <main className="frame-screen" aria-busy={view === "loading"}>
        {view === "loading" && (
          <h1 className="visually-hidden">Cargando tus gastos…</h1>
        )}
        {view === "error" && (
          <>
            <MonthHero month={month} spent={null} />
            <LoadError onRetry={retry} retrying={fetchStatus === "fetching"} />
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
      </main>
      {(view === "loading" || isSkeletonLeaving) && (
        <DashboardSkeleton month={month} />
      )}
    </div>
  );
}
