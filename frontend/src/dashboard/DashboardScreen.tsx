import { useRef } from "react";
import { ApiError } from "../api/client";
import { useDashboardSummary } from "../api/useDashboardSummary";
import { InkBackdrop } from "../glass/InkBackdrop";
import { useInkScene } from "../glass/useInkScene";
import { CategorySheet } from "./CategorySheet";
import styles from "./DashboardScreen.module.css";
import { LoadError } from "./LoadError";
import { MonthHero } from "./MonthHero";
import { monthName } from "./monthName";
import { useEntrance } from "./useEntrance";

/** "Cuánto gasté este mes": the month total as the hero, the breakdown on one clear sheet over waves of ink. */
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
  const screenRef = useRef<HTMLElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const hasData = data !== undefined;
  // The API does not say which month its total is for, so the label names the month the data was fetched in:
  // a December total stays "diciembre" after midnight on 1 January, even when the next refetch fails.
  const month = monthName(hasData ? new Date(dataUpdatedAt) : new Date());

  // A 403 has already sent the browser to the login page: stay in the loading state until it leaves.
  const isLeavingForLogin = error instanceof ApiError && error.status === 403;
  // A retry puts a query with no data back to "pending", and offline it is "paused". Once a load has failed,
  // or while it waits for the network, keep the error and its button on screen instead of a bare skeleton.
  const showError =
    !hasData &&
    !isLeavingForLogin &&
    (isError || errorUpdatedAt > 0 || fetchStatus === "paused");
  const isLoading = !hasData && !showError;

  const scene = useInkScene(
    { page: pageRef, hero: heroRef, sheet: sheetRef },
    !showError,
  );
  useEntrance(screenRef, hasData);

  return (
    <div ref={pageRef} className={styles.page}>
      <InkBackdrop scene={scene} />
      <main ref={screenRef} className={styles.screen} aria-busy={isLoading}>
        {showError ? (
          <>
            <MonthHero ref={heroRef} month={month} total={null} />
            <LoadError
              onRetry={() => void refetch()}
              retrying={fetchStatus === "fetching"}
            />
          </>
        ) : (
          <>
            <MonthHero ref={heroRef} month={month} total={data?.month_total} />
            <CategorySheet
              ref={sheetRef}
              month={month}
              scene={scene}
              summary={
                data && {
                  monthTotal: data.month_total,
                  categoryTotals: data.category_totals,
                }
              }
            />
          </>
        )}
      </main>
    </div>
  );
}
