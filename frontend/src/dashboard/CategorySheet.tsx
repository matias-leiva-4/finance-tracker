import { useId } from "react";
import type { components } from "../api/schema";
import { formatCLP } from "../format/formatCLP";
import styles from "./CategorySheet.module.css";
import {
  formatShare,
  shareOfMonth,
  spokenShare,
  toPercent,
} from "./shareOfMonth";

type CategoryTotal = components["schemas"]["CategoryTotal"];

const UNCATEGORIZED = "Sin categoría";
/** Ranks past the fourth share the fourth colour. */
const LAST_RANK = 4;

type CategorySheetProps = {
  month: string;
  monthTotal: number;
  categoryTotals: readonly CategoryTotal[];
};

/** A stable key: a real category may be named "Sin categoría", so null gets its own namespace. */
function keyOf(category: string | null): string {
  return category === null ? "uncategorized" : `category:${category}`;
}

/** Colour rank by API order (already ranked by total); null is "Sin categoría". */
function rankOf(category: string | null, index: number): string {
  return category === null ? "none" : String(Math.min(index + 1, LAST_RANK));
}

/** The month's breakdown, on the same frosted glass as the card. */
export function CategorySheet({
  month,
  monthTotal,
  categoryTotals,
}: CategorySheetProps) {
  const titleId = useId();

  return (
    <section
      className="frame-sheet frame-glass"
      data-frame="sheet"
      data-enter="sheet"
      aria-labelledby={titleId}
    >
      <h2 id={titleId} className="frame-title">
        Por categoría
      </h2>
      {categoryTotals.length === 0 ? (
        <p className={styles.empty}>Aún no tienes gastos en {month}.</p>
      ) : (
        <ul className={styles.list}>
          {categoryTotals.map(({ category, total }, index) => {
            const name = category ?? UNCATEGORIZED;
            const share = shareOfMonth(total, monthTotal);
            const percent = toPercent(share);
            return (
              <li key={keyOf(category)} className="frame-row" data-enter="row">
                <span className={styles.label}>
                  <span className={styles.name}>{name}</span>{" "}
                  {/* The meter announces the share; this copy is for the eyes only. */}
                  <span className={styles.share} aria-hidden="true">
                    {formatShare(share)}
                  </span>
                </span>
                <span className={styles.amount}>{formatCLP(total)}</span>
                <span
                  className="frame-meter"
                  role="meter"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={percent}
                  aria-label={`${name}: ${spokenShare(share)} del mes`}
                >
                  <span
                    className={styles.fill}
                    data-rank={rankOf(category, index)}
                    data-enter="meter"
                    style={{ width: `${share * 100}%` }}
                  />
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
