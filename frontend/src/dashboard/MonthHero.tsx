import { formatCLP } from "../format/formatCLP";
import styles from "./MonthHero.module.css";
import { MonthRing } from "./MonthRing";
import type { Segment } from "./ring";

/** Nine characters and up ("$1.250.000") take the smaller numeral so the number never wraps. */
const LONG_NUMERAL_LENGTH = 9;

const countFormatter = new Intl.NumberFormat("es-CL");

const formatCount = (count: number) =>
  `${countFormatter.format(count)} ${count === 1 ? "gasto" : "gastos"}`;

type MonthHeroProps = {
  month: string;
  /** Null when the month could not load. */
  spent: { total: number; count: number; segments: readonly Segment[] } | null;
};

/** The memorable thing: what was spent this month, inside the ring of its categories, on a glass card. */
export function MonthHero({ month, spent }: MonthHeroProps) {
  const label = <span className="frame-label">Gastaste en {month}</span>;
  const formatted = spent && formatCLP(spent.total);

  return (
    <div className="frame-month frame-glass" data-frame="hero">
      <div className="frame-month-stack">
        <MonthRing segments={spent?.segments ?? []} />
        <div className="frame-figures">
          {spent === null || formatted === null ? (
            // The error keeps the card's shape without inventing a number. The message (LoadError) is the heading.
            <div className="frame-heading">
              {label}
              <span className="frame-total load-error-dash" aria-hidden="true">
                —
              </span>
            </div>
          ) : (
            <>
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
              <p className="frame-count">{formatCount(spent.count)}</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
