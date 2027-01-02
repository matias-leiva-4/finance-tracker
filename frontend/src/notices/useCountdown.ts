import { useEffect, useEffectEvent, useRef, useState } from "react";

/**
 * Calls `onEnd` after `ms`. The time stops while it is held, and starts again with each Tab: whoever goes
 * through the page with the keyboard may be on their way here.
 */
export function useCountdown(ms: number, isHeld: boolean, onEnd: () => void) {
  const left = useRef(ms);
  const [tabs, setTabs] = useState(0);
  const seenTabs = useRef(0);
  const end = useEffectEvent(onEnd);

  useEffect(() => {
    const onKeyDown = ({ key }: KeyboardEvent) => {
      if (key === "Tab") {
        setTabs((count) => count + 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (seenTabs.current !== tabs) {
      seenTabs.current = tabs;
      left.current = ms;
    }
    if (isHeld) {
      return;
    }
    const start = Date.now();
    const timer = setTimeout(() => end(), left.current);
    return () => {
      clearTimeout(timer);
      left.current = Math.max(0, left.current - (Date.now() - start));
    };
  }, [ms, isHeld, tabs]);
}
