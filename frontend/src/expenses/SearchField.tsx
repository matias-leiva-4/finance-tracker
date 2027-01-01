import { useRef } from "react";
import { navigationIcons } from "../frame/navigationIcons";
import { LineIcon } from "../icons/LineIcon";

type SearchFieldProps = {
  value: string;
  onChange: (value: string) => void;
};

/** Searches as the person types: there is nothing to send. Must match expensesSkeletonHtml(). */
export function SearchField({ value, onChange }: SearchFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <form
      role="search"
      className="frame-search frame-glass"
      data-frame="search"
      onSubmit={(event) => {
        event.preventDefault();
        // Enter has nothing left to do but put the phone's keyboard away.
        inputRef.current?.blur();
      }}
    >
      <LineIcon path={navigationIcons.search} />
      <input
        ref={inputRef}
        type="search"
        className="frame-search-input"
        aria-label="Buscar comercio"
        placeholder="Buscar comercio"
        autoComplete="off"
        enterKeyHint="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {value !== "" && (
        <button
          type="button"
          className="frame-search-clear"
          aria-label="Borrar búsqueda"
          onClick={() => {
            onChange("");
            inputRef.current?.focus();
          }}
        >
          <LineIcon path={navigationIcons.clear} />
        </button>
      )}
    </form>
  );
}
