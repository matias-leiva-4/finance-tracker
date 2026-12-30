import type { Ref } from "react";
import { formatCLP } from "../format/formatCLP";
import styles from "./MonthHero.module.css";

/** Nine characters and up ("$1.250.000") take the smaller numeral so the number never wraps. */
const LONG_NUMERAL_LENGTH = 9;

type MonthHeroProps = {
  /** The hero's box, the same element in every state. */
  ref?: Ref<HTMLDivElement>;
  month: string;
  /** Undefined while loading, null when the month could not load. */
  total: number | null | undefined;
};

/** The memorable thing: the month label and the month total at poster scale, in one heading. */
export function MonthHero({ ref, month, total }: MonthHeroProps) {
  if (total === null) {
    // The error keeps the hero's shape without inventing a number. The message (LoadError) is the heading.
    return (
      <div ref={ref} className={styles.hero}>
        <div className={styles.heading}>
          <span className={styles.label}>Gastado en {month}</span>
          <span className={styles.unavailable} aria-hidden="true">
            —
          </span>
        </div>
      </div>
    );
  }

  const formatted = total === undefined ? undefined : formatCLP(total);
  const numeralClass =
    formatted !== undefined && formatted.length >= LONG_NUMERAL_LENGTH
      ? styles.numeralLong
      : styles.numeral;

  return (
    <div ref={ref} className={styles.hero}>
      <h1 className={styles.heading}>
        <span className={styles.label}>Gastado en {month}</span>
        {formatted === undefined ? (
          <>
            <span className={styles.skeleton} aria-hidden="true" />
            <span className="visually-hidden">Cargando tus gastos…</span>
          </>
        ) : (
          <span className={styles.line}>
            <span className={numeralClass} data-enter="numeral">
              {formatted}
            </span>
          </span>
        )}
      </h1>
    </div>
  );
}
