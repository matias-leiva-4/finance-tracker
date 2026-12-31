/* Wires the login page: the form over fetch, then the card, then the place Django chose. */
import { createCard } from "./loginCard.js";
import { enhanceLogin } from "./loginFlow.js";
import { preloadAssets } from "./preload.js";
import { addSkeleton } from "./skeleton.js";

const form = document.querySelector("[data-login-form]");
const card = createCard({
  card: document.querySelector("[data-login-card]"),
  form,
  head: document.querySelector("[data-login-head]"),
});

let skeleton = null;

// What the card needs, made ready while the server checks the login: its typeface, and the dashboard's skeleton
// behind it. Both are optional.
form.addEventListener("submit", () => {
  document.fonts?.load('1em "Bebas Neue"').catch(() => {});
  skeleton?.remove();
  skeleton = addSkeleton(document.body);
});

enhanceLogin(form, {
  // Only the dashboard looks like its skeleton; `next` may lead somewhere else.
  celebrate: (username, url) => card.play(username, new URL(url).pathname === "/" ? skeleton : null),
  prepare: preloadAssets,
  navigate: (url) => window.location.assign(url),
  restore: card.reset,
  stop: () => window.stop(),
});

// The back button can bring this page back exactly as it was left: a finished card, a used CSRF token and
// a typed password. Show the form at once, then load a fresh one.
window.addEventListener("pageshow", (event) => {
  if (event.persisted) {
    card.reset();
    window.location.reload();
  }
});
