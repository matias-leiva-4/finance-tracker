import { TimeLimitError } from "./errors";

/** Rejects when `call` takes longer than `ms`, and drops its request, also when `cancelled` says so. */
export async function withLimit<T>(
  ms: number,
  call: (signal: AbortSignal) => Promise<T>,
  cancelled?: AbortSignal,
): Promise<T> {
  if (ms <= 0) {
    throw new TimeLimitError();
  }
  let isLate = false;
  const abort = new AbortController();
  const cancel = () => abort.abort();
  cancelled?.addEventListener("abort", cancel);
  const timer = setTimeout(() => {
    isLate = true;
    abort.abort();
  }, ms);
  try {
    return await call(abort.signal);
  } catch (error) {
    throw isLate ? new TimeLimitError() : error;
  } finally {
    clearTimeout(timer);
    cancelled?.removeEventListener("abort", cancel);
  }
}
