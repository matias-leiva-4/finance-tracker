import { formatCLP } from "../format/formatCLP";
import { contactlessWaves } from "../frame/contactless";
import styles from "./MonthHero.module.css";

/** Nine characters and up ("$1.250.000") take the smaller numeral so the number never wraps. */
const LONG_NUMERAL_LENGTH = 9;

type MonthHeroProps = {
  month: string;
  /** Null when the month could not load. */
  total: number | null;
};

/** The memorable thing: the month label and the month total at poster scale, on a glass card. */
export function MonthHero({ month, total }: MonthHeroProps) {
  const label = <span className="frame-label">Gastado en {month}</span>;
  const formatted = total === null ? null : formatCLP(total);

  return (
    <div className="frame-hero frame-glass" data-frame="hero">
      <svg
        className="frame-mark"
        viewBox="0 0 44 44"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        {contactlessWaves.map((wave) => (
          <path key={wave} d={wave} />
        ))}
      </svg>
      {formatted === null ? (
        // The error keeps the card's shape without inventing a number. The message (LoadError) is the heading.
        <div className="frame-heading">
          {label}
          <span className="frame-total load-error-dash" aria-hidden="true">
            —
          </span>
        </div>
      ) : (
        <h1 className="frame-heading">
          {label}
          <span className="frame-total">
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
      )}
    </div>
  );
}
