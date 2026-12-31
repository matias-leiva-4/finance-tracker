import react from "@vitejs/plugin-react";
import type { HtmlTagDescriptor, Plugin } from "vite";
import { defineConfig } from "vitest/config";
import { bundleScript } from "./deploy/bundleScript.ts";

// Django serves these paths locally. Proxying keeps the session cookie same-origin.
const DJANGO_ORIGIN = "http://localhost:8000";
const djangoPaths = ["/api", "/accounts", "/admin", "/static"];

/**
 * Puts src/frame/firstFrame.ts into index.html as an inline script, so the first frame already has the waves
 * and the skeleton. Inline, because a file would arrive after that frame. Production only: the dev server adds
 * the styles from JavaScript, so there the script would find no tokens to measure or paint with.
 * Also asks for the two fonts at once: the browser would only find them after the styles.
 */
function firstFrame(): Plugin {
  return {
    name: "first-frame",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      async handler(_html, { bundle }) {
        const fonts = Object.keys(bundle ?? {}).filter((file) =>
          file.endsWith(".woff2"),
        );
        return [
          ...fonts.map((file): HtmlTagDescriptor => ({
            tag: "link",
            attrs: {
              rel: "preload",
              as: "font",
              type: "font/woff2",
              crossorigin: "",
              href: `/${file}`,
            },
            injectTo: "head",
          })),
          {
            tag: "script",
            children: await bundleScript("src/frame/firstFrame.ts", "iife"),
            injectTo: "body",
          },
        ];
      },
    },
  };
}

export default defineConfig({
  plugins: [react(), firstFrame()],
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
