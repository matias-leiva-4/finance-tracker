import { QueryClientProvider } from "@tanstack/react-query";
import { render, renderHook } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { createQueryClient } from "../api/queryClient";

function createWrapper() {
  // Same defaults as the app, without the retry backoff so tests stay fast.
  const client = createQueryClient({ retryDelay: 0 });
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
  };
}

export function renderWithClient(ui: ReactElement) {
  return render(ui, { wrapper: createWrapper() });
}

export function renderHookWithClient<T>(hook: () => T) {
  return renderHook(hook, { wrapper: createWrapper() });
}
