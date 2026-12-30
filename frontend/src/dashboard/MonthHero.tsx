import { formatCLP } from "../format/formatCLP";
import styles from "./MonthHero.module.css";

/** Nine characters and up ("$1.250.000") take the smaller numeral so the number never wraps. */
const LONG_NUMERAL_LENGTH = 9;

type MonthHeroProps = {
  month: string;
  /** Undefined while loading. */
  total: number | undefined;
};

/** The memorable thing: the month label and the month total at poster scale, in one heading. */
export function MonthHero({ month, total }: MonthHeroProps) {
  const formatted = total === undefined ? undefined : formatCLP(total);
  const numeralClass =
    formatted !== undefined && formatted.length >= LONG_NUMERAL_LENGTH
      ? styles.numeralLong
      : styles.numeral;

  return (
    <div className={styles.hero}>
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
