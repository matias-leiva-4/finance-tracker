/*
 * The contactless card (DESIGN.md §15): after a successful login the form becomes a card, its waves light up one by
 * one and a check appears. Then the card goes to the place of the dashboard's month card and becomes it, and the rest
 * of the skeleton appears. When the login leads somewhere else, the card leaves upwards. Only transform, opacity and
 * one stroke move.
 */
import { addMonth } from "./skeleton.js";

/** Longest wait between the server's answer and leaving the page, even if the animation stalls. */
const LIMIT_MS = 1600;

/** When the check has been seen and the card moves on, in seconds. */
const SETTLE_AT = 1.12;

const today = () =>
  new Intl.DateTimeFormat("es-CL", { day: "numeric", month: "long", year: "numeric" }).format(new Date());

/**
 * `skeleton` is the invisible dashboard the card belongs to; null when the login leads somewhere else.
 * @returns {{ play: (username: string, skeleton?: HTMLElement | null) => Promise<void>, reset: () => void }}
 */
export function createCard({ card, form, head }) {
  let timeline = null;
  let revealed = null;
  let month = null;

  function reset() {
    timeline?.revert();
    timeline = null;
    card.hidden = true;
    card.style.top = "";
    month?.remove();
    month = null;
    revealed?.remove();
    revealed = null;
    form.style.visibility = "";
    head.style.visibility = "";
  }

  /** The card goes to the month card's place and takes its content; the sheet appears under it. */
  function settle(skeleton) {
    const hero = skeleton.querySelector('[data-frame="hero"]');
    // The login card is the card now. Not the skeleton's opacity: its glass would lose sight of the waves.
    hero.style.visibility = "hidden";
    // The sheet over the card's shadow, in the dashboard's order.
    skeleton.style.zIndex = "1";
    skeleton.style.visibility = "visible";
    timeline
      .to(
        card.querySelectorAll("[data-login-card-text], [data-login-card-check]"),
        { autoAlpha: 0, duration: 0.16, ease: "none" },
        SETTLE_AT,
      )
      .to(
        card,
        { y: 0, rotationX: 0, scale: 1, duration: 0.44, ease: "power3.inOut", clearProps: "transform" },
        SETTLE_AT,
      )
      .fromTo(month, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2, ease: "none" }, SETTLE_AT + 0.16)
      .fromTo(
        skeleton.querySelector('[data-frame="sheet"]'),
        { autoAlpha: 0 },
        { autoAlpha: 1, duration: 0.3, ease: "none" },
        SETTLE_AT + 0.12,
      );
  }

  async function play(username, skeleton = null) {
    const { gsap } = window;
    revealed = skeleton;
    if (!gsap || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if (skeleton) {
        form.style.visibility = "hidden";
        head.style.visibility = "hidden";
        skeleton.style.visibility = "visible";
        window.scrollTo({ top: 0 });
      }
      return;
    }
    card.querySelector("[data-login-card-date]").textContent = today();
    card.querySelector("[data-login-card-user]").textContent = username;
    // Closes the phone's keyboard, and brings the page to where the dashboard starts.
    document.activeElement?.blur();
    window.scrollTo({ top: 0, behavior: "smooth" });

    if (skeleton) {
      month = addMonth(card);
    }
    card.hidden = false;
    const cardBox = card.getBoundingClientRect();
    // How far under the month card's place it starts. It lies in that place and only a transform holds it here, so
    // it ends without one, on whole pixels, exactly as the next page draws it.
    const below = skeleton
      ? cardBox.top - skeleton.querySelector('[data-frame="hero"]').getBoundingClientRect().top
      : 0;
    card.style.top = `${-below}px`;
    const formHeight = form.getBoundingClientRect().height;
    const tick = card.querySelector("[data-login-card-tick]");

    await new Promise((resolve) => {
      setTimeout(() => {
        // Whatever is left to play, the page must look like the next one when it goes.
        timeline?.progress(1);
        resolve();
      }, LIMIT_MS);
      timeline = gsap
        .timeline({ onComplete: resolve })
        .to(form.children, { autoAlpha: 0, duration: 0.16 }, 0)
        .to(head, { autoAlpha: 0, y: -14, duration: 0.2 }, 0)
        .to(
          form,
          {
            scaleY: cardBox.height / formHeight,
            transformOrigin: "50% 0%",
            duration: 0.3,
            ease: "power3.inOut",
          },
          0.08,
        )
        .set(card, { transformPerspective: 900, y: below }, 0)
        // One glass takes the other's place. Both at full strength would be a brighter one.
        .fromTo(card, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2, ease: "none" }, 0.24)
        .to(form, { autoAlpha: 0, duration: 0.2, ease: "none" }, 0.24)
        .from(
          card.querySelectorAll("[data-login-card-wave]"),
          { autoAlpha: 0, x: -5, duration: 0.14, stagger: 0.09, ease: "power2.out" },
          0.4,
        )
        .to(card, { rotationX: 14, y: below - 10, scale: 1.03, duration: 0.26, ease: "power2.out" }, 0.46)
        .from(
          card.querySelector("[data-login-card-check]"),
          { scale: 0, transformOrigin: "50% 50%", duration: 0.26, ease: "back.out(1.6)" },
          0.7,
        )
        // Hidden until it is drawn: its round cap would show as a dot.
        .set(tick, { autoAlpha: 0 }, 0)
        .set(tick, { autoAlpha: 1 }, 0.84)
        .fromTo(
          tick,
          { strokeDashoffset: 1 },
          { strokeDashoffset: 0, duration: 0.2, ease: "power2.out" },
          0.84,
        );
      if (skeleton) {
        settle(skeleton);
      } else {
        const exit = -(cardBox.bottom + window.scrollY + cardBox.height * 0.2);
        timeline.to(card, { y: exit, rotationX: 38, scale: 0.92, duration: 0.44, ease: "power3.in" }, SETTLE_AT);
      }
    });
  }

  return { play, reset };
}
