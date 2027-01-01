import { useState } from "react";
import { LoadError } from "./dashboard/LoadError";
import { MonthHero } from "./dashboard/MonthHero";
import { monthName } from "./format/chileTime";
import { DashboardSkeleton } from "./frame/DashboardSkeleton";
import { expensesSkeletonHtml } from "./frame/skeleton";
import { routes, type Route } from "./navigation/routes";

type LeavingScreenProps = {
  route: Route;
  /** The browser never left. */
  isStuck: boolean;
  onRetry: () => void;
};

/** While the browser goes to the login: the page as when it loads, with nothing of the session that is over. */
export function LeavingScreen({ route, isStuck, onRetry }: LeavingScreenProps) {
  const [expensesHtml] = useState(() => ({ __html: expensesSkeletonHtml() }));
  const main = {
    className: "frame-screen",
    tabIndex: -1,
    "aria-label": routes[route].name,
    "aria-busy": !isStuck,
  };
  const isSummary = route === "summary";
  const month = monthName(new Date());

  if (isStuck) {
    return (
      <main {...main}>
        {isSummary ? (
          <MonthHero month={month} spent={null} />
        ) : (
          <h1 className="frame-page-title" data-frame="hero">
            {routes.expenses.name}
          </h1>
        )}
        <LoadError
          heading={isSummary ? "h1" : "h2"}
          onRetry={onRetry}
          retrying={false}
        />
      </main>
    );
  }
  return isSummary ? (
    <div className="frame-view">
      <main {...main}>
        <h1 className="visually-hidden">Cargando tus gastos…</h1>
      </main>
      <DashboardSkeleton month={month} />
    </div>
  ) : (
    <main {...main} inert dangerouslySetInnerHTML={expensesHtml} />
  );
}
