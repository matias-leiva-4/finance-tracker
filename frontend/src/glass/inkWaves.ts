/** Which of the five wave colours (`--color-backdrop-wave-<tone>`) fills a wave. */
export type WaveTone = 1 | 2 | 3 | 4 | 5;

export type Wave = { tone: WaveTone; path: string };

export type SceneSize = {
  width: number;
  height: number;
  /** Where the waves start, from waterlineBehind(). */
  waterline: number;
};

/** Mean depth of each wave below the waterline, in px, with its shape. */
const WAVES = [
  { tone: 1, depth: 12, phase: 2.7, sway: 0.4 },
  { tone: 2, depth: 98, phase: 3.3, sway: 1.9 },
  { tone: 3, depth: 200, phase: 2.9, sway: 3.1 },
  { tone: 4, depth: 312, phase: 3.6, sway: 0.9 },
  { tone: 5, depth: 416, phase: 2.4, sway: 2.2 },
] as const;
/** A long page repeats the set. Past the last wave the ink stays calm, so on a phone one set is the scene. */
const SET_DEPTH = 860;

/** Points are this far apart; each pair is joined by a cubic with the exact slope at both ends. */
const STEP = 24;

/** The waves run past both sides of the page, so none of them ends in sight. */
const OVERSCAN = 72;

/** The waves start behind the month's card, this share of its width below its top: about a third down. */
const CARD_WATERLINE = 0.19;

/** The card's top on the phone and the login's column. On the Mac the card stands higher, beside the sidebar. */
const CARD_TOP = 56;

/**
 * Every page has the card, or the column it will take, in the same place, so the waves stay still from one to
 * the next. The card's height is not used: large text makes it grow.
 */
export function waterlineBehind(cardTop: number, cardWidth: number): number {
  return Math.round(Math.max(cardTop, CARD_TOP) + cardWidth * CARD_WATERLINE);
}

const round = (value: number) => Math.round(value * 100) / 100;

/**
 * The backdrop's geometry, back to front. Each wave is painted from its crest line to the bottom of the
 * scene, over the one before. Positions depend on the width and the waterline only: a page that grows gets
 * more waves at the bottom and never moves the ones already there.
 */
export function inkWaves({ width, height, waterline }: SceneSize): Wave[] {
  // About one and a quarter swells across a phone; longer and calmer ones on the Mac, never a ripple.
  const length = Math.min(Math.max(width * 0.8, 280), 860);
  const amplitude = Math.min(length * 0.12, 58);
  const waves: Wave[] = [];

  for (let set = 0; ; set++) {
    for (const { tone, depth, phase, sway } of WAVES) {
      const mean = waterline + set * SET_DEPTH + depth;
      // Written so that a height that is not a number ends the loop too.
      if (!(mean - amplitude * 1.4 <= height)) {
        return waves;
      }
      const main = (2 * Math.PI) / length;
      const slow = main * 0.43;
      const y = (x: number) =>
        mean +
        amplitude * Math.sin(main * x + phase + set) +
        amplitude * 0.4 * Math.sin(slow * x + sway);
      const slope = (x: number) =>
        amplitude * main * Math.cos(main * x + phase + set) +
        amplitude * 0.4 * slow * Math.cos(slow * x + sway);

      const left = -OVERSCAN;
      const right = width + OVERSCAN;
      let path = `M${left} ${round(y(left))}`;
      for (let x = left; x < right; x += STEP) {
        const end = Math.min(x + STEP, right);
        const third = (end - x) / 3;
        path +=
          `C${round(x + third)} ${round(y(x) + slope(x) * third)}` +
          ` ${round(end - third)} ${round(y(end) - slope(end) * third)}` +
          ` ${round(end)} ${round(y(end))}`;
      }
      waves.push({
        tone,
        path: `${path}L${right} ${height}L${left} ${height}Z`,
      });
    }
  }
}
