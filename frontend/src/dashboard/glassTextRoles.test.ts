/// <reference types="node" />
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Read from disk: Vitest turns a `.module.css?raw` import into a CSS Modules proxy.
const read = (path: string) =>
  readFileSync(join(import.meta.dirname, path), "utf8");

/** The rows' own styles, and the shared file without the month label, which stands above the sheet. */
const sheetCss =
  read("CategorySheet.module.css") +
  read("../frame/frame.css").replace(/\.frame-label \{[^}]*\}/, "");

// DESIGN.md §6: over the brightest wave seen through the dark sheet, text.tertiary falls to 3.61:1 and text.link
// keeps only 4.80:1. Neither is placed on the sheet.
describe("text roles on the glass sheet", () => {
  it.each(["--color-text-tertiary", "--color-text-link"])(
    "the sheet never uses %s",
    (variable) => {
      expect(sheetCss).not.toContain(variable);
    },
  );
});
