/* Wires the login page: the form over fetch, then the card, then the place Django chose. */
import { createCard } from "./loginCard.js";
import { enhanceLogin } from "./loginFlow.js";
import { preloadAssets } from "./preload.js";
import { addSkeleton, dropHandOver, handOver, showMonth } from "./skeleton.js";

const form = document.querySelector("[data-login-form]");
const card = createCard({
  card: document.querySelector("[data-login-card]"),
  form,
  head: document.querySelector("[data-login-head]"),
});

let skeleton = null;
/** The dashboard's data, once it has arrived, and the month as the card has shown it. */
let summary = null;
let month = null;

/** Asks for the month while the card plays. Late or failed, the next page asks for it again and says so. */
async function loadSummary() {
  const response = await fetch("/api/dashboard/", { cache: "no-store" });
  summary = response.ok ? await response.json() : null;
}

const isDashboard = (url) => new URL(url).origin === window.location.origin && new URL(url).pathname === "/";

function forgetMonth() {
  summary = null;
  month = null;
  dropHandOver();
}

// What the card needs, made ready while the server checks the login: its typeface, and the dashboard's skeleton
// behind it. Both are optional.
form.addEventListener("submit", () => {
  document.fonts?.load('1em "Bebas Neue"').catch(() => {});
  forgetMonth();
  skeleton?.remove();
  skeleton = addSkeleton(document.body);
});

enhanceLogin(form, {
  // Only the dashboard looks like its skeleton; `next` may lead somewhere else.
  celebrate: (username, url) =>
    card.play(username, isDashboard(url) ? skeleton : null, () => {
      month = summary && showMonth(skeleton, summary);
      return month !== null;
    }),
  prepare: (response) =>
    Promise.all([preloadAssets(response), isDashboard(response.url) ? loadSummary() : null]),
  navigate: (url) => {
    if (month) {
      handOver(month);
    }
    window.location.assign(url);
  },
  restore: () => {
    forgetMonth();
    card.reset();
  },
  stop: () => window.stop(),
});

// The back button can bring this page back exactly as it was left: a finished card, a used CSRF token and
// a typed password. Show the form at once, then load a fresh one.
window.addEventListener("pageshow", (event) => {
  if (event.persisted) {
    forgetMonth();
    card.reset();
    window.location.reload();
  }
});
