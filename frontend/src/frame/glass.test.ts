/// <reference types="node" />
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Read from disk: Vitest turns a `.module.css?raw` import into a CSS Modules proxy.
const read = (path: string) =>
  readFileSync(join(import.meta.dirname, path), "utf8");

const frame = read("frame.css");
const login = read("../../../expenses/static/expenses/login.css");
const styles = {
  "frame.css": frame,
  "loadError.css": read("loadError.css"),
  "login.css": login,
  "MonthHero.module.css": read("../dashboard/MonthHero.module.css"),
  "CategorySheet.module.css": read("../dashboard/CategorySheet.module.css"),
  "ExpenseDays.module.css": read("../expenses/ExpenseDays.module.css"),
  "ExpensesScreen.module.css": read("../expenses/ExpensesScreen.module.css"),
  "Notice.module.css": read("../notices/Notice.module.css"),
};
const everything = Object.values(styles).join("\n");

/** The declarations of the first rule with exactly this selector. */
const rule = (css: string, selector: string) =>
  css.split(`\n${selector} {`)[1]?.split("}")[0] ?? "";

describe("the one glass", () => {
  it("is written once, with the prefix older iPhones need", () => {
    const filters = [
      ...everything.matchAll(
        /(?:-webkit-)?backdrop-filter: (?!none)([^;{]+);/g,
      ),
    ];
    expect(filters.map(([line]) => line.split(":")[0])).toEqual([
      "-webkit-backdrop-filter",
      "backdrop-filter",
    ]);
    const [prefixed, plain] = filters.map(([, v]) => v.replace(/\s+/g, " "));
    expect(prefixed).toBe(plain);
    expect(plain).toContain("var(--glass-blur)");
  });

  it("is solid unless the browser can blur, and under reduced transparency", () => {
    expect(rule(frame, ".frame-glass")).toContain(
      "background: var(--glass-solid)",
    );
    const enhanced = frame.indexOf("@supports");
    expect(enhanced).toBeGreaterThan(0);
    expect(frame.indexOf("backdrop-filter: blur(")).toBeGreaterThan(enhanced);
    // Not `not (…: reduce)`: a browser that does not know the feature would then never get the glass.
    const reduced = frame
      .split("@media (prefers-reduced-transparency: reduce) {")[1]
      .slice(0, 300);
    expect(reduced).toContain("backdrop-filter: none");
    expect(reduced).toContain("background: var(--glass-solid)");
  });

  it.each([
    ["the login form", /class="login-sheet frame-glass"/],
    ["the login card", /class="login-card [^"]*frame-glass"/],
  ])("is what %s is made of", (_, markup) => {
    expect(read("../../../expenses/templates/registration/login.html")).toMatch(
      markup,
    );
  });

  // DESIGN.md §6: these two fall under 4.5:1 over the brightest wave.
  it.each(["--color-text-tertiary", "--color-text-link"])(
    "never carries %s",
    (variable) => {
      for (const name of [
        "frame.css",
        "MonthHero.module.css",
        "CategorySheet.module.css",
        "ExpenseDays.module.css",
        "ExpensesScreen.module.css",
        "Notice.module.css",
      ] as const) {
        expect(styles[name]).not.toContain(variable);
      }
      expect(rule(styles["loadError.css"], ".load-error-dash")).not.toContain(
        variable,
      );
    },
  );

  describe("the light on its border", () => {
    const light = rule(frame, "  .frame-glass::after");

    it("is written once, and stands still", () => {
      expect(everything.match(/conic-gradient\(/g)).toHaveLength(1);
      expect(light).toContain("conic-gradient(");
      expect(light).not.toMatch(/animation|transition/);
    });

    it("leaves a plain border where a browser cannot cut the light to one", () => {
      expect(rule(frame, ".frame-glass")).toContain("var(--shadow-rim)");
      const enhanced = frame.indexOf("@supports (mask-composite: exclude)");
      expect(enhanced).toBeGreaterThan(0);
      expect(frame.indexOf("conic-gradient(")).toBeGreaterThan(enhanced);
    });

    // A mask on the glass would become the root of its blur, which would then lose sight of the waves.
    it("never puts a mask on the glass itself", () => {
      const masked = [
        ...everything.matchAll(/([^{}]+)\{[^{}]*\bmask\b[^{}]*:/g),
      ];
      expect(masked.map(([, selector]) => selector.trim())).toEqual([
        ".frame-glass::after",
      ]);
    });
  });

  it("takes every colour from the tokens", () => {
    const code = everything.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(code).not.toMatch(
      /#[0-9a-f]{3,8}\b(?=[^{}]*;)|\b(rgb|hsl|oklch)\(/i,
    );
  });
});
