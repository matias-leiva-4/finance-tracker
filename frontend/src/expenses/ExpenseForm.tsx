import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { apiClient } from "../api/client";
import { ApiError } from "../api/errors";
import { refreshExpenses, RefusedError, send } from "../api/send";
import { useCategories } from "../api/useCategories";
import type { Expense } from "../api/useExpenseList";
import { UNCATEGORIZED } from "../dashboard/uncategorized";
import { navigationIcons } from "../frame/navigationIcons";
import { LineIcon } from "../icons/LineIcon";
import { AmountField } from "./AmountField";
import styles from "./ExpenseForm.module.css";
import {
  AUTOMATIC,
  changesOf,
  NONE,
  valuesOf,
  type ExpenseBody,
  type ExpenseValues,
} from "./expenseValues";
import { useVisibleArea } from "./useVisibleArea";

const sources: Record<Expense["source"], string> = {
  shortcut: "Registrado con el atajo del iPhone",
  email: "Registrado desde un correo",
  manual: "Agregado a mano",
};

const save = (expense: Expense | null, body: ExpenseBody): Promise<Expense> =>
  // The schema asks for the read-only fields too, and does not know that null gets a message.
  send((signal) =>
    expense
      ? apiClient.PATCH("/api/expenses/{id}/", {
          params: { path: { id: expense.id } },
          body: body as Expense,
          signal,
        })
      : apiClient.POST("/api/expenses/", { body: body as Expense, signal }),
  );

type FieldProps = {
  id: string;
  label: string;
  errors: string[] | undefined;
  children: ReactNode;
};

const FieldError = ({ id, errors }: { id: string; errors: string[] }) => (
  <p id={id} role="alert" className={styles.error}>
    {errors.join(" ")}
  </p>
);

function Field({ id, label, errors, children }: FieldProps) {
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      {children}
      {errors && <FieldError id={`${id}-error`} errors={errors} />}
    </div>
  );
}

type ExpenseFormProps = {
  /** Null for a new one. */
  expense: Expense | null;
  onClose: () => void;
  onDelete: (expense: Expense) => void;
  /** What must end before an expense that existed is sent. */
  beforeSave: (id: number) => Promise<void>;
  /** An expense that existed was saved, or may have been. */
  onSaved: (id: number) => void;
  /** An expense that existed got another category. */
  onNewCategory: (expense: Expense, category: string) => void;
};

/** Adds an expense, or edits one, over the page. */
export function ExpenseForm({
  expense,
  onClose,
  onDelete,
  beforeSave,
  onSaved,
  onNewCategory,
}: ExpenseFormProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const stayRef = useRef<HTMLButtonElement>(null);
  const id = useId();
  const queryClient = useQueryClient();
  const categories = useCategories();
  const [initial] = useState(() => valuesOf(expense));
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<RefusedError["fields"]>({});
  const [isAsking, setAsking] = useState(false);
  const isSaving = useRef(false);
  useVisibleArea(dialogRef);

  useLayoutEffect(() => {
    const dialog = dialogRef.current!;
    dialog.showModal();
    // Closed before it goes, so the browser gives the focus back to what opened it.
    return () => dialog.close();
  }, []);

  const saving = useMutation({
    mutationFn: async (body: ExpenseBody) => {
      if (expense) {
        await beforeSave(expense.id);
      }
      const saved = await save(expense, body);
      await refreshExpenses(queryClient);
      return saved;
    },
    onSuccess: (saved, body) => {
      onClose();
      if (expense) {
        onSaved(expense.id);
      }
      if (expense && body.category_id && saved.category) {
        onNewCategory(saved, saved.category.name);
      }
    },
    onError: (error) => {
      if (expense && !(error instanceof RefusedError)) {
        onSaved(expense.id);
      }
      setErrors(error instanceof RefusedError ? error.fields : {});
      if (error instanceof ApiError && error.status === 404) {
        void refreshExpenses(queryClient);
      }
    },
    onSettled: () => {
      isSaving.current = false;
    },
  });
  const isGone =
    saving.error instanceof ApiError && saving.error.status === 404;
  const isRefused = saving.error instanceof RefusedError;

  // The first field with an error, in the order they are read.
  useEffect(() => {
    formRef.current
      ?.querySelector<HTMLElement>('[aria-invalid="true"]')
      ?.focus();
  }, [saving.error]);
  useEffect(() => {
    if (isAsking) {
      stayRef.current?.focus();
    }
  }, [isAsking]);

  function change(field: keyof ExpenseValues, name: string, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
    setAsking(false);
  }

  function submit() {
    // Two presses can come before the first one is drawn.
    if (isSaving.current || isGone) {
      return;
    }
    const body = changesOf(values, initial, expense === null);
    if (Object.keys(body).length === 0) {
      onClose();
      return;
    }
    setAsking(false);
    isSaving.current = true;
    saving.mutate(body);
  }

  const hasChanges = Object.keys(initial).some(
    (key) =>
      values[key as keyof ExpenseValues] !==
      initial[key as keyof ExpenseValues],
  );

  function leave() {
    if (saving.isPending) {
      return;
    }
    if (hasChanges && !isGone) {
      setAsking(true);
      stayRef.current?.focus();
    } else {
      onClose();
    }
  }

  /** What every field needs. `name` is the API's. */
  const field = (name: string) => ({
    id: `${id}-${name}`,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${id}-${name}-error` : undefined,
  });

  const options = categories.data ?? [];
  const current = expense?.category;

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={`${id}-title`}
      onKeyDown={(event) => {
        // Taken here: a browser may close the dialog at a second Escape without asking.
        if (event.key === "Escape") {
          event.preventDefault();
          leave();
        }
      }}
      onCancel={(event) => {
        event.preventDefault();
        leave();
      }}
    >
      <form
        ref={formRef}
        className={`${styles.form} frame-glass`}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <h2 id={`${id}-title`} className={styles.title}>
          {expense ? "Editar gasto" : "Agregar gasto"}
        </h2>
        <Field id={field("amount").id} label="Monto" errors={errors.amount}>
          <AmountField
            {...field("amount")}
            className={styles.input}
            value={values.amount}
            onChange={(value) => change("amount", "amount", value)}
          />
        </Field>
        <Field
          id={field("merchant").id}
          label="Comercio"
          errors={errors.merchant}
        >
          <input
            {...field("merchant")}
            className={styles.input}
            type="text"
            autoComplete="off"
            value={values.merchant}
            onChange={({ target }) =>
              change("merchant", "merchant", target.value)
            }
          />
        </Field>
        <div className={styles.moment}>
          {(["day", "time"] as const).map((part) => (
            <div key={part} className={styles.field}>
              <label htmlFor={`${id}-${part}`}>
                {part === "day" ? "Fecha" : "Hora"}
              </label>
              <input
                {...field("occurred_at")}
                id={`${id}-${part}`}
                className={styles.input}
                type={part === "day" ? "date" : "time"}
                value={values[part]}
                onChange={({ target }) =>
                  change(part, "occurred_at", target.value)
                }
              />
            </div>
          ))}
          {errors.occurred_at && (
            <FieldError
              id={`${id}-occurred_at-error`}
              errors={errors.occurred_at}
            />
          )}
        </div>
        <Field
          id={field("category_id").id}
          label="Categoría"
          errors={errors.category_id}
        >
          <span className={styles.select}>
            <select
              {...field("category_id")}
              className={styles.input}
              value={values.category}
              onChange={({ target }) =>
                change("category", "category_id", target.value)
              }
            >
              {expense ? (
                <option value={NONE}>{UNCATEGORIZED}</option>
              ) : (
                <option value={AUTOMATIC}>Automática</option>
              )}
              {current &&
                !options.some((option) => option.id === current.id) && (
                  <option value={current.id}>{current.name}</option>
                )}
              {options.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name}
                </option>
              ))}
            </select>
            <LineIcon path={navigationIcons.choose} />
          </span>
        </Field>
        {categories.isError && (
          <div className={styles.note}>
            <p role="status">No pudimos cargar las categorías.</p>
            <button
              type="button"
              className="frame-button"
              onClick={() => void categories.refetch()}
            >
              Cargar categorías
            </button>
          </div>
        )}
        {expense && (
          <div className={styles.note}>
            <p>{sources[expense.source]}</p>
            {!isGone && (
              <button
                type="button"
                className="frame-button"
                aria-disabled={saving.isPending}
                onClick={() => {
                  if (!saving.isPending) {
                    onDelete(expense);
                    onClose();
                  }
                }}
              >
                Borrar gasto
              </button>
            )}
          </div>
        )}

        {saving.isError && !isRefused && (
          <p role="alert" className={styles.error}>
            {isGone
              ? "Este gasto ya no existe. Se borró en otro lugar."
              : "No pudimos guardar el gasto. Revisa tu conexión e intenta de nuevo."}
          </p>
        )}
        {isAsking && (
          <p role="alert" className={styles.question}>
            ¿Descartar lo que escribiste?
          </p>
        )}
        <div className={styles.actions}>
          {isGone ? (
            <button type="button" className="frame-button" onClick={onClose}>
              Volver a la lista
            </button>
          ) : isAsking ? (
            <>
              <button
                key="discard"
                type="button"
                className="frame-button"
                onClick={onClose}
              >
                Descartar
              </button>
              <button
                key="stay"
                ref={stayRef}
                type="button"
                className={styles.primary}
                onClick={() => {
                  setAsking(false);
                  formRef.current?.querySelector("input")?.focus();
                }}
              >
                Seguir editando
              </button>
            </>
          ) : (
            <>
              <button
                key="cancel"
                type="button"
                className="frame-button"
                aria-disabled={saving.isPending}
                onClick={leave}
              >
                Cancelar
              </button>
              <button
                key="save"
                type="submit"
                className={styles.primary}
                aria-disabled={saving.isPending}
              >
                {saving.isPending
                  ? "Guardando…"
                  : saving.isError && !isRefused
                    ? "Reintentar"
                    : "Guardar"}
              </button>
            </>
          )}
        </div>
      </form>
    </dialog>
  );
}
