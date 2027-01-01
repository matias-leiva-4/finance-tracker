import type { Expense } from "../api/useExpenseList";
import { chileClock } from "../format/chileTime";
import { amountOf, formatAmount } from "./amount";

/** What the form has in its fields, as text. */
export type ExpenseValues = {
  amount: string;
  merchant: string;
  /** "2026-12-31" and "15:05", in Chile. */
  day: string;
  time: string;
  /** The category's id; AUTOMATIC or NONE. */
  category: string;
};

/** The rules choose. Only for a new expense: the API applies them once. */
export const AUTOMATIC = "automatic";
export const NONE = "none";

function dayAndTime(date: Date) {
  const [day, time] = chileClock(date).split("T");
  return { day, time };
}

export const valuesOf = (expense: Expense | null): ExpenseValues =>
  expense
    ? {
        amount: formatAmount(expense.amount),
        merchant: expense.merchant,
        ...dayAndTime(new Date(expense.occurred_at)),
        category: expense.category ? String(expense.category.id) : NONE,
      }
    : {
        amount: "",
        merchant: "",
        ...dayAndTime(new Date()),
        category: AUTOMATIC,
      };

/** The API's fields. An empty one goes as null, or empty: the API says what is missing. */
export type ExpenseBody = {
  amount?: number | null;
  merchant?: string;
  /** Without an offset: Django reads it in Chile's time, and knows the hours that a change of clock skips. */
  occurred_at?: string | null;
  category_id?: number | null;
};

const bodyOf = ({
  amount,
  merchant,
  day,
  time,
  category,
}: ExpenseValues): ExpenseBody => ({
  amount: amountOf(amount),
  merchant: merchant.trim(),
  // With one of the two missing, the API says that it is not a valid date.
  occurred_at: [day, time].filter(Boolean).join("T") || null,
  ...(category !== AUTOMATIC && {
    category_id: category === NONE ? null : Number(category),
  }),
});

/** Everything for a new expense; only what changed for one that exists. */
export function changesOf(
  values: ExpenseValues,
  initial: ExpenseValues,
  isNew: boolean,
): ExpenseBody {
  const body = bodyOf(values);
  if (isNew) {
    return body;
  }
  const before = bodyOf(initial);
  return Object.fromEntries(
    Object.entries(body).filter(
      ([name, value]) => value !== before[name as keyof ExpenseBody],
    ),
  );
}
