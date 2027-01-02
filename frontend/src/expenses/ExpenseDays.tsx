import type { Expense, ExpenseDay } from "../api/useExpenseList";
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
  onOpen: (expense: Expense) => void;
};

/** The expenses under the day they were made on, with the day's total. */
export function ExpenseDays({ days, today, onOpen }: ExpenseDaysProps) {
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
        {expenses.map((expense) => {
          const { id, merchant, category, amount } = expense;
          return (
            <li key={id} className={styles.item}>
              <button
                type="button"
                className={`frame-row ${styles.row}`}
                aria-haspopup="dialog"
                data-expense={id}
                onClick={({ currentTarget }) => {
                  // Safari does not focus a pressed button, and the form gives the focus back to what had it.
                  currentTarget.focus();
                  onOpen(expense);
                }}
              >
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
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  ));
}

/** Puts the focus on an expense. False when it is not on the screen. */
export function focusExpense(id: number): boolean {
  const row = document.querySelector<HTMLElement>(`[data-expense="${id}"]`);
  row?.focus();
  return row !== null;
}
