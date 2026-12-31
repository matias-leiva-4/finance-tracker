import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loginAssets } from "./loginAssets.ts";

// A new GSAP version, or a change to the waves, must reach Django's login page in the same commit.
describe("files the Django login page shares with the React app", () => {
  it.each(
    loginAssets.map((asset) => [
      asset.target.pathname.split("/").at(-1),
      asset,
    ]),
  )("%s matches its source (if not, run `npm run sync:login`)", (_, asset) => {
    const { target, content } = asset as (typeof loginAssets)[number];

    expect(existsSync(target)).toBe(true);
    expect(readFileSync(target).equals(content())).toBe(true);
  });

  // The waves hang from the hero's bottom on both pages, so a second copy of its height could move them.
  it.each([
    "src/dashboard/MonthHero.module.css",
    "src/glass/firstInk.ts",
    "../expenses/static/expenses/login.css",
  ])("%s takes the hero's height from frame.css", (path) => {
    const source = readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

    expect(source).toContain("var(--hero-height)");
    expect(source).not.toMatch(/calc\([^;]*--typography-numeral/);
  });

  it("serves the GSAP version the frontend has installed, with its licence notice", () => {
    const { version } = JSON.parse(
      readFileSync(
        new URL("../node_modules/gsap/package.json", import.meta.url),
        "utf8",
      ),
    ) as { version: string };
    const served = readFileSync(
      new URL(
        "../../expenses/static/expenses/vendor/gsap.min.js",
        import.meta.url,
      ),
      "utf8",
    );

    expect(served).toContain(`GSAP ${version}\n`);
    expect(served).toContain("https://gsap.com/standard-license");
  });
});
