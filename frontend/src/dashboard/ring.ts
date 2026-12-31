import { RING_RADIUS } from "../frame/ringShape";

/** The colour of a segment and of its rows: `--color-chart-<tone>`. */
export type Tone = "1" | "2" | "3" | "4" | "5" | "6" | "none";

/** In the ring's own units (ringShape.ts), clockwise from the top. */
export type Segment = { tone: Tone; start: number; length: number };

type Row = { category: string | null; total: number };

export const RING_LENGTH = 2 * Math.PI * RING_RADIUS;
export const RING_GAP = 3;

/** Short enough to be a sliver, long enough to be seen. */
const MIN_LENGTH = 6;
const MAX_SEGMENTS = 6;

/** Shares the room out in proportion, except that nobody gets less than the minimum: the others pay for it. */
function lengthsOf(totals: number[], room: number): number[] {
  const isTiny = totals.map(() => false);
  for (;;) {
    const spare = room - isTiny.filter(Boolean).length * MIN_LENGTH;
    const sum = totals.reduce((s, t, i) => (isTiny[i] ? s : s + t), 0);
    const lengths = totals.map((total, i) =>
      isTiny[i] ? MIN_LENGTH : (total / sum) * spare,
    );
    const next = lengths.findIndex((length) => length < MIN_LENGTH);
    if (next === -1) {
      return lengths;
    }
    isTiny[next] = true;
  }
}

/**
 * The month as a ring. `rows` come ranked from the API. Past six, the smallest join in one last segment ("Otras"),
 * in the ring only: their rows keep their names and take its tone. "Sin categoría" is grey, unless it joined.
 */
export function ringOf(rows: readonly Row[]): {
  segments: Segment[];
  /** One for each row. */
  tones: Tone[];
} {
  const alone = rows.length > MAX_SEGMENTS ? MAX_SEGMENTS - 1 : rows.length;
  let named = 0;
  const tones = rows.map(({ category }, index): Tone => {
    if (index >= alone) {
      return "6";
    }
    return category === null ? "none" : (String(++named) as Tone);
  });

  const parts = rows
    .slice(0, alone)
    .map(({ total }, index) => ({ tone: tones[index], total }));
  if (alone < rows.length) {
    const rest = rows.slice(alone).reduce((sum, { total }) => sum + total, 0);
    parts.push({ tone: "6", total: rest });
  }

  const drawn = parts.filter(({ total }) => total > 0);
  const gap = drawn.length > 1 ? RING_GAP : 0;
  const lengths = lengthsOf(
    drawn.map(({ total }) => total),
    RING_LENGTH - drawn.length * gap,
  );
  let start = gap / 2;
  const segments = drawn.map(({ tone }, index) => {
    const segment = { tone, start, length: lengths[index] };
    start += lengths[index] + gap;
    return segment;
  });
  return { segments, tones };
}
