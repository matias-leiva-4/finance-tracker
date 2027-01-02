/*
 * The very first frame: the ink waves, the navigation and the loading skeleton of the page (after a login, the
 * finished month), before React
 * has loaded. vite.config.ts bundles this file into a small inline script at the end of index.html's body (production build only). It draws inside
 * #root, so React's first commit replaces it with the same picture in the same place. If React never comes, it
 * says so and offers to load the page again.
 */
import { LOGIN_PATH, signOut } from "../api/signOut";
import { monthName } from "../format/chileTime";
import { inkWaves } from "../glass/inkWaves";
import { measureScene } from "../glass/measureScene";
import { routeAt, routes, titleOf } from "../navigation/routes";
import { loadErrorText } from "./loadErrorText";
import { navigationHtml } from "./navigation";
import { isSidebarCollapsed, setSidebarCollapsed } from "./sidebar";
import { takeHandOver } from "./handOver";
import { errorCardHtml, expensesSkeletonHtml, skeletonHtml } from "./skeleton";

declare global {
  interface Window {
    /** "Agregar gasto" was pressed before React arrived. */
    finanzasAdd?: boolean;
  }
}

/** A slow phone network needs under 2 s. A script that still arrives after this takes the page over anyway. */
const LIMIT_MS = 15_000;

const page = document.createElement("div");
page.className = "frame-page";
const month = monthName(new Date());
const route = routeAt(window.location.pathname);
const isSummary = route === "summary";
const expensesHead = `<h1 class="frame-page-title" data-frame="hero">${routes.expenses.name}</h1>`;

/** The navigation over `content`. Its links are links; only its buttons need a hand. */
function show(content: string) {
  let isCollapsed = isSidebarCollapsed();
  setSidebarCollapsed(isCollapsed);
  page.innerHTML = navigationHtml(route, isCollapsed) + content;
  const toggle = page.querySelector(".frame-nav-toggle")!;
  toggle.addEventListener("click", () => {
    isCollapsed = !isCollapsed;
    setSidebarCollapsed(isCollapsed);
    toggle.setAttribute("aria-expanded", String(!isCollapsed));
  });
  page.querySelectorAll(".frame-nav-out, .frame-sign-out").forEach((button) => {
    button.addEventListener("click", () => {
      signOut().then(
        () => window.location.assign(LOGIN_PATH),
        () => {},
      );
    });
  });
  // The form is React's: it opens as soon as it can.
  page.querySelector(".frame-nav-add")!.addEventListener("click", () => {
    window.finanzasAdd = true;
  });
  draw();
}

/** The waves behind. The rest is only HTML and CSS. */
function draw() {
  const scene = measureScene(page);
  if (!scene) {
    return;
  }
  page.querySelector(".frame-backdrop")?.remove();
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
}

/**
 * The same screen as React's error state (MonthHero.tsx, LoadError.tsx). Once React has taken over, `page` is no
 * longer in the document and this changes nothing.
 */
function showError() {
  stop();
  const { title, body, retry } = loadErrorText;
  // One main heading: on Gastos it is the page's title.
  const heading = isSummary ? "h1" : "h2";
  show(
    '<main class="frame-screen">' +
      (isSummary ? errorCardHtml(month) : expensesHead) +
      '<div class="load-error"><div role="alert" class="load-error-message">' +
      `<${heading} class="load-error-title">${title}</${heading}><p class="load-error-body">${body}</p></div>` +
      `<button type="button" class="frame-button">${retry}</button></div></main>`,
  );
  page
    .querySelector(".frame-button")!
    .addEventListener("click", () => window.location.reload());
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

document.title = titleOf(route);
document.getElementById("root")!.replaceChildren(page);
// Read on every page, so it never outlives this one.
const handed = takeHandOver();
if (handed && isSummary) {
  window.finanzasMonth = handed;
}
show(
  isSummary
    ? (handed?.html ?? skeletonHtml(month))
    : `<main class="frame-screen">${expensesSkeletonHtml()}</main>`,
);
// A script that fails to load tells nobody but itself, so listen on the way down.
window.addEventListener("error", onError, true);
window.addEventListener("resize", onResize);
