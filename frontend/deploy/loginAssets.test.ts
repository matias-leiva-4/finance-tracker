import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contactlessWaves } from "../src/frame/contactless.ts";
import { loginAssets } from "./loginAssets.ts";

const read = (path: string) =>
  readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

// A new GSAP version, or a change to the waves, must reach Django's login page in the same commit.
describe("files the Django login page shares with the React app", () => {
  it.each(
    loginAssets.map((asset) => [
      asset.target.pathname.split("/").at(-1),
      asset,
    ]),
  )(
    "%s matches its source (if not, run `npm run sync:login`)",
    async (_, asset) => {
      const { target, content } = asset as (typeof loginAssets)[number];

      expect(existsSync(target)).toBe(true);
      expect(readFileSync(target).equals(await content())).toBe(true);
    },
  );

  // The login card settles into the month card's place, so both must be the same box with the same mark.
  it.each([
    ["src/dashboard/MonthHero.tsx", 'className="frame-hero frame-glass"'],
    ["src/frame/skeleton.ts", 'class="frame-hero frame-glass"'],
    [
      "../expenses/templates/registration/login.html",
      'class="login-card frame-hero frame-glass"',
    ],
  ])("%s takes the card's shape from frame.css", (path, use) => {
    expect(read(path)).toContain(use);
  });

  it("writes the card's proportion once", () => {
    const styles = [
      "src/frame/frame.css",
      "src/dashboard/MonthHero.module.css",
      "../expenses/static/expenses/login.css",
    ].map(read);

    expect(styles.join("").match(/aspect-ratio:/g)).toHaveLength(1);
  });

  it("draws the same contactless mark on the login card", () => {
    const template = read("../expenses/templates/registration/login.html");
    const waves = [
      ...template.matchAll(/<path data-login-card-wave d="([^"]+)"/g),
    ];
    expect(waves.map(([, path]) => path)).toEqual(contactlessWaves);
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
