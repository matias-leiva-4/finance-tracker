import styles from "./LoadError.module.css";

type LoadErrorProps = {
  onRetry: () => void;
  retrying: boolean;
};

/** Takes the hero's place when the month could not load. Never shows an amount it does not have. */
export function LoadError({ onRetry, retrying }: LoadErrorProps) {
  return (
    <div className={styles.error}>
      <div role="alert" className={styles.message}>
        <h1 className={styles.title}>No pudimos cargar tus gastos</h1>
        <p className={styles.body}>Revisa tu conexión e intenta de nuevo.</p>
      </div>
      {/* One button for both states: aria-disabled (not disabled) keeps it focused while the retry runs. */}
      <button
        type="button"
        className={styles.retry}
        aria-disabled={retrying}
        onClick={() => {
          if (!retrying) {
            onRetry();
          }
        }}
      >
        {retrying ? "Reintentando…" : "Reintentar"}
      </button>
    </div>
  );
}
