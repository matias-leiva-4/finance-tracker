import { readFileSync } from "node:fs";
import { getTransformedRoutes, isHandler } from "@vercel/routing-utils";
import type { Header, Rewrite, RouteWithSrc } from "@vercel/routing-utils";
import { describe, expect, it } from "vitest";

// Compiles the real vercel.json with Vercel's own route compiler, so the
// matching rules (strict trailing slashes included) are the ones Vercel uses.

interface Service {
  root: string;
  headers?: Header[];
}

interface VercelConfig {
  services: Record<string, Service>;
  rewrites: Rewrite[];
}

const config = JSON.parse(
  readFileSync(new URL("../../vercel.json", import.meta.url), "utf8"),
) as VercelConfig;

/** Compiled routes that match on `src`, in Vercel's order. */
function compile(
  props: Parameters<typeof getTransformedRoutes>[0],
): RouteWithSrc[] {
  const { routes, error } = getTransformedRoutes(props);
  if (error) throw new Error(`${error.code}: ${error.message}`);
  return (routes ?? []).filter(
    (route): route is RouteWithSrc => !isHandler(route),
  );
}

const rewriteRoutes = compile({ rewrites: config.rewrites });

/** The service the first matching top-level rewrite sends the path to. */
function serviceFor(path: string): string | undefined {
  for (const route of rewriteRoutes) {
    if (!new RegExp(route.src).test(path)) continue;
    const { destination } = route;
    return typeof destination === "object" ? destination.service : undefined;
  }
  return undefined;
}

/** Headers a service's own rules add to the path. */
function headersFor(service: string, path: string): Record<string, string> {
  const routes = compile({ headers: config.services[service].headers ?? [] });
  const added: Record<string, string> = {};
  for (const route of routes) {
    if (route.headers && new RegExp(route.src).test(path)) {
      Object.assign(added, route.headers);
    }
  }
  return added;
}

describe("vercel.json routing", () => {
  it.each([
    "/api/dashboard/",
    "/api/expenses/shortcut/",
    "/accounts/login/",
    "/admin/",
    "/admin/login/",
    "/static/tokens.css",
    "/static/admin/css/base.css",
    "/api",
    "/admin",
    "/accounts",
  ])("sends %s to django", (path) => {
    expect(serviceFor(path)).toBe("django");
  });

  it.each([
    "/",
    "/cualquier/ruta",
    "/apiary",
    "/static-page",
    "/assets/index.js",
  ])("sends %s to web", (path) => {
    expect(serviceFor(path)).toBe("web");
  });
});

describe("vercel.json security headers", () => {
  const expected = {
    "X-Frame-Options": "DENY",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "same-origin",
    "Cross-Origin-Opener-Policy": "same-origin",
  };

  it.each(["/", "/cualquier/ruta", "/assets/index.js"])(
    "adds them to web responses for %s",
    (path) => {
      expect(headersFor("web", path)).toMatchObject(expected);
    },
  );

  it("leaves Django's responses to Django", () => {
    expect(config.services.django.headers).toBeUndefined();
  });
});

describe("vercel.json caching", () => {
  // Vite puts a hash of the content in these names, so a file never changes under the same URL.
  it("lets browsers keep the hashed files for a year without asking again", () => {
    expect(headersFor("web", "/assets/index-CJG_z81G.js")).toHaveProperty(
      "Cache-Control",
      "public, max-age=31536000, immutable",
    );
  });

  it.each(["/", "/index.html", "/cualquier/ruta", "/assets", "/mis/assets/a"])(
    "leaves %s to Vercel's default, which asks every time",
    (path) => {
      expect(headersFor("web", path)).not.toHaveProperty("Cache-Control");
    },
  );
});
