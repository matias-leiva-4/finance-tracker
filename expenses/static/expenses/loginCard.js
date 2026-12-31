/*
 * The contactless card (DESIGN.md §15): after a successful login the form becomes a card, its waves light up one by
 * one and a check appears. Then the card grows into the dashboard's month card: the total appears, the ring draws
 * itself, and the categories and the navigation arrive. Without the month's data it is the skeleton that appears.
 * When the login leads somewhere else, the card leaves upwards. Only transform, opacity and strokes move.
 */
/** Longest wait between the server's answer and leaving the page, even if the animation stalls. */
const LIMIT_MS = 2400;

/** When the check has been seen and the card moves on, in seconds. */
const SETTLE_AT = 1.12;

const today = () =>
  new Intl.DateTimeFormat("es-CL", { day: "numeric", month: "long", year: "numeric" }).format(new Date());

/**
 * `skeleton` is the invisible dashboard the card belongs to; null when the login leads somewhere else.
 * `showMonth` is called when the card is about to become it: it puts the month in the skeleton, or returns false
 * when there is no data yet.
 * @returns {{ play: (username: string, skeleton?: HTMLElement | null, showMonth?: () => boolean) => Promise<void>,
 *   reset: () => void }}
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

  /** The month card starts where the login card is, as big as it, and both grow into its place as one. */
  function settle(skeleton, hasMonth) {
    const { gsap } = window;
    const all = (selector) => skeleton.querySelectorAll(selector);
    const hero = skeleton.querySelector('[data-frame="hero"]');
    const from = card.getBoundingClientRect();
    const to = hero.getBoundingClientRect();
    const at = SETTLE_AT;
    const grow = { duration: 0.46, ease: "power3.inOut" };
    const fade = { autoAlpha: 0, duration: 0.24, ease: "none" };
    skeleton.style.visibility = "visible";
    timeline
      .to(card.querySelectorAll("[data-login-card-text], [data-login-card-check], [data-login-card-waves]"), {
        autoAlpha: 0,
        duration: 0.16,
        ease: "none",
      }, at)
      .to(card, {
        x: `+=${to.left - from.left}`,
        y: `+=${to.top - from.top}`,
        rotationX: 0,
        scale: 1,
        ...grow,
      }, at)
      .from(hero, {
        x: from.left - to.left,
        y: from.top - to.top,
        scaleX: from.width / to.width,
        scaleY: from.height / to.height,
        transformOrigin: "0 0",
        ...grow,
      }, at)
      // One glass takes the other's place. Both at full strength would be a brighter one.
      .to(card, { autoAlpha: 0, duration: 0.2, ease: "none" }, at)
      .from(hero, { ...fade, duration: 0.2 }, at);

    if (!hasMonth) {
      // Each part, not the skeleton: under an opacity of its own the glass would lose sight of the waves.
      timeline.from(all('[data-frame]:not([data-frame="hero"])'), fade, at + 0.2);
      return;
    }
    // One line going around once: each segment takes a time in proportion to its length.
    const line = gsap.timeline({ paused: true });
    for (const segment of all('[data-enter="segment"]')) {
      const dash = segment.getAttribute("stroke-dasharray");
      line.from(segment, {
        attr: { "stroke-dasharray": dash.replace(/^\S+/, "0") },
        duration: parseFloat(dash),
        ease: "none",
      });
    }
    const rows = all('[data-enter="row"]');
    timeline
      // By now the card has all but its final shape, so the text is never seen stretched.
      .from(all(".frame-figures, .frame-ring-track"), fade, at + 0.26)
      .to(line, { progress: 1, duration: 0.64, ease: "power2.inOut" }, at + 0.36)
      .from(all('[data-frame="sheet"]'), { y: 28, autoAlpha: 0, duration: 0.42, ease: "power3.out" }, at + 0.34)
      .from(rows, { ...fade, stagger: { amount: Math.min(0.06 * rows.length, 0.3) } }, at + 0.46)
      .from(all('[data-frame="nav"]'), { y: 20, autoAlpha: 0, duration: 0.36, ease: "power3.out" }, at + 0.5);
  }

  async function play(username, skeleton = null, showMonth = () => false) {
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

    await new Promise((resolve) => {
      setTimeout(() => {
        // Whatever is left to play, the page must look like the next one when it goes.
        timeline?.progress(1);
        // The first time may only have reached the end of the card and added the rest.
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
        .set(card, { transformPerspective: 900 }, 0)
        // One glass takes the other's place. Both at full strength would be a brighter one.
        .fromTo(card, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2, ease: "none" }, 0.24)
        .to(form, { autoAlpha: 0, duration: 0.2, ease: "none" }, 0.24)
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
        );
      if (skeleton) {
        // Only then is it known whether the data came in time.
        timeline.call(() => settle(skeleton, showMonth()), undefined, SETTLE_AT);
      } else {
        const exit = -(cardBox.bottom + window.scrollY + cardBox.height * 0.2);
        timeline.to(card, { y: exit, rotationX: 38, scale: 0.92, duration: 0.44, ease: "power3.in" }, SETTLE_AT);
      }
    });
  }

  return { play, reset };
}
