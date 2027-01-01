import type { ExpenseDay } from "../api/useExpenseList";
import { UNCATEGORIZED } from "../dashboard/uncategorized";
import { dayName } from "../format/chileTime";
import { formatCLP } from "../format/formatCLP";
import { CategoryIcon } from "../icons/CategoryIcon";
import styles from "./ExpenseDays.module.css";

const headingId = (date: string) => `day-${date}`;

/** Takes the focus to a day, for example the first of the ones that have just loaded. */
export const focusDay = (date: string) =>
  document.getElementById(headingId(date))?.focus({ preventScroll: true });

type ExpenseDaysProps = {
  days: readonly ExpenseDay[];
  /** "2026-12-31", in Chile. */
  today: string;
};

/** The expenses under the day they were made on, with the day's total. */
export function ExpenseDays({ days, today }: ExpenseDaysProps) {
  return days.map(({ date, total, expenses }) => (
    <section
      key={date}
      className={styles.day}
      aria-labelledby={headingId(date)}
    >
      <h2 id={headingId(date)} className="frame-day" tabIndex={-1}>
        <span>{dayName(date, today)}</span>{" "}
        <span className={styles.total}>{formatCLP(total)}</span>
      </h2>
      <ul className={styles.list}>
        {expenses.map(({ id, merchant, category, amount }) => (
          <li key={id} className="frame-row">
            <span className={`frame-badge ${styles.badge}`}>
              <CategoryIcon icon={category?.icon ?? "tag"} />
            </span>
            <span className={styles.text}>
              <span className={styles.merchant}>{merchant}</span>{" "}
              <span className={styles.category}>
                {category?.name ?? UNCATEGORIZED}
              </span>{" "}
              <span className={styles.amount}>{formatCLP(amount)}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  ));
}
