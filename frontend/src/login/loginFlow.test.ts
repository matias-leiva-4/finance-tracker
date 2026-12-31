import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
// @ts-expect-error -- Django serves this file as it is: plain JavaScript, without type declarations.
import { enhanceLogin } from "../../../expenses/static/expenses/loginFlow.js";

const UNEXPECTED = "No pudimos iniciar sesión. Intenta de nuevo.";
const LOGIN_URL = `${window.location.origin}/accounts/login/`;

/** What Django renders inside the login page, reduced to what the script reads. */
const loginPage = ({ alert = "", username = "", token = "token-1" } = {}) => `
  <form data-login-form method="post" action="/accounts/login/">
    <input type="hidden" name="csrfmiddlewaretoken" value="${token}">
    ${alert && `<div class="login-alert" role="alert"><p>${alert}</p></div>`}
    <input name="username" value="${username}">
    <input name="password" type="password">
    <input type="hidden" name="next" value="https://evil.example/">
    <button type="submit">Entrar</button>
  </form>`;

type Answer = {
  status?: number;
  body?: string;
  redirectedTo?: string;
};

/** A real Response cannot be built as "redirected", so the two read-only fields are set by hand. */
function answer({ status = 200, body = "", redirectedTo }: Answer): Response {
  const response = new Response(body, { status });
  Object.defineProperty(response, "redirected", {
    value: redirectedTo !== undefined,
  });
  Object.defineProperty(response, "url", { value: redirectedTo ?? LOGIN_URL });
  return response;
}

const fetchMock = vi.fn<typeof fetch>();
const navigate = vi.fn<(url: string) => void>();
const celebrate =
  vi.fn<(username: string, destination: string) => Promise<void>>();
const prepare = vi.fn<(response: Response) => Promise<void>>();
/** The browser's own form post, which jsdom does not have. */
const nativeSubmit = vi.fn<() => void>();

const form = () => document.querySelector("form")!;
const button = () => form().querySelector("button")!;
const field = (name: string) =>
  form().querySelector<HTMLInputElement>(`[name="${name}"]`)!;
const alertText = () =>
  document.querySelector('[role="alert"]')?.textContent.trim();
const sent = (call: number) =>
  fetchMock.mock.calls[call][1]?.body as URLSearchParams;

/** Submits like the button does. Returns true when the browser would post the form itself. */
const submit = () =>
  form().dispatchEvent(
    new SubmitEvent("submit", { bubbles: true, cancelable: true }),
  );

beforeEach(() => {
  document.body.innerHTML = loginPage();
  field("username").value = " owner ";
  field("password").value = "secret-pass";
  vi.stubGlobal("fetch", fetchMock);
  celebrate.mockResolvedValue();
  vi.spyOn(HTMLFormElement.prototype, "submit").mockImplementation(
    nativeSubmit,
  );
  prepare.mockResolvedValue();
  enhanceLogin(form(), { celebrate, navigate, prepare });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  fetchMock.mockReset();
  navigate.mockReset();
  celebrate.mockReset();
  prepare.mockReset();
  nativeSubmit.mockReset();
});

describe("login over fetch", () => {
  it("shows that it is checking, and ignores a second tap", async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));

    expect(submit()).toBe(false);
    expect(submit()).toBe(false);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(button()).toHaveTextContent("Verificando…");
    expect(button()).toHaveAttribute("aria-disabled", "true");
    // A disabled button would lose the focus.
    expect(button()).toBeEnabled();
  });

  it("plays the card, then goes where the server sent it, never to the page's own next", async () => {
    let finishCard = () => {};
    celebrate.mockReturnValue(
      new Promise((resolve) => {
        finishCard = resolve;
      }),
    );
    fetchMock.mockResolvedValue(
      answer({ redirectedTo: `${window.location.origin}/` }),
    );

    submit();

    await vi.waitFor(() =>
      expect(celebrate).toHaveBeenCalledWith(
        "owner",
        `${window.location.origin}/`,
      ),
    );
    expect(prepare).toHaveBeenCalledTimes(1);
    expect(navigate).not.toHaveBeenCalled();
    finishCard();
    await vi.waitFor(() =>
      expect(navigate).toHaveBeenCalledWith(`${window.location.origin}/`),
    );
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(sent(0).get("csrfmiddlewaretoken")).toBe("token-1");
  });

  it("still leaves the page when the animation breaks", async () => {
    celebrate.mockRejectedValue(new Error("no GSAP"));
    fetchMock.mockResolvedValue(
      answer({ redirectedTo: `${window.location.origin}/` }),
    );

    submit();

    await vi.waitFor(() => expect(navigate).toHaveBeenCalledTimes(1));
  });

  it.each([
    ["never ends", () => new Promise<void>(() => {})],
    ["fails", () => Promise.reject(new Error("no page"))],
    [
      "throws",
      () => {
        throw new Error("no page");
      },
    ],
  ])(
    "does not wait for the dashboard's files: preloading that %s changes nothing",
    async (_, preload) => {
      prepare.mockImplementation(preload);
      fetchMock.mockResolvedValue(
        answer({ redirectedTo: `${window.location.origin}/` }),
      );

      submit();

      await vi.waitFor(() => expect(navigate).toHaveBeenCalledTimes(1));
      expect(celebrate).toHaveBeenCalledTimes(1);
    },
  );

  it("plays no card when the redirect ends on the login page", async () => {
    fetchMock.mockResolvedValue(answer({ redirectedTo: LOGIN_URL }));

    submit();

    await vi.waitFor(() => expect(navigate).toHaveBeenCalledWith(LOGIN_URL));
    expect(celebrate).not.toHaveBeenCalled();
  });

  it("shows Django's own error for a wrong login, keeps the username and focuses the password", async () => {
    fetchMock.mockResolvedValue(
      answer({
        body: loginPage({
          alert: "Usuario o contraseña incorrectos",
          username: "owner",
          token: "token-2",
        }),
      }),
    );

    submit();

    await vi.waitFor(() =>
      expect(alertText()).toBe("Usuario o contraseña incorrectos"),
    );
    expect(celebrate).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
    expect(field("username")).toHaveValue("owner");
    expect(field("password")).toHaveValue("");
    expect(field("password")).toHaveFocus();
    expect(button()).toHaveTextContent("Entrar");
    expect(button()).not.toHaveAttribute("aria-disabled");

    submit();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(sent(1).get("csrfmiddlewaretoken")).toBe("token-2");
  });

  it("gets a new CSRF token and tries once more when the old one expired", async () => {
    fetchMock
      .mockResolvedValueOnce(answer({ status: 403 }))
      .mockResolvedValueOnce(answer({ body: loginPage({ token: "token-2" }) }))
      .mockResolvedValueOnce(
        answer({ redirectedTo: `${window.location.origin}/` }),
      );

    submit();

    await vi.waitFor(() => expect(navigate).toHaveBeenCalledTimes(1));
    expect(sent(2).get("csrfmiddlewaretoken")).toBe("token-2");
    expect(sent(2).get("password")).toBe("secret-pass");
  });

  const failures: [string, () => void][] = [
    [
      "a server error",
      () => fetchMock.mockResolvedValue(answer({ status: 500 })),
    ],
    [
      "a second CSRF rejection",
      () => fetchMock.mockImplementation(async () => answer({ status: 403 })),
    ],
    [
      "an answer that is not the login page",
      () => fetchMock.mockResolvedValue(answer({ body: "<p>hola</p>" })),
    ],
    [
      "a failed request",
      () => fetchMock.mockRejectedValue(new TypeError("Failed to fetch")),
    ],
  ];

  // The lost answer may have been a successful login, and a login replaces the CSRF token: a plain post with
  // the page's old one would end on Django's 403 page.
  it.each(failures)(
    "after %s it says so, keeps the fields and lets the browser post the next try with a new token",
    async (_, fail) => {
      fail();

      submit();

      await vi.waitFor(() => expect(alertText()).toBe(UNEXPECTED));
      expect(button()).toHaveTextContent("Entrar");
      expect(button()).not.toHaveAttribute("aria-disabled");
      expect(field("password")).toHaveValue("secret-pass");
      expect(celebrate).not.toHaveBeenCalled();
      expect(nativeSubmit).not.toHaveBeenCalled();

      fetchMock.mockReset();
      fetchMock.mockResolvedValue(
        answer({ body: loginPage({ token: "token-new" }) }),
      );
      expect(submit()).toBe(false);
      expect(submit()).toBe(false);

      await vi.waitFor(() => expect(nativeSubmit).toHaveBeenCalledTimes(1));
      expect(field("csrfmiddlewaretoken")).toHaveValue("token-new");
      expect(field("password")).toHaveValue("secret-pass");
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(fetchMock.mock.calls[0][1]?.method).toBeUndefined();
    },
  );

  it("never posts an old token: without a new one it says so and stays on the page", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    for (let attempt = 1; attempt <= 3; attempt++) {
      expect(submit()).toBe(false);
      await vi.waitFor(() =>
        expect(button()).not.toHaveAttribute("aria-disabled"),
      );
      expect(fetchMock).toHaveBeenCalledTimes(attempt);
      expect(alertText()).toBe(UNEXPECTED);
    }
    expect(document.querySelectorAll('[role="alert"]')).toHaveLength(1);
    expect(nativeSubmit).not.toHaveBeenCalled();

    fetchMock.mockResolvedValue(
      answer({ body: loginPage({ token: "token-new" }) }),
    );
    submit();
    await vi.waitFor(() => expect(nativeSubmit).toHaveBeenCalledTimes(1));
  });

  it("gives up on a server that never answers", async () => {
    vi.useFakeTimers();
    fetchMock.mockImplementation(
      (_, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () =>
            reject(new DOMException("Aborted", "AbortError")),
          );
        }),
    );

    submit();
    await vi.advanceTimersByTimeAsync(20_000);

    expect(alertText()).toBe(UNEXPECTED);
    expect(button()).toHaveTextContent("Entrar");
  });
});
