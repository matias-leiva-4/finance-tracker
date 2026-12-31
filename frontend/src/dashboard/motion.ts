import tokens from "../../tokens/build/tokens.flat.json";

/** Motion tokens are written as "720ms"; GSAP wants seconds. */
type DurationToken = "duration.base" | "duration.numeral" | "duration.stagger";

function seconds(token: DurationToken): number {
  return Number.parseFloat(tokens.base[token]) / 1000;
}

/** The entrance timing from DESIGN.md §5. Durations come from the motion tokens where one exists. */
export const entrance = {
  // The skeleton gives way to the data. One sheet goes exactly as the other comes: two layers of glass at full
  // strength would flash.
  swap: { at: 0, duration: seconds("duration.base") },
  numeral: { at: 0, duration: seconds("duration.numeral") },
  rows: { at: 0.12, duration: 0.4, stagger: seconds("duration.stagger") },
  meters: { at: 0.18, duration: 0.6, stagger: seconds("duration.stagger") },
} as const;
