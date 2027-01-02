import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { leaveSignedOut, startAgain, useSession } from "./api/session";
import { signOut } from "./api/signOut";
import { DashboardScreen } from "./dashboard/DashboardScreen";
import type { Expense } from "./api/useExpenseList";
import { ExpenseForm } from "./expenses/ExpenseForm";
import { ExpensesScreen } from "./expenses/ExpensesScreen";
import { InkBackdrop } from "./glass/InkBackdrop";
import { useInkScene } from "./glass/useInkScene";
import { LeavingScreen } from "./LeavingScreen";
import { Navigation } from "./navigation/Navigation";
import { titleOf } from "./navigation/routes";
import { useRoute } from "./navigation/useRoute";
import { focusExpense } from "./expenses/ExpenseDays";
import { NoticeBar } from "./notices/NoticeBar";
import { useNotices } from "./notices/useNotices";

/** What never changes from page to page: the waves, the navigation and the session. */
export default function App() {
  const route = useRoute();
  const pageRef = useRef<HTMLDivElement>(null);
  const shownRoute = useRef(route);
  const scene = useInkScene(pageRef);
  const queryClient = useQueryClient();
  const { state, visit } = useSession();
  /** What the form is open for: an expense, or null for a new one. */
  const [form, setForm] = useState<{ expense: Expense | null } | undefined>(
    () => {
      const wasAsked = window.finanzasAdd;
      delete window.finanzasAdd;
      return wasAsked ? { expense: null } : undefined;
    },
  );
  if (form && state !== "open") {
    setForm(undefined);
  }
  const notices = useNotices();
  const { clear: clearNotices, show, settle } = notices;
  const signingOut = useMutation({
    mutationFn: async () => {
      await settle();
      await signOut();
    },
    onSuccess: leaveSignedOut,
    onError: () =>
      show({
        kind: "message",
        text: "No pudimos cerrar tu sesión. Intenta de nuevo.",
        isError: true,
      }),
  });

  useEffect(() => {
    document.title = titleOf(route);
    // A browser moves the focus and says the name of a new page; without a page load that is up to us.
    if (shownRoute.current !== route) {
      shownRoute.current = route;
      pageRef.current?.querySelector("main")?.focus({ preventScroll: true });
    }
  }, [route]);

  // What had the focus may be gone with the form or the notice. After "Deshacer" it is the expense's again.
  const undone = useRef<number>(undefined);
  const hadMore = useRef(false);
  const noticeKey = notices.notice?.key;
  useEffect(() => {
    const { activeElement } = document;
    if (undone.current !== undefined && focusExpense(undone.current)) {
      // It has the focus.
    } else if (hadMore.current && activeElement === document.body && !form) {
      pageRef.current?.querySelector("main")?.focus({ preventScroll: true });
    }
    undone.current = undefined;
    hadMore.current = form !== undefined || noticeKey !== undefined;
  }, [form, noticeKey]);

  // By now no screen uses it: nothing of the session stays in this page.
  useEffect(() => {
    if (state !== "open") {
      queryClient.clear();
      clearNotices();
    }
  }, [state, queryClient, clearNotices]);

  // The back button can bring this page back exactly as it was left, when the session may be over.
  useEffect(() => {
    const onShow = ({ persisted }: PageTransitionEvent) => {
      if (persisted) {
        queryClient.clear();
        clearNotices();
        startAgain();
      }
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, [queryClient, clearNotices]);

  const onSignOut = () => signingOut.mutate();

  return (
    <div ref={pageRef} className="frame-page">
      <InkBackdrop scene={scene} />
      <Navigation
        route={route}
        onAddExpense={() => setForm({ expense: null })}
        onSignOut={onSignOut}
      />
      {/* Before the page: from its start, one step back with the keyboard. */}
      <NoticeBar
        notice={notices.notice}
        isHeld={form !== undefined}
        onEnd={notices.end}
        onUndo={() => {
          if (notices.notice?.kind === "deletion") {
            undone.current = notices.notice.expense.id;
          }
          notices.undo();
        }}
        onAccept={notices.accept}
      />
      {state !== "open" ? (
        <LeavingScreen
          route={route}
          isStuck={state === "stuck"}
          onRetry={startAgain}
        />
      ) : route === "summary" ? (
        <DashboardScreen
          key={visit}
          without={notices.counted}
          onSignOut={onSignOut}
        />
      ) : (
        <ExpensesScreen
          key={visit}
          without={notices.removed}
          onOpen={(expense) => setForm({ expense })}
        />
      )}
      {form && (
        <ExpenseForm
          {...form}
          onClose={() => setForm(undefined)}
          onDelete={notices.remove}
          beforeSave={notices.beforeSave}
          onSaved={notices.withdraw}
          onNewCategory={notices.ask}
        />
      )}
    </div>
  );
}
