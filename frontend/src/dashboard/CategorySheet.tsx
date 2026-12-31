import { useId, useRef } from "react";
import type { components } from "../api/schema";
import { formatCLP } from "../format/formatCLP";
import { useClearGlass } from "../glass/useClearGlass";
import type { InkScene } from "../glass/measureScene";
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
  /** The backdrop as measured, for the glass; null until then. */
  scene: InkScene | null;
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

/** The one glass sheet: the month's breakdown on clear glass, with the ink waves bent along its edges. */
export function CategorySheet({
  month,
  scene,
  monthTotal,
  categoryTotals,
}: CategorySheetProps) {
  const titleId = useId();
  const sheetRef = useRef<HTMLElement>(null);
  useClearGlass(sheetRef, scene);

  return (
    <section
      ref={sheetRef}
      className="frame-sheet"
      data-frame="sheet"
      data-enter="sheet"
      aria-labelledby={titleId}
    >
      <canvas className="frame-lens" data-frame="lens" aria-hidden="true" />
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
