import { loadErrorText } from "../frame/loadErrorText";

type LoadErrorProps = {
  onRetry: () => void;
  retrying: boolean;
};

/** Takes the sheet's place when the month could not load. Never shows an amount it does not have. */
export function LoadError({ onRetry, retrying }: LoadErrorProps) {
  return (
    <div className="load-error">
      <div role="alert" className="load-error-message">
        <h1 className="load-error-title">{loadErrorText.title}</h1>
        <p className="load-error-body">{loadErrorText.body}</p>
      </div>
      {/* One button for both states: aria-disabled (not disabled) keeps it focused while the retry runs. */}
      <button
        type="button"
        className="load-error-retry"
        aria-disabled={retrying}
        onClick={() => {
          if (!retrying) {
            onRetry();
          }
        }}
      >
        {retrying ? "Reintentando…" : loadErrorText.retry}
      </button>
    </div>
  );
}
