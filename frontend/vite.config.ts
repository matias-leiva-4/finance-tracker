import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { build, type Plugin } from "vite";
import { defineConfig } from "vitest/config";

// Django serves these paths locally. Proxying keeps the session cookie same-origin.
const DJANGO_ORIGIN = "http://localhost:8000";
const djangoPaths = ["/api", "/accounts", "/admin", "/static"];

/**
 * Writes src/glass/firstInk.ts into index.html as an inline script, so the first frame already has the ink
 * waves. Inline, because a file would arrive after that frame. Production only: the dev server adds the
 * styles from JavaScript, so there the script would find no tokens to measure or paint with.
 */
function firstInk(): Plugin {
  return {
    name: "first-ink",
    apply: "build",
    async transformIndexHtml() {
      const result = await build({
        configFile: false,
        publicDir: false,
        logLevel: "warn",
        build: {
          write: false,
          lib: {
            entry: fileURLToPath(
              new URL("./src/glass/firstInk.ts", import.meta.url),
            ),
            formats: ["iife"],
            name: "firstInk",
          },
        },
      });
      const [bundle] = Array.isArray(result) ? result : [result];
      if (!("output" in bundle)) {
        throw new Error("first-ink: expected a finished bundle");
      }
      return [
        { tag: "script", children: bundle.output[0].code, injectTo: "body" },
      ];
    },
  };
}

export default defineConfig({
  plugins: [react(), firstInk()],
  server: {
    proxy: Object.fromEntries(
      djangoPaths.map((path) => [path, { target: DJANGO_ORIGIN }]),
    ),
  },
  // The preview serves React like Vercel does (vercel.json). Without this header the login (Django sends it)
  // and the dashboard disagree, and WebKit pauses between them to change process.
  preview: { headers: { "Cross-Origin-Opener-Policy": "same-origin" } },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "app",
          include: ["src/**/*.test.{ts,tsx}"],
          environment: "jsdom",
          setupFiles: ["./src/test/setup.ts"],
        },
      },
      {
        // Deployment config checks run in plain Node, without the browser setup.
        test: {
          name: "deploy",
          include: ["deploy/**/*.test.ts"],
          environment: "node",
        },
      },
    ],
  },
});
