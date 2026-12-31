/*
 * The very first frame: the ink waves and the loading skeleton, before React has loaded. vite.config.ts bundles
 * this file into a small inline script at the end of index.html's body (production build only). It draws inside
 * #root, so React's first commit replaces it with the same picture in the same place. If React never comes, it
 * says so and offers to load the page again.
 */
import { monthName } from "../dashboard/monthName";
import { inkWaves } from "../glass/inkWaves";
import { framePart, measureScene } from "../glass/measureScene";
import { paintGlass } from "../glass/paintGlass";
import { loadErrorText } from "./loadErrorText";
import { skeletonHtml } from "./skeleton";

/** A slow phone network needs under 2 s. A script that still arrives after this takes the page over anyway. */
const LIMIT_MS = 15_000;

const page = document.createElement("div");
page.className = "frame-page";
const month = monthName(new Date());

/** The waves behind, and the glass of the sheet if there is one. */
function draw() {
  const scene = measureScene(page);
  if (!scene) {
    return;
  }
  page.querySelector("svg")?.remove();
  page.insertAdjacentHTML(
    "afterbegin",
    `<svg class="frame-backdrop" style="position:absolute" aria-hidden="true" width="${scene.width}" height="${scene.height}">` +
      inkWaves(scene)
        .map(
          ({ tone, path }) =>
            `<path d="${path}" style="fill:var(--color-backdrop-wave-${tone})"/>`,
        )
        .join("") +
      "</svg>",
  );
  const sheet = framePart(page, "sheet");
  const lens = framePart<HTMLCanvasElement>(page, "lens");
  if (sheet && lens) {
    paintGlass(sheet, lens, scene.sheet, scene);
  }
}

/**
 * The same screen as React's error state (MonthHero.tsx, LoadError.tsx). Once React has taken over, `page` is no
 * longer in the document and this changes nothing.
 */
function showError() {
  stop();
  const { title, body, retry } = loadErrorText;
  page.innerHTML =
    '<main class="frame-screen">' +
    '<div class="frame-hero" data-frame="hero"><div class="frame-heading">' +
    `<span class="frame-label">Gastado en ${month}</span>` +
    '<span class="load-error-dash" aria-hidden="true">—</span></div></div>' +
    '<div class="load-error"><div role="alert" class="load-error-message">' +
    `<h1 class="load-error-title">${title}</h1><p class="load-error-body">${body}</p></div>` +
    `<button type="button" class="load-error-retry">${retry}</button></div></main>`;
  page
    .querySelector("button")!
    .addEventListener("click", () => window.location.reload());
  draw();
}

/** The app's own script, as Vite writes it into index.html. A tool or an extension may add others. */
const APP_SCRIPT = 'script[type="module"][src^="/assets/"]';

const onError = ({ target }: Event) => {
  if (target instanceof Element && target.matches(APP_SCRIPT)) {
    showError();
  }
};
const timer = setTimeout(showError, LIMIT_MS);

function stop() {
  clearTimeout(timer);
  window.removeEventListener("error", onError, true);
}

const onResize = () => {
  if (page.isConnected) {
    draw();
  } else {
    window.removeEventListener("resize", onResize);
  }
};

page.innerHTML = skeletonHtml(month);
document.getElementById("root")!.replaceChildren(page);
draw();
// A script that fails to load tells nobody but itself, so listen on the way down.
window.addEventListener("error", onError, true);
window.addEventListener("resize", onResize);
