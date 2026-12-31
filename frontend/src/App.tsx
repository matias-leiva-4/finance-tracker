import { useEffect, useRef } from "react";
import { DashboardScreen } from "./dashboard/DashboardScreen";
import { ExpensesScreen } from "./expenses/ExpensesScreen";
import { InkBackdrop } from "./glass/InkBackdrop";
import { useInkScene } from "./glass/useInkScene";
import { Navigation, type NavigationActions } from "./navigation/Navigation";
import { titleOf } from "./navigation/routes";
import { useRoute } from "./navigation/useRoute";

/** What never changes from page to page: the waves and the navigation. */
export default function App(actions: NavigationActions) {
  const route = useRoute();
  const pageRef = useRef<HTMLDivElement>(null);
  const shownRoute = useRef(route);
  const scene = useInkScene(pageRef);

  useEffect(() => {
    document.title = titleOf(route);
    // A browser moves the focus and says the name of a new page; without a page load that is up to us.
    if (shownRoute.current !== route) {
      shownRoute.current = route;
      pageRef.current?.querySelector("main")?.focus({ preventScroll: true });
    }
  }, [route]);

  return (
    <div ref={pageRef} className="frame-page">
      <InkBackdrop scene={scene} />
      <Navigation route={route} {...actions} />
      {route === "summary" ? <DashboardScreen /> : <ExpensesScreen />}
    </div>
  );
}
