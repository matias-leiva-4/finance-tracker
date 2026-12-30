import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Django serves these paths locally. Proxying keeps the session cookie same-origin.
const DJANGO_ORIGIN = "http://localhost:8000";
const djangoPaths = ["/api", "/accounts", "/admin", "/static"];

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: Object.fromEntries(
      djangoPaths.map((path) => [path, { target: DJANGO_ORIGIN }]),
    ),
  },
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
