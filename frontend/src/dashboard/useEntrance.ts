import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useRef, type RefObject } from "react";
import { entrance } from "./motion";

gsap.registerPlugin(useGSAP);

/**
 * The one orchestrated entrance (DESIGN.md §5): the number lands while the ring draws itself, then the rows.
 * It plays once, the first time data arrives, and only when the user allows motion. When there is a skeleton
 * it gives way at the same time: the card and its label are the same in the same place, so they change hands at
 * once; the two sheets cross-fade because they may differ in height. `onSkeletonGone` then removes it.
 * Only transform, opacity and strokes, from gsap.from(): if GSAP never runs, the content is simply there.
 * Never the opacity of an element around the glass: its blur would lose sight of the waves.
 */
export function useEntrance(
  scope: RefObject<HTMLElement | null>,
  ready: boolean,
  onSkeletonGone: () => void,
): void {
  // Data that was already there (coming back from another page) has nothing to enter.
  const hasEntered = useRef(ready);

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
          const swap = { duration: entrance.swap.duration, ease: "none" };
          timeline
            .to(
              skeleton.querySelectorAll("[data-frame]"),
              { autoAlpha: 0, ...swap, onComplete: onSkeletonGone },
              entrance.swap.at,
            )
            .from(
              root.querySelector('[data-enter="sheet"]'),
              { autoAlpha: 0, ...swap },
              entrance.swap.at,
            );
        }
        const numeral = root.querySelector('[data-enter="numeral"]');
        const rows = root.querySelectorAll('[data-enter="row"]');
        const segments = root.querySelectorAll('[data-enter="segment"]');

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
        if (segments.length > 0) {
          // One line going around once: each segment takes a time in proportion to its length.
          const line = gsap.timeline({ paused: true });
          for (const segment of Array.from(segments)) {
            const dash = segment.getAttribute("stroke-dasharray")!;
            line.from(segment, {
              attr: { "stroke-dasharray": dash.replace(/^\S+/, "0") },
              duration: parseFloat(dash),
              ease: "none",
            });
          }
          timeline.to(
            line,
            {
              progress: 1,
              duration: entrance.ring.duration,
              ease: "power2.inOut",
            },
            entrance.ring.at,
          );
        }
        // If the user turns motion off half way, GSAP takes the animation back and the skeleton with it.
        return onSkeletonGone;
      });
    },
    { scope, dependencies: [ready] },
  );
}
