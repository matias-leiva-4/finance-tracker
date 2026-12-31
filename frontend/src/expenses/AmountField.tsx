import { useLayoutEffect, useRef, useState, type ComponentProps } from "react";
import { editAmount, pastedAmount, withoutCents } from "./amount";

type AmountFieldProps = Omit<
  ComponentProps<"input">,
  "value" | "onChange" | "type"
> & {
  value: string;
  onChange: (value: string) => void;
};

/** Whole pesos: the phone's numeric keyboard, and the separators while typing. */
export function AmountField({ value, onChange, ...input }: AmountFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  // An object of its own for every edit: erasing a separator changes nothing but the cursor.
  const [edit, setEdit] = useState<{ cursor: number }>();
  useLayoutEffect(() => {
    if (edit) {
      inputRef.current?.setSelectionRange(edit.cursor, edit.cursor);
    }
  }, [edit]);

  function change(typed: string, cursor: number, isForward = false) {
    const next = editAmount(typed, cursor, isForward);
    onChange(next.text);
    setEdit(next);
  }

  return (
    <input
      {...input}
      ref={inputRef}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      value={value}
      onChange={({ target, nativeEvent }) => {
        const { inputType, data } = nativeEvent as InputEvent;
        const cursor = target.selectionStart ?? target.value.length;
        // Some keyboards write the cents after a dot. The field puts its own dots, so a typed one is a comma.
        const typed =
          data === "." && cursor === target.value.length
            ? `${target.value.slice(0, -1)},`
            : target.value;
        change(typed, cursor, inputType === "deleteContentForward");
      }}
      onBlur={() => {
        const pesos = withoutCents(value);
        if (pesos !== value) {
          onChange(pesos);
        }
      }}
      onPaste={(event) => {
        event.preventDefault();
        const { selectionStart, selectionEnd } = event.currentTarget;
        const digits = pastedAmount(event.clipboardData.getData("text"));
        const before = value.slice(0, selectionStart ?? 0) + digits;
        change(before + value.slice(selectionEnd ?? 0), before.length);
      }}
    />
  );
}
