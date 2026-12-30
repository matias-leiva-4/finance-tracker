import { useRef } from "react";
import { useDashboardSummary } from "../api/useDashboardSummary";
import { CategorySheet } from "./CategorySheet";
import styles from "./DashboardScreen.module.css";
import { LoadError } from "./LoadError";
import { MonthHero } from "./MonthHero";
import { monthName } from "./monthName";
import { useEntrance } from "./useEntrance";

/** "Cuánto gasté este mes": the month total as the hero, the breakdown on one glass sheet. */
export function DashboardScreen() {
  const { data, isError, isFetching, refetch } = useDashboardSummary();
  const screenRef = useRef<HTMLElement>(null);
  const month = monthName(new Date());
  // A failed refetch keeps the last good data on screen; the error state is only for no data at all.
  const hasData = data !== undefined;
  const isLoading = !hasData && !isError;

  useEntrance(screenRef, hasData);

  return (
    <main ref={screenRef} className={styles.screen} aria-busy={isLoading}>
      {hasData || isLoading ? (
        <>
          <MonthHero month={month} total={data?.month_total} />
          <CategorySheet
            month={month}
            summary={
              data && {
                monthTotal: data.month_total,
                categoryTotals: data.category_totals,
              }
            }
          />
        </>
      ) : (
        <>
          <MonthHero month={month} total={null} />
          <LoadError onRetry={() => void refetch()} retrying={isFetching} />
        </>
      )}
    </main>
  );
}
