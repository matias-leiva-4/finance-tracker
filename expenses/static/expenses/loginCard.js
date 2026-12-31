/*
 * The contactless card (DESIGN.md §15): after a successful login the sheet becomes a card, its waves light
 * up one by one, a check appears, and the card leaves upwards, off the dashboard's skeleton. Only transform,
 * opacity and one stroke move.
 */

/** Longest wait between the server's answer and leaving the page, even if the animation stalls. */
const LIMIT_MS = 1600;

const today = () =>
  new Intl.DateTimeFormat("es-CL", { day: "numeric", month: "long", year: "numeric" }).format(new Date());

/**
 * `skeleton` is the invisible dashboard to leave behind; null when the login leads somewhere else.
 * @returns {{ play: (username: string, skeleton?: HTMLElement | null) => Promise<void>, reset: () => void }}
 */
export function createCard({ card, form, head }) {
  let timeline = null;
  let revealed = null;

  function reset() {
    timeline?.revert();
    timeline = null;
    card.hidden = true;
    revealed?.remove();
    revealed = null;
    form.style.visibility = "";
    head.style.visibility = "";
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

    card.hidden = false;
    const cardBox = card.getBoundingClientRect();
    const formHeight = form.getBoundingClientRect().height;
    const tick = card.querySelector("[data-login-card-tick]");
    const exit = -(cardBox.bottom + window.scrollY + cardBox.height * 0.2);

    await new Promise((resolve) => {
      setTimeout(resolve, LIMIT_MS);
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
        .set(card, { transformPerspective: 900 }, 0)
        .fromTo(card, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 }, 0.24)
        .set(form, { autoAlpha: 0 }, 0.46)
        .from(
          card.querySelectorAll("[data-login-card-wave]"),
          { autoAlpha: 0, x: -5, duration: 0.14, stagger: 0.09, ease: "power2.out" },
          0.4,
        )
        .to(card, { rotationX: 14, y: -10, scale: 1.03, duration: 0.26, ease: "power2.out" }, 0.46)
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
        )
        .to(card, { y: exit, rotationX: 38, scale: 0.92, duration: 0.44, ease: "power3.in" }, 1.12);
      if (skeleton) {
        timeline.fromTo(skeleton, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, ease: "none" }, 0.9);
      }
    });
  }

  return { play, reset };
}
