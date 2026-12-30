import { useId, useRef, type RefObject } from "react";
import type { components } from "../api/schema";
import { formatCLP } from "../format/formatCLP";
import { useClearGlass } from "../glass/useClearGlass";
import type { InkScene } from "../glass/useInkScene";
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
  ref: RefObject<HTMLElement | null>;
  /** The backdrop as measured, for the glass; null until then. */
  scene: InkScene | null;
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

/** The one glass sheet: the month's breakdown on clear glass, with the ink waves bent along its edges. */
export function CategorySheet({
  ref,
  month,
  scene,
  summary,
}: CategorySheetProps) {
  const titleId = useId();
  const lensRef = useRef<HTMLCanvasElement>(null);
  useClearGlass(ref, lensRef, scene);
  const rows = summary?.categoryTotals ?? [];

  return (
    <section ref={ref} className={styles.sheet} aria-labelledby={titleId}>
      <canvas ref={lensRef} className={styles.lens} aria-hidden="true" />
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
              <li key={keyOf(category)} className={styles.row} data-enter="row">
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
    </section>
  );
}
