import { fileURLToPath } from "node:url";
import { build, type Rolldown } from "vite";

/** Bundles one source file into the text of one script: `iife` to inline in a page, `es` for a module file. */
export async function bundleScript(
  path: string,
  format: "iife" | "es",
  external: Rolldown.ExternalOption = [],
): Promise<string> {
  const result = await build({
    configFile: false,
    publicDir: false,
    logLevel: "warn",
    build: {
      write: false,
      lib: {
        entry: fileURLToPath(new URL(`../${path}`, import.meta.url)),
        formats: [format],
        name: "script",
      },
      rolldownOptions: { external },
    },
  });
  const [bundle] = Array.isArray(result) ? result : [result];
  if (!("output" in bundle)) {
    throw new Error(`${path}: expected a finished bundle`);
  }
  return bundle.output[0].code;
}
