import { loadErrorText } from "../frame/loadErrorText";

type LoadErrorProps = {
  /** "h2" on a page that has a title of its own. */
  heading?: "h1" | "h2";
  onRetry: () => void;
  retrying: boolean;
};

/** Takes the sheet's place when the page could not load. Never shows an amount it does not have. */
export function LoadError({
  heading: Heading = "h1",
  onRetry,
  retrying,
}: LoadErrorProps) {
  return (
    <div className="load-error">
      <div role="alert" className="load-error-message">
        <Heading className="load-error-title">{loadErrorText.title}</Heading>
        <p className="load-error-body">{loadErrorText.body}</p>
      </div>
      {/* One button for both states: aria-disabled (not disabled) keeps it focused while the retry runs. */}
      <button
        type="button"
        className="frame-button"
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
