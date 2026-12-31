/*
 * Asks for the dashboard's files while the card plays, so they are in the cache when the page changes. Their
 * names come from the page the login already received. A page that is something else asks for nothing.
 */

const FILES = 'script[type="module"][src], link[rel="stylesheet"][href], link[rel="preload"][as="font"][href]';

/** @param {Response} response What Django's redirect led to. */
export async function preloadAssets(response) {
  const site = window.location.origin;
  if (new URL(response.url).origin !== site) {
    return;
  }
  const page = new DOMParser().parseFromString(await response.text(), "text/html");
  for (const file of page.querySelectorAll(FILES)) {
    const url = new URL(file.getAttribute("src") ?? file.getAttribute("href"), response.url);
    if (url.origin !== site || !url.pathname.startsWith("/assets/")) {
      continue;
    }
    const link = document.createElement("link");
    if (file.localName === "script") {
      link.rel = "modulepreload";
    } else {
      link.rel = "preload";
      link.setAttribute("as", file.rel === "stylesheet" ? "style" : "font");
    }
    // Vite asks for all of them this way; a different mode would download them twice.
    link.crossOrigin = "anonymous";
    link.href = url.href;
    document.head.append(link);
  }
}
