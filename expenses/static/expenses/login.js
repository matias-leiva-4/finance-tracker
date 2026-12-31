/* Wires the login page: the form over fetch, then the card, then the place Django chose. */
import { createCard } from "./loginCard.js";
import { enhanceLogin } from "./loginFlow.js";

const form = document.querySelector("[data-login-form]");
const card = createCard({
  card: document.querySelector("[data-login-card]"),
  form,
  head: document.querySelector("[data-login-head]"),
});

// The card's typeface, asked for while the server checks the login so it is ready for the card.
form.addEventListener("submit", () => {
  document.fonts?.load('1em "Bebas Neue"').catch(() => {});
});

enhanceLogin(form, {
  celebrate: card.play,
  navigate: (url) => window.location.assign(url),
});

// The back button can bring this page back exactly as it was left: a finished card, a used CSRF token and
// a typed password. Show the form at once, then load a fresh one.
window.addEventListener("pageshow", (event) => {
  if (event.persisted) {
    card.reset();
    window.location.reload();
  }
});
