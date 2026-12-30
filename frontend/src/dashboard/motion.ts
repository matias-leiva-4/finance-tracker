import tokens from "../../tokens/build/tokens.flat.json";

/** Motion tokens are written as "720ms"; GSAP wants seconds. */
type DurationToken = "duration.numeral" | "duration.stagger";

function seconds(token: DurationToken): number {
  return Number.parseFloat(tokens.base[token]) / 1000;
}

/** The entrance timing from DESIGN.md §5. Durations come from the motion tokens where one exists. */
export const entrance = {
  numeral: { at: 0, duration: seconds("duration.numeral") },
  rows: { at: 0.34, duration: 0.4, stagger: seconds("duration.stagger") },
  meters: { at: 0.4, duration: 0.6, stagger: seconds("duration.stagger") },
} as const;
