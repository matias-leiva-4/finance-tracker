/// <reference types="node" />
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Read from disk: Vitest turns a `.module.css?raw` import into a CSS Modules proxy.
const sheetCss = readFileSync(
  join(import.meta.dirname, "CategorySheet.module.css"),
  "utf8",
);

// DESIGN.md §6: the dark glass is translucent enough that only text.primary and text.secondary keep AA over the
// brightest band. text.tertiary and text.link are never placed on it.
describe("text roles on the glass sheet", () => {
  it.each(["--color-text-tertiary", "--color-text-link"])(
    "CategorySheet.module.css never uses %s",
    (variable) => {
      expect(sheetCss).not.toContain(variable);
    },
  );
});
