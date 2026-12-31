/*
 * The login form over fetch, so the page can stay on screen after a successful login. Django still does all
 * the work: the same URL, form, CSRF check and session. When anything unexpected happens the form goes back
 * to being a plain HTML form.
 */

const CHECKING = "Verificando…";
const UNEXPECTED = "No pudimos iniciar sesión. Intenta de nuevo.";
const TIMEOUT_MS = 20_000;

const CSRF = '[name="csrfmiddlewaretoken"]';

const parseForm = (html) =>
  new DOMParser().parseFromString(html, "text/html").querySelector("[data-login-form]");

const submitButton = (form) => form.querySelector('[type="submit"]');

/** Sends the form. A stale CSRF token (403: Django did nothing) gets a fresh one and a single second try. */
async function send(form, signal) {
  const post = () =>
    fetch(form.action, {
      method: "POST",
      body: new URLSearchParams(new FormData(form)),
      signal,
    });
  const response = await post();
  if (response.status !== 403) {
    return response;
  }
  const page = await fetch(form.action, { cache: "no-store", signal });
  const token = parseForm(await page.text())?.querySelector(CSRF);
  if (!token) {
    return response;
  }
  form.querySelector(CSRF).value = token.value;
  return post();
}

function showUnexpectedError(form) {
  form.querySelector('[role="alert"]')?.remove();
  const alert = document.createElement("div");
  alert.className = "login-alert";
  alert.setAttribute("role", "alert");
  const text = document.createElement("p");
  text.textContent = UNEXPECTED;
  alert.append(text);
  form.prepend(alert);
}

/** Puts Django's own answer in place of the form's content: its messages, the username and a new token. */
function showRejection(form, answer) {
  form.replaceChildren(...answer.childNodes);
  (form.querySelector('[aria-invalid="true"]') ?? form.querySelector('[type="password"]')).focus();
}

/**
 * @param {HTMLFormElement} form
 * @param {object} page
 * @param {(username: string) => Promise<void>} page.celebrate Plays the card. Only called after a login.
 * @param {(url: string) => void} page.navigate
 */
export function enhanceLogin(form, { celebrate, navigate }) {
  let busy = false;
  let useBrowser = false;

  function setBusy(value) {
    busy = value;
    const button = submitButton(form);
    // Not `disabled`: that would drop the focus, and some browsers restore it after the back button.
    if (value) {
      button.dataset.label = button.textContent;
      button.textContent = CHECKING;
      button.setAttribute("aria-disabled", "true");
    } else {
      button.textContent = button.dataset.label ?? button.textContent;
      button.removeAttribute("aria-disabled");
    }
  }

  async function login() {
    const username = form.elements.namedItem("username").value.trim();
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
    let destination;
    try {
      const response = await send(form, abort.signal);
      if (response.redirected) {
        // LoginView redirects only after a login, to the place it chose after checking `next`.
        destination = response.url;
      } else {
        const answer = response.ok ? parseForm(await response.text()) : null;
        if (!answer) {
          throw new Error(`Unexpected answer from the login page: ${response.status}`);
        }
        showRejection(form, answer);
        setBusy(false);
        return;
      }
    } catch {
      showUnexpectedError(form);
      setBusy(false);
      // The next try is a plain form post, unless the browser would only show its "no connection" page.
      useBrowser = navigator.onLine;
      return;
    } finally {
      clearTimeout(timer);
    }

    // Back on the login page: not a success anyone should celebrate.
    if (new URL(destination).pathname !== new URL(form.action).pathname) {
      await celebrate(username).catch(() => {});
    }
    navigate(destination);
  }

  form.addEventListener("submit", (event) => {
    if (useBrowser) {
      return;
    }
    event.preventDefault();
    if (!busy) {
      setBusy(true);
      void login();
    }
  });
}
