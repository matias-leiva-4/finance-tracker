import { beforeEach, describe, expect, it } from "vitest";
// @ts-expect-error -- Django serves this file as it is: plain JavaScript, without type declarations.
import { preloadAssets } from "../../../expenses/static/expenses/preload.js";

const page = (html: string, url = `${window.location.origin}/`) =>
  Object.defineProperty(new Response(html), "url", { value: url });

const links = () =>
  Array.from(
    document.head.querySelectorAll("link"),
    (link) =>
      `${link.rel} ${link.getAttribute("as") ?? "-"} ${link.getAttribute("href")} ${link.crossOrigin}`,
  );

beforeEach(() => {
  document.head.replaceChildren();
});

describe("preloading the dashboard while the card plays", () => {
  it("asks for the page's script, styles and fonts", async () => {
    await preloadAssets(
      page(`<head>
        <script type="module" crossorigin src="/assets/index-1.js"></script>
        <link rel="stylesheet" crossorigin href="/assets/index-1.css">
        <link rel="preload" as="font" crossorigin href="/assets/bebas.woff2">
      </head>`),
    );

    const origin = window.location.origin;
    expect(links()).toEqual([
      `modulepreload - ${origin}/assets/index-1.js anonymous`,
      `preload style ${origin}/assets/index-1.css anonymous`,
      `preload font ${origin}/assets/bebas.woff2 anonymous`,
    ]);
  });

  it("only takes this site's /assets/ files", async () => {
    await preloadAssets(
      page(`<head>
        <script type="module" src="https://evil.example/assets/a.js"></script>
        <script type="module" src="//evil.example/assets/a.js"></script>
        <script type="module" src="/static/a.js"></script>
        <script type="module" src="/assets/../admin/a.js"></script>
        <script type="module" src="data:text/javascript,1"></script>
        <link rel="stylesheet" href="javascript:1">
      </head>`),
    );
    await preloadAssets(
      page(
        '<script type="module" src="/assets/a.js"></script>',
        "https://evil.example/",
      ),
    );

    expect(links()).toEqual([]);
  });

  it("does nothing with a page that is something else", async () => {
    await preloadAssets(page(""));
    await preloadAssets(page('{"detail": "no"}'));

    expect(links()).toEqual([]);
  });
});
