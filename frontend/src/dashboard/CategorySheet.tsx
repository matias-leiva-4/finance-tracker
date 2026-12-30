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
const SKELETON_ROWS = 3;
/** Ranks past the fourth share the fourth colour. */
const LAST_RANK = 4;

type CategorySheetProps = {
  month: string;
  /** Undefined while loading. */
  summary:
    | { monthTotal: number; categoryTotals: readonly CategoryTotal[] }
    | undefined;
};

/** A stable key: a real category may be named "Sin categoría", so null gets its own namespace. */
function keyOf(category: string | null): string {
  return category === null ? "uncategorized" : `category:${category}`;
}

/** Colour rank by API order (already ranked by total); null is "Sin categoría". */
function rankOf(category: string | null, index: number): string {
  return category === null ? "none" : String(Math.min(index + 1, LAST_RANK));
}

/** The one glass sheet: the month's breakdown, lit from behind by bands of the month's own categories. */
export function CategorySheet({ month, summary }: CategorySheetProps) {
  const titleId = useId();
  const rows = summary?.categoryTotals ?? [];

  return (
    <section className={styles.stage} aria-labelledby={titleId}>
      {rows.length > 0 && (
        <div className={styles.bands} aria-hidden="true">
          {rows.map(({ category, total }, index) => (
            <span
              key={keyOf(category)}
              className={styles.band}
              data-rank={rankOf(category, index)}
              style={{ flexGrow: total }}
            />
          ))}
        </div>
      )}
      <div className={styles.sheet}>
        <h2 id={titleId} className={styles.title}>
          Por categoría
        </h2>
        {summary === undefined ? (
          <div className={styles.skeletonRows} aria-hidden="true">
            {Array.from({ length: SKELETON_ROWS }, (_, index) => (
              <span key={index} className={styles.skeletonRow} />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <p className={styles.empty}>Aún no tienes gastos en {month}.</p>
        ) : (
          <ul className={styles.list}>
            {rows.map(({ category, total }, index) => {
              const name = category ?? UNCATEGORIZED;
              const share = shareOfMonth(total, summary.monthTotal);
              const percent = toPercent(share);
              return (
                <li
                  key={keyOf(category)}
                  className={styles.row}
                  data-enter="row"
                >
                  <span className={styles.label}>
                    <span className={styles.name}>{name}</span>{" "}
                    {/* The meter announces the share; this copy is for the eyes only. */}
                    <span className={styles.share} aria-hidden="true">
                      {formatShare(share)}
                    </span>
                  </span>
                  <span className={styles.amount}>{formatCLP(total)}</span>
                  <span
                    className={styles.meter}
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
      </div>
    </section>
  );
}
