import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useRef, type RefObject } from "react";
import { entrance } from "./motion";

gsap.registerPlugin(useGSAP);

/**
 * The one orchestrated entrance (DESIGN.md §5): the number lands, then the rows and their meters.
 * It plays once, the first time data arrives, and only when the user allows motion. The label and the
 * sheet are already on screen while loading, so they stay still instead of blinking out and back in.
 * Only gsap.from() on transform and opacity: if GSAP never runs, the content is simply there.
 */
export function useEntrance(
  scope: RefObject<HTMLElement | null>,
  ready: boolean,
): void {
  const hasEntered = useRef(false);

  useGSAP(
    () => {
      const root = scope.current;
      if (!ready || hasEntered.current || !root) {
        return;
      }
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        const timeline = gsap.timeline({
          defaults: { ease: "expo.out" },
          onComplete: () => {
            hasEntered.current = true;
          },
        });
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
      });
    },
    { scope, dependencies: [ready] },
  );
}
