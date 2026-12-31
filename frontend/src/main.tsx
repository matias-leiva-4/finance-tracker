import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { createQueryClient } from "./api/queryClient";
import { dashboardSummaryKey } from "./api/useDashboardSummary";
import { takeHandOver } from "./frame/handOver";
import "./styles/global.css";

const queryClient = createQueryClient();
// After a login the month is already on the screen: React starts with the same one, and asks for a fresh one.
const month = takeHandOver();
if (month) {
  queryClient.setQueryData(dashboardSummaryKey, month.summary, {
    updatedAt: month.at,
  });
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
);
