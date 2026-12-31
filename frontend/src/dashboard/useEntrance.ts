import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useRef, type RefObject } from "react";
import { entrance } from "./motion";

gsap.registerPlugin(useGSAP);

/**
 * The one orchestrated entrance (DESIGN.md §5): the number lands, then the rows and their meters.
 * It plays once, the first time data arrives, and only when the user allows motion. When there is a skeleton
 * it fades over the data: the label is the same text in the same place, so it changes hands at once, and the
 * two sheets cross-fade because they may differ in height. `onSkeletonGone` then removes it.
 * Only transform and opacity, from gsap.from(): if GSAP never runs, the content is simply there.
 */
export function useEntrance(
  scope: RefObject<HTMLElement | null>,
  ready: boolean,
  onSkeletonGone: () => void,
): void {
  const hasEntered = useRef(false);

  useGSAP(
    () => {
      const root = scope.current;
      if (!ready || hasEntered.current || !root) {
        return;
      }
      const skeleton = root.querySelector<HTMLElement>("[data-skeleton]");
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: reduce)", onSkeletonGone);
      media.add("(prefers-reduced-motion: no-preference)", () => {
        const timeline = gsap.timeline({
          defaults: { ease: "expo.out" },
          onComplete: () => {
            hasEntered.current = true;
          },
        });
        if (skeleton) {
          skeleton.dataset.leaving = "";
          timeline
            .to(
              skeleton,
              {
                autoAlpha: 0,
                duration: entrance.skeleton.duration,
                ease: "none",
                onComplete: onSkeletonGone,
              },
              entrance.skeleton.at,
            )
            .from(
              root.querySelector('[data-enter="sheet"]'),
              {
                autoAlpha: 0,
                duration: entrance.sheet.duration,
                ease: "none",
              },
              entrance.sheet.at,
            );
        }
        const numeral = root.querySelector('[data-enter="numeral"]');
        const rows = root.querySelectorAll('[data-enter="row"]');
        const meters = root.querySelectorAll('[data-enter="meter"]');

        if (numeral) {
          timeline.from(
            numeral,
            { yPercent: 100, duration: entrance.numeral.duration },
            entrance.numeral.at,
          );
        }
        if (rows.length > 0) {
          timeline.from(
            rows,
            {
              y: 12,
              autoAlpha: 0,
              duration: entrance.rows.duration,
              stagger: entrance.rows.stagger,
            },
            entrance.rows.at,
          );
        }
        if (meters.length > 0) {
          timeline.from(
            meters,
            {
              scaleX: 0,
              transformOrigin: "left center",
              duration: entrance.meters.duration,
              stagger: entrance.meters.stagger,
            },
            entrance.meters.at,
          );
        }
        // If the user turns motion off half way, GSAP takes the animation back and the skeleton with it.
        return onSkeletonGone;
      });
    },
    { scope, dependencies: [ready] },
  );
}
