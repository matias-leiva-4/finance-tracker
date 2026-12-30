# Design Brief — Finance tracker: monthly dashboard (v1)

> Answers come from the owner's intake (feature document S6, 2026-12-30). Decisions marked *(decided)* were made by
> the design lead from those answers and are revisable at the direction check-in.

## 1. The product in one breath

| Field | Answer |
|---|---|
| What it is | A personal expense tracker; v1 is one screen: this month's total and the totals per category, from `GET /api/dashboard/`. |
| Who it is for | The owner, alone. Opens it on an iPhone, seconds after paying with Apple Pay; sometimes on a Mac. Several times a week. |
| The job they hire it for | When I have just paid for something, I want to see how much I have spent this month, so I can decide whether to keep spending. |
| Business goal for this piece of work | Speed to the answer: the month total readable in under one second after the screen loads. |
| Market & audience locale | Chile · Spanish (es-CL), Latin script · iPhone first, Mac second · CLP without decimals, dot thousands separator (`$13.480`) via `Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP" })` · informal "tú" register as Chilean fintech apps use (Tenpo, MACH) |
| Primary language | `es-CL` (`<html lang="es-CL">`). No second language. |
| Platform(s) | Web app (Vite + React + CSS Modules), used as a phone web app and on desktop Safari/Chrome. |
| Expression register | **R2 Composed** (owner's choice, S6d) — one strong decision (the number), one orchestrated entrance, press feedback. |
| Interaction depth | **I2 Functional** *(decided)* — an Operate surface: the screen is the read-out. The interactions are retry on error and press feedback; there is no Persuade signature interaction to owe. |
| Design language | Converge on the market (grotesk, pill controls, hairline) and depart only where the brief buys it: dark surface (owner palette), type as the image (the number), choreographed entrance (S6d). See `DESIGN.md` §1. |
| Mode | Standard |
| Surface type | Product UI — **Operate** mode |
| Scope of this engagement | New product, design system + direction only (phases 0–4). T4 builds the screen. |

## 2. The memorable thing

"Cuánto gasté este mes": the month total is the hero, set at poster scale; the categories are its breakdown below.

## 3. Constraints (real ones)

- **Existing or preferred design system?** None → we build one, delivered as DTCG tokens in `frontend/tokens/`.
- **Visual references (owner, verbatim):** "https://www.stepbro.site/ me gusta la estetica de estos sitios, me gusta el liquid glass, mono cromatico o con tonos celestes o azul".
  Aesthetic reference only: never its name, logo or branding.
- **Brand assets that are fixed:** the owner's palette, darkest to lightest: `#06141B #11212D #253745 #4A5C6A #9BA8AB #CCD0CF`. No logo, no typeface.
- **Visual assets available:** none. The anchor is typographic (the number), so none are needed.
- **Tech stack:** Vite + React + TS, CSS Modules, CSS variables from `frontend/tokens/build/tokens.css`; GSAP + `@gsap/react` (S5).
- **Accessibility target:** WCAG 2.2 AA for every text role over every surface, glass included; `prefers-reduced-motion` and `prefers-reduced-transparency` paths; no-`backdrop-filter` fallback.
- **Localization:** es-CL only.
- **Performance / device floor:** current iPhone Safari; backdrop blur limited to one large surface.
- **Legal / regulated content:** personal finance data, single user; nothing shown before login (S3: 403 → Django login).
- **Timeline & fidelity expected:** direction + compiled tokens now; production React in T4.

## 4. Users

| Proto-persona | Context of use | Top 3 tasks | Top frustration today | What "good" feels like to them |
|---|---|---|---|---|
| The owner, right after paying | standing at a till, phone in one hand, a few seconds | see the month total · see which category it went to · confirm the new payment counts | banking apps bury the month's spending behind cards, offers and balances | the number is there before the thumb moves |
| The owner, at the Mac | evening, reviewing the month | read the breakdown · compare categories | — | same screen, a calm column, nothing to learn |

## 5. Competitive & reference landscape

| Product | What they do well (principle) | Where they fail users | Visual cliché they share |
|---|---|---|---|
| Tenpo (CL) | dark field with one bright accent for the single action | marketing noise: offers before the number | neon-green glow on black |
| MACH (CL) | plain Chilean money copy, `$` with dot thousands | balance first, spending hidden in movements | rounded cards everywhere |
| Fintual (CL) | airy, calm, illustration over stock photography | investing, not spending | — |
| Monarch (global) | spending by category as the core read-out | dense dashboards; the total competes with charts | grid of cards |
| stepbro.site (ES, owner's reference) | monochrome restraint, one heavy grotesk word as the image | — | — |

**Table stakes we respect:** grotesk type, capsule controls, CLP formatting, informal "tú" copy.
**Conventions we break, and why:** the number is not inside a card next to a chart; it is the screen. The category list is not a chart; it is a ranked list with meters, because the owner reads amounts, not shapes.

## 6. Brand attributes → visual consequences

| Attribute | Anti-attribute | Visual consequence |
|---|---|---|
| Immediate | Busy | one number at poster scale, nothing above it but the month label; no cards, no charts competing |
| Calm, private | Alarming, gamified | owner's ink and slate palette; one celeste accent; no red for spending, no badges, no streaks |
| Native to the iPhone | Web-template | SF Pro for all UI text, capsule controls, a glass sheet concentric with the screen corner, iOS 17px body |

## 7. Success criteria

- The month total is the largest element at 375 px and ≥ 4× body size (≥ 68 px).
- Every text role passes WCAG 2.2 AA on every surface and every glass composite (`contrast.py --tokens`, `--pairs`).
- Loading, error, empty-month and loaded states are all designed; "Sin categoría" handled.
- T4's review: `slop_lint.py` grade B or better; `shoot.py` renders checked at 375 px and desktop.

## 8. Open questions & assumptions

| # | Question | Assumption if unanswered | Risk if wrong | Owner |
|---|---|---|---|---|
| 1 | Dark only, or follow the phone's light/dark setting? | Follow `prefers-color-scheme`; dark is the designed signature mode, light is a full palette too. | Owner may want dark always — a one-line change (`data-theme="dark"` on `<html>`). | Owner, at the direction check-in |
| 2 | Which month does the API total cover? | The current calendar month; the UI labels it with the current month name (`diciembre de 2026`). | Mislabel if the API ever returns another period. | T2/T4 |
