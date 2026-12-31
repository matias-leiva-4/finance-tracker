import { useEffect, useRef, useState } from "react";
import styles from "./NoticeBar.module.css";
import { useCountdown } from "./useCountdown";
import type { Notice } from "./useNotices";

const DELETION_MS = 6_000;
const MESSAGE_MS = 8_000;

/** Between what has the focus and the notice. */
const CLEARANCE = 8;

type Actions = {
  onUndo: () => void;
  onAccept: (question: Notice & { kind: "question" }) => void;
};

function contentOf(notice: Notice, { onUndo, onAccept }: Actions) {
  switch (notice.kind) {
    case "message":
      return { text: notice.text, isError: notice.isError };
    case "deletion":
      return { text: "Gasto borrado", action: "Deshacer", onAction: onUndo };
    case "question":
      return notice.state === "failed"
        ? {
            text: "No pudimos guardarlo. Intenta de nuevo.",
            isError: true,
            action: "Usar siempre",
            onAction: () => onAccept(notice),
          }
        : {
            text: `¿Usar ${notice.category} siempre para ${notice.expense.merchant}?`,
            action: "Usar siempre",
            isBusy: notice.state === "sending",
            onAction: () => onAccept(notice),
          };
  }
}

type CardProps = Actions & {
  notice: Notice;
  isHeld: boolean;
  onEnd: () => void;
};

function Card({ notice, isHeld, onEnd, ...actions }: CardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const pointerAt = useRef<string>(undefined);
  const [hasPointer, setPointer] = useState(false);
  const [hasFocus, setFocus] = useState(false);
  const { text, isError, action, isBusy, onAction } = contentOf(
    notice,
    actions,
  );
  useCountdown(
    notice.kind === "deletion" ? DELETION_MS : MESSAGE_MS,
    isHeld || hasPointer || hasFocus || isBusy === true,
    onEnd,
  );

  // What has the focus is never left behind the notice.
  useEffect(() => {
    const reveal = () => {
      const focused = document.activeElement;
      if (!focused?.closest("main") || focused.matches("main")) {
        return;
      }
      const { top } = cardRef.current!.getBoundingClientRect();
      const hidden = focused.getBoundingClientRect().bottom + CLEARANCE - top;
      if (hidden > 0) {
        window.scrollBy(0, hidden);
      }
    };
    reveal();
    document.addEventListener("focusin", reveal);
    return () => document.removeEventListener("focusin", reveal);
  }, []);

  return (
    <div
      ref={cardRef}
      className={`${styles.notice} frame-glass`}
      onPointerMove={({ clientX, clientY }) => {
        // The notice may appear under a mouse at rest, which must not hold it for ever. Chrome reports that as
        // a move too, to the place where it already was.
        const at = `${clientX} ${clientY}`;
        pointerAt.current ??= at;
        if (pointerAt.current !== at) {
          setPointer(true);
        }
      }}
      onPointerLeave={() => setPointer(false)}
      onFocus={() => setFocus(true)}
      onBlur={() => setFocus(false)}
    >
      <p className={styles.text} role={isError ? "alert" : undefined}>
        {text}
      </p>
      {action && (
        <button
          type="button"
          className="frame-button"
          aria-disabled={isBusy}
          onClick={() => {
            if (!isBusy) {
              onAction();
            }
          }}
        >
          {action}
        </button>
      )}
    </div>
  );
}

type NoticeBarProps = Actions & {
  notice: Notice | null;
  /** Something covers the notice: its time does not run. */
  isHeld: boolean;
  onEnd: () => void;
};

/** One short message on the glass, above the bar. It is announced, does not take the focus, and leaves by itself. */
export function NoticeBar({ notice, ...rest }: NoticeBarProps) {
  return (
    // Always in the page: what appears together with its live region may not be announced.
    <div className={styles.place} role="status">
      {notice && <Card key={notice.key} notice={notice} {...rest} />}
    </div>
  );
}
