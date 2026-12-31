import { useId } from "react";
import type { components } from "../api/schema";
import { formatCLP } from "../format/formatCLP";
import { CategoryIcon } from "../icons/CategoryIcon";
import styles from "./CategorySheet.module.css";
import type { Tone } from "./ring";
import { UNCATEGORIZED } from "./uncategorized";
import { formatShare, shareOfMonth, spokenShare } from "./shareOfMonth";

type CategorySheetProps = {
  month: string;
  monthTotal: number;
  categoryTotals: readonly components["schemas"]["CategoryTotal"][];
  /** The colour of each row's segment in the ring. */
  tones: readonly Tone[];
};

/** A stable key: a real category may be named "Sin categoría", so null gets its own namespace. */
function keyOf(category: string | null): string {
  return category === null ? "uncategorized" : `category:${category}`;
}

/** "56 %" for the eyes, "56 % del mes" for a screen reader, which would read "<1 %" as a sign. */
function Share({ share }: { share: number }) {
  const written = formatShare(share);
  const spoken = spokenShare(share);
  return (
    <span className={styles.share}>
      {written === spoken ? (
        written
      ) : (
        <>
          <span aria-hidden="true">{written}</span>
          <span className="visually-hidden">{spoken}</span>
        </>
      )}
      <span className="visually-hidden"> del mes</span>
    </span>
  );
}

/** The month's breakdown, on the same frosted glass as the card. */
export function CategorySheet({
  month,
  monthTotal,
  categoryTotals,
  tones,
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
          {categoryTotals.map(({ category, icon, total }, index) => (
            <li key={keyOf(category)} className="frame-row" data-enter="row">
              <span
                className="frame-badge"
                style={{ borderColor: `var(--color-chart-${tones[index]})` }}
              >
                <CategoryIcon icon={icon} />
              </span>
              <span className="frame-row-text">
                <span className={styles.name}>{category ?? UNCATEGORIZED}</span>{" "}
                <span className={styles.figures}>
                  <span className={styles.amount}>{formatCLP(total)}</span>{" "}
                  <Share share={shareOfMonth(total, monthTotal)} />
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
