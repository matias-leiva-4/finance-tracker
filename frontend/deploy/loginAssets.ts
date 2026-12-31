import { readFileSync } from "node:fs";
import ts from "typescript";
import { bundleScript } from "./bundleScript.ts";

// Django's login page cannot read frontend/node_modules or TypeScript, so expenses/static/expenses/ holds
// copies of what it shares with the React app. This list is their only definition: `npm run sync:login`
// writes them, and loginAssets.test.ts fails when a committed copy is out of date.

const read = (path: string) =>
  readFileSync(new URL(`../${path}`, import.meta.url));

/** The wave geometry as a plain browser module: same code, types removed. */
function inkWavesModule(): Buffer {
  const { outputText } = ts.transpileModule(
    read("src/glass/inkWaves.ts").toString("utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.ESNext,
        target: ts.ScriptTarget.ES2022,
      },
    },
  );
  return Buffer.from(
    "// Generated from frontend/src/glass/inkWaves.ts by `npm run sync:login`. Do not edit by hand.\n" +
      outputText,
  );
}

/** The skeleton behind the card. It shares inkWaves.js with the page's backdrop. */
async function skeletonModule(): Promise<Buffer> {
  const code = await bundleScript(
    "src/frame/loginSkeleton.ts",
    "es",
    /\/inkWaves$/,
  );
  return Buffer.from(
    "// Generated from frontend/src/frame/loginSkeleton.ts by `npm run sync:login`. Do not edit by hand.\n" +
      code.replace(/(from\s*)(["'])[^"']*\/inkWaves\2/, '$1"./inkWaves.js"'),
  );
}

export type LoginAsset = {
  target: URL;
  content: () => Buffer | Promise<Buffer>;
};

const asset = (name: string, content: LoginAsset["content"]): LoginAsset => ({
  target: new URL(`../../expenses/static/expenses/${name}`, import.meta.url),
  content,
});

export const loginAssets: LoginAsset[] = [
  asset("inkWaves.js", inkWavesModule),
  asset("skeleton.js", skeletonModule),
  asset("frame.css", () => read("src/frame/frame.css")),
  asset("vendor/gsap.min.js", () => read("node_modules/gsap/dist/gsap.min.js")),
  asset("fonts/bebas-neue-latin-400-normal.woff2", () =>
    read(
      "node_modules/@fontsource/bebas-neue/files/bebas-neue-latin-400-normal.woff2",
    ),
  ),
  asset("fonts/OFL-BebasNeue.txt", () =>
    read("node_modules/@fontsource/bebas-neue/LICENSE"),
  ),
  asset("fonts/montserrat-latin-wght-normal.woff2", () =>
    read(
      "node_modules/@fontsource-variable/montserrat/files/montserrat-latin-wght-normal.woff2",
    ),
  ),
  asset("fonts/OFL.txt", () =>
    read("node_modules/@fontsource-variable/montserrat/LICENSE"),
  ),
];
