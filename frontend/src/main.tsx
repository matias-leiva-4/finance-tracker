import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { createQueryClient } from "./api/queryClient";
import "./styles/global.css";

async function start() {
  let queryClient = createQueryClient();
  let actions = {};

  // Review data for screenshots. `import.meta.env.DEV` is false in `vite build`, so this branch and the
  // demo module are not in the production bundle.
  if (import.meta.env.DEV && import.meta.env.VITE_DEMO) {
    const { installDemoFetch, isDemoState, playMotionInRealTime } =
      await import("./demo/demoFetch");
    const state: unknown =
      new URLSearchParams(window.location.search).get("demo") ??
      import.meta.env.VITE_DEMO;
    if (isDemoState(state)) {
      installDemoFetch(state);
      playMotionInRealTime();
      // The navigation has no button without an action, so the review needs some.
      const noop = () => {};
      actions = { onAddExpense: noop, onSignOut: noop };
      // Show the error at once instead of after the retry backoff.
      queryClient = createQueryClient({ retry: false });
    }
  }

  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <App {...actions} />
      </QueryClientProvider>
    </StrictMode>,
  );
}

void start();
