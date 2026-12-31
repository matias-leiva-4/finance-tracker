import { memo, useLayoutEffect, useRef, useState } from "react";
import type { InkScene } from "../glass/measureScene";
import { framePart } from "../glass/measureScene";
import { useClearGlass } from "../glass/useClearGlass";
import { skeletonHtml } from "./skeleton";

type DashboardSkeletonProps = {
  month: string;
  scene: InkScene | null;
  /** The data is in and the skeleton is fading over it. */
  leaving: boolean;
};

/** The loading skeleton. In production it takes over from the identical one in index.html (firstFrame.ts). */
export const DashboardSkeleton = memo(
  function DashboardSkeleton({ month, scene }: DashboardSkeletonProps) {
    const hostRef = useRef<HTMLDivElement>(null);
    const sheetRef = useRef<HTMLElement>(null);
    const [html] = useState(() => ({ __html: skeletonHtml(month) }));

    // Before useClearGlass, which reads it.
    useLayoutEffect(() => {
      sheetRef.current = framePart(hostRef.current!, "sheet");
    }, []);
    useClearGlass(sheetRef, scene);

    return <div ref={hostRef} dangerouslySetInnerHTML={html} />;
  },
  // On its way out it stays as it was: the page now measures the real sheet.
  (_, next) => next.leaving,
);
