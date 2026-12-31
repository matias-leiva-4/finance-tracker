import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { startAgain, useSession } from "./api/session";
import { DashboardScreen } from "./dashboard/DashboardScreen";
import { ExpensesScreen } from "./expenses/ExpensesScreen";
import { InkBackdrop } from "./glass/InkBackdrop";
import { useInkScene } from "./glass/useInkScene";
import { LeavingScreen } from "./LeavingScreen";
import { Navigation } from "./navigation/Navigation";
import { titleOf } from "./navigation/routes";
import { useRoute } from "./navigation/useRoute";

/** What never changes from page to page: the waves, the navigation and the session. */
export default function App() {
  const route = useRoute();
  const pageRef = useRef<HTMLDivElement>(null);
  const shownRoute = useRef(route);
  const scene = useInkScene(pageRef);
  const queryClient = useQueryClient();
  const { state, visit } = useSession();

  useEffect(() => {
    document.title = titleOf(route);
    // A browser moves the focus and says the name of a new page; without a page load that is up to us.
    if (shownRoute.current !== route) {
      shownRoute.current = route;
      pageRef.current?.querySelector("main")?.focus({ preventScroll: true });
    }
  }, [route]);

  // By now no screen uses it: nothing of the session stays in this page.
  useEffect(() => {
    if (state !== "open") {
      queryClient.clear();
    }
  }, [state, queryClient]);

  // The back button can bring this page back exactly as it was left, when the session may be over.
  useEffect(() => {
    const onShow = ({ persisted }: PageTransitionEvent) => {
      if (persisted) {
        queryClient.clear();
        startAgain();
      }
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, [queryClient]);

  return (
    <div ref={pageRef} className="frame-page">
      <InkBackdrop scene={scene} />
      <Navigation route={route} />
      {state !== "open" ? (
        <LeavingScreen
          route={route}
          isStuck={state === "stuck"}
          onRetry={startAgain}
        />
      ) : route === "summary" ? (
        <DashboardScreen key={visit} />
      ) : (
        <ExpensesScreen key={visit} />
      )}
    </div>
  );
}
