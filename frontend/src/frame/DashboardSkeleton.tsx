import { useState } from "react";
import { skeletonHtml } from "./skeleton";

/** The loading skeleton. In production it takes over from the identical one in index.html (firstFrame.ts). */
export function DashboardSkeleton({ month }: { month: string }) {
  // Written once: a new string would restart the pulse and undo what the entrance changed in it.
  const [html] = useState(() => ({ __html: skeletonHtml(month) }));
  return <div dangerouslySetInnerHTML={html} />;
}
