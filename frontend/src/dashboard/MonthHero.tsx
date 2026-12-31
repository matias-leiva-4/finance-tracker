import { formatCLP } from "../format/formatCLP";
import styles from "./MonthHero.module.css";

/** Nine characters and up ("$1.250.000") take the smaller numeral so the number never wraps. */
const LONG_NUMERAL_LENGTH = 9;

type MonthHeroProps = {
  month: string;
  /** Null when the month could not load. */
  total: number | null;
};

/** The memorable thing: the month label and the month total at poster scale, in one heading. */
export function MonthHero({ month, total }: MonthHeroProps) {
  const label = <span className="frame-label">Gastado en {month}</span>;

  if (total === null) {
    // The error keeps the hero's shape without inventing a number. The message (LoadError) is the heading.
    return (
      <div className="frame-hero" data-frame="hero">
        <div className="frame-heading">
          {label}
          <span className="load-error-dash" aria-hidden="true">
            —
          </span>
        </div>
      </div>
    );
  }

  const formatted = formatCLP(total);
  return (
    <div className="frame-hero" data-frame="hero">
      <h1 className="frame-heading">
        {label}
        <span className={styles.line}>
          <span
            className={
              formatted.length >= LONG_NUMERAL_LENGTH
                ? styles.numeralLong
                : styles.numeral
            }
            data-enter="numeral"
          >
            {formatted}
          </span>
        </span>
      </h1>
    </div>
  );
}
