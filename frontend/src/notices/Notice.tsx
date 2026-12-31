import { useEffect, type ReactNode } from "react";
import styles from "./Notice.module.css";

const VISIBLE_MS = 8_000;

/** A short message on the glass, above the bar. It is announced, and leaves by itself. */
export function Notice({
  onEnd,
  children,
}: {
  onEnd: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const timer = setTimeout(onEnd, VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [onEnd]);

  return (
    <div className={styles.place}>
      <p className={`${styles.notice} frame-glass`} role="alert">
        {children}
      </p>
    </div>
  );
}
