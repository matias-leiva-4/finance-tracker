/**
 * While a deletion is on its way, nobody can tell if a summary that arrives still counts the expense. So the
 * summary is not asked for until the deletion has its answer: the one on the screen is from before it.
 */
const onTheirWay = new Set<Promise<void>>();

/** Call it when the deletion is sent, and what it returns when its result is on the screen. */
export function holdSummary(): () => void {
  let release = () => {};
  const deletion = new Promise<void>((resolve) => {
    release = resolve;
  });
  onTheirWay.add(deletion);
  return () => {
    onTheirWay.delete(deletion);
    release();
  };
}

/** Done when no deletion is on its way. */
export async function deletionsSettled(): Promise<void> {
  while (onTheirWay.size > 0) {
    await Promise.all(onTheirWay);
  }
}
