# Finance tracker — DESIGN.md

> The source of truth for how the dashboard looks, feels and moves. T4 (and any later screen) loads this first.
> Raw values live in `frontend/tokens/*.json` (DTCG); this document explains **why**. UI code uses only the
> compiled variables in `frontend/tokens/build/tokens.css` (semantic and component names, never primitives).

## 0. Status

| Field | Value |
|---|---|
| Version | 0.7.0. Direction approved 2026-12-30; **the month as a ring of its categories, a navigation and lit borders** since the owner's decision of 2026-12-31 (§18) |
| Owner | Owner of the repository (directs); agents write (S7) |
| Last reviewed | 2026-12-31 |
| Applies to | web app (`frontend/`), later the Django login template (T6) |
| Market & audience | Chile · Spanish es-CL, Latin script · iPhone first, Mac second · CLP without decimals (`$13.480`) |
| Primary language | `es-CL` — `<html lang="es-CL">` |
| Surface mode | **Operate** |
| **Expression register** | **R2 Composed** — owner's choice (S6d): a fact read in a second, a single user, no assets; one strong decision is the right amount |
| **Interaction depth** | **I2 Functional** — an Operate read-out: the answer does not depend on inputs; the interactions are retry and press feedback |
| **Design language** | `dark;achromatic;grotesk;medium;pill;type;left;choreographed;hairline` — departing from the market on surface, imagery, layout and motion (§1) |
| Mode | Standard |
| Token source | `frontend/tokens/primitives.json`, `semantic.json`, `semantic.dark.json`, `components.json` |
| Build | `python3 ~/.claude/skills/no-slop-design/scripts/build_tokens.py frontend/tokens/*.json --out frontend/tokens/build/ --format css,flat-json` |

## 1. Foundations of intent

**The memorable thing:** "Cuánto gasté este mes" — the month total, set so large it is the screen.

**Research summary (Standard, ≤ 6 min).** Job story: *when I have just paid with Apple Pay, I want to see this
month's total, so I can decide whether to keep spending.* Second job: *which category did it go to.* Third: *did the
payment I just made count* (the screen refetches when it regains focus; the number is the confirmation). Five first
screens were measured with `shoot.py --profile` (stepbro.site, Tenpo, Fintual, MACH, Monarch). Insights → decisions:

| Insight | Decision | Where |
|---|---|---|
| Chilean fintech first screens lead with balances, offers and cards; spending is two taps deep | the month total is the first and largest thing; nothing above it but its label | hero, `typography.numeral` |
| The owner reads it one-handed in a few seconds at a till | no interaction needed to get the answer; 17 px iOS body; amounts right-aligned with tabular figures | rows, `typography.amount` |
| All five references use grotesk type and capsule or hairline controls | grotesk display, capsule hairline button | `font.family.display`, `button.hairline` |
| Monarch-style dashboards let charts compete with the total | the total stands inside the only chart, a ring in one hue; the list says the same in words (no chart at all until 0.5.0) | the month's card |
| The owner asked for liquid glass; glass over a flat colour is just a tinted card | the sheet sits over a drawn scene, waves in the owner's blues, so there is light and colour for it to blur | `color.backdrop.wave-*` |

**Attributes / anti-attributes:**

| We are | We are not | Visual consequence |
|---|---|---|
| Immediate | Busy | one number at poster scale; one card, for the number itself; no charts or badges competing |
| Calm, private | Alarming, gamified | owner's ink and slate; one celeste accent for the biggest category and the one action; no red or green for money |
| Native to the iPhone | Web template | Montserrat for UI text (the owner's choice, §3), capsule controls, a glass sheet with a 30 px radius concentric with the screen corner |

**Direction: "Tinta y vidrio" (ink and glass)** — the typographic gravity of a newspaper's one-fact front page ×
the owner's blue-slate ink palette × a sheet of clear iOS glass over waves of ink.

The month total is set in Bebas Neue inside a ring of the month's categories, on a card of frosted glass. Under it, a
sheet of the same glass holds the breakdown: a ranked list with each category's icon, name, amount and share. Behind both, five waves
in the owner's blues start behind the card and run down the page; the glass turns them into soft light. (Frosted over
category bands in 0.1.0; one clear sheet with a refracted edge in 0.2.0, §14; the number on bare ink until 0.4.0.)

**Design language** (`design-language.md` §4): `dark;achromatic;grotesk;medium;pill;type;left;choreographed;hairline`
Market: `light;achromatic;grotesk;medium;pill;none;asymmetric;functional;hairline` — from 5 pages: https://www.stepbro.site/ https://www.tenpo.cl/ https://fintual.cl/ https://www.somosmach.com/ https://www.monarch.com/
Splits: surface (light ×4, dark ×1), chroma (achromatic ×3, low ×2), density (medium ×3, airy ×2), radius (pill ×2, round ×2, square ×1), imagery (none ×2, photo ×2, illustration ×1), motion (functional ×2, scene, none, choreographed), controls (hairline ×3, solid ×2).
Departs on:
- **surface (dark)** — the owner's palette is four ink steps out of six, and the owner chose it; dark is also what the phone shows after Wallet. Light mode exists as a full palette and follows `prefers-color-scheme`.
- **imagery (type)** — the brief's memorable thing is the number (S6c); the number is the image. No photographs: there is nothing to photograph.
- **layout (left)** — an Operate screen on a phone reads like iOS large titles: flush left at the page margin, so the number, the label and the row names share one left edge. Asymmetric offsets are a marketing-page device.
- **motion (choreographed)** — the brief asks for one orchestrated GSAP entrance (S6d); everything after it is functional.
These four departures are bought by the brief, not by taste; and the fingerprint was measured on the competitors' **marketing** first screens, while this is the in-app read-out (Operate), which by nature drops their photo and asymmetric hero.
Market opening: `h-none;panel-none;img-none` · Opening: `h-left;panel-under;img-none` — see Convergence overrides.
Nearest calibration point: none of the six. Measured after the build: pending T4 (`shoot.py` on the built page).

**References** (8; 4 from the audience's market; 3 non-UI = 37 %):

| # | Source | Type | Taken | Serves |
|---|---|---|---|---|
| R1 | https://www.stepbro.site/ (owner's reference; Spanish-language) | UI | monochrome restraint; one heavy, tightly tracked grotesk word as the whole image; a hairline frame | number as image, palette discipline |
| R2 | https://www.tenpo.cl/ (CL) | UI | a dark field with one bright accent reserved for the single action | accent budget |
| R3 | https://www.somosmach.com/ (CL) | UI | informal Chilean money copy in "tú"; `$` with dot thousands, no decimals | microcopy, number format |
| R4 | https://fintual.cl/ (CL) | UI | calm, airy pacing for money; no alarm colours | anti-attributes |
| R5 | https://www.monarch.com/ (global) | UI | spending by category as the core read-out — and the lesson that a chart beside the total weakens both | ranked list, no chart |
| R6 | Maison de Verre, Pierre Chareau, Paris 1932 (glass-block facade) | architecture | glass as the material of a wall, with light passing through it (taken for the frosted version; the clear sheet now shows the shapes too) | the glass sheet |
| R7 | SBB / Swiss railway departure boards | signage | a number set to be read in one glance from far away; tight figures, nothing decorative around it | hero numeral |
| R8 | A newspaper front page that runs a single figure as its headline (Schibsted's Aftenposten / VG tradition) | print | headline weight for one fact; the figure carries the page | typeface choice, scale |

**Alternative considered — "Libreta" (R1 Utility, one register down)**: light surfaces only, no glass and no blur;
the total at `h1` scale (~40 px) above a dense table of categories with amount, share and count; motion limited to
state changes, no GSAP. It costs about half of T4's styling time and has no transparency fallbacks to maintain. Not
chosen: the owner asked for liquid glass and for the number as the hero (S6b–c), and a 40 px total stops being the
thing you remember. Choose it if the glass ever feels slow on the phone.

**Imagery art direction:** no photographs, no illustration. Anchor type: **type as image** — the month total.
Photographs needed: no — the anchor is the number; the only other "image" is the ink waves, drawn from tokens.

**Register techniques used** (`expression-register.md` §7, R2 row): poster-scale display type for one element; one
orchestrated entrance; press feedback. Off-row, justified: a translucent material (liquid glass) — owner's request,
with solid fallbacks.

**Signature interaction:** none owed (Operate surface; `interaction-depth.md` §3). The read-out is the screen; retry
on error is the only action. Result form: **figure** — the answer is one number.

**Proposals to confirm** (not stated by the owner):
- Each category shows its **share of the month total** (not its size relative to the biggest one), so the ring is the whole month. Owner confirms at check-in.
- The screen follows the phone's light/dark setting; dark is the designed signature mode. Owner may prefer dark always.

**Convergence overrides** (warnings in `design/convergence-warnings.json`):
- **opening** (`h-left;panel-under` matches another industry's page): an Operate screen on a 375 px phone has one column, and the breakdown can only sit under the figure it breaks down. The departure from the market's `h-none` opening is because the market line comes from marketing heroes; here the "heading" is the data. The repeat is not the skill's habit (heading + tool panel): there is no tool and no panel of controls, only the number and its parts.
- **market fit** (4 departures): each is written under "Departs on:" with the brief item that buys it (S6b palette, S6c number, S6d motion, iOS layout). Before this answer the direction departed on 7 axes; it moved back to the market on chroma (achromatic), density (medium) and controls (hairline).
Placed: one screen, two regions (hero, sheet). The screen ends on the last category row; there is no next step to push.

**Design principles:**
1. *The number first* — when anything competes with the month total for size, weight or colour, the number wins.
2. *Glass is a material, not a decoration* — one glass, for the card and the sheet, and only where something sits behind it; when glass and legibility conflict, legibility wins and the solid fallback is used.
3. *Native before novel* — when a web idiom and an iOS idiom disagree (radius, type, control shape), iOS wins.
4. *Calm money* — no red, no green, no counting up: a fact, not a scoreboard.

## 2. Color

**Model:** OKLCH-derived primitives → semantic roles → component tokens. The owner's six hexes are kept verbatim
as anchor steps (marked "owner" in `primitives.json`).

| Scale | Hue (°) | Steps | Notes |
|---|---|---|---|
| neutral (light) | 220–240 | 1–12 | steps 5, 7, 10, 11, 12 are the owner's `#CCD0CF #9BA8AB #4A5C6A #253745 #06141B` |
| neutral-dark | 230–242 | 1–12 | steps 1, 2, 4, 6, 9, 11 are the owner's six colours |
| brand (celeste accent) | 232 | 1–12 | 8° from the brand hue 240 (non-negotiable 7); step 6 `#80c8ee` in dark, step 10 `#00739f` in light |
| danger / success / warning | 25 / 150 / 75 | 3, 9, 11 | only danger is planned for v1, and only for a future destructive action — the error state uses no red |

**Semantic roles (light · dark):**

| Role | Light | Dark | Use |
|---|---|---|---|
| `surface.base` | `#f4f7f9` | `#06141B` | page |
| `surface.glass` | `#ecf1f3` | `#11212D` | **solid** fallback of the glass |
| `glass.tint-start / -middle / -end` | white / 72 · 42 · 34 % | `rgb(93 102 106)` / 43 % · `rgb(30 49 59)` / 38 % · `rgb(7 20 27)` / 41 % | the glass's tint, corner to corner at 135° |
| `field` | white / 75 % | `rgb(6 20 27)` / 55 % | the login's fields: more opaque than the glass |
| `text.primary` | `#06141B` | `#eaeff1` | the number, row names |
| `text.secondary` | `#253745` | `#CCD0CF` | month label, amounts, state body, field labels |
| `text.tertiary` | `#4A5C6A` | `#9BA8AB` | "Finanzas" over the login form; **never on the glass** |
| `text.link` | `#005e83` | `#80c8ee` | retry label |
| `action.primary` | `#00739f` | `#80c8ee` | hairline button border, focus |
| `chart.1…6`, `chart.none` | dark to light blue, one hue | light to darker blue, one hue | ring segments and their rows' circles, ranked; `none` = Sin categoría; 3:1 against the glass |
| `chart.track` / `skeleton` | slate / 13 % | white / 8 % · / 15 % | the ring without expenses / skeleton blocks |
| `backdrop.wave-1…5` | `#dbe8ef #b9dbeb #9fcfe6 #ccd9e0 #e8eff3` | `#0f2a38 #1d4559 #2a5d74 #16303f #0b1d27` | the ink waves, from the top down |
| `border.strong` | `neutral.9` | `neutral-dark.10` | the login's fields, 3:1 |

**Dark mode rules:** elevation by the glass's rim, brighter at the top, and a soft shadow under it, text off-white `#eaeff1`, accent at
`brand.6`. Dark is its own palette, not an inversion.

**Contrast policy:** WCAG 2.2 AA for every text role; 3:1 for field borders, the focus ring and the ring's segments. Text on
solid surfaces: `contrast.py --tokens`. On the glass, a blurred backdrop has no single colour, so it is measured on
rendered pixels (§17) and the worst ones are kept in `contrast-pairs.txt`. If a pair fails, change the tint first,
never the text size. APCA is advisory here: dark `text.tertiary`
(owner's `#9BA8AB`) reads APCA Lc 53 — fine for a 15 px medium label by WCAG (7.6:1), not for long text, so
tertiary is never used for paragraphs.

## 3. Typography

| Role | Family | Why this face | Weights loaded |
|---|---|---|---|
| Display (the number, the error dash; on the login, "Finanzas" on the card) | **Bebas Neue** (OFL-1.1, `@fontsource/bebas-neue`) | the owner's choice (2026-12-30, from four sampled pairings: "dale, usemos Bebas Neue + Montserrat"). A condensed display face with one weight and capitals only: the total stands tall and narrow, so it reads at poster scale in less width; its figures are tabular (every 8-character total is 2.988 em) | 400 only, Latin; `font-synthesis: none` so the browser never fakes a bold |
| Text / UI | **Montserrat** (OFL-1.1, `@fontsource-variable/montserrat`) | the owner's choice, fixed by the owner with the display face; it replaces the earlier "SF on purpose" reason (the screen no longer imitates the OS). A geometric sans that pairs with Bebas Neue's geometry; it has lining tabular figures (`lining-nums tabular-nums` on amounts and shares). It is wider than SF, checked with long names at 320 px | variable 100–900, Latin subset only (40 KB); 400, 500, 600 and 700 used |

**Scale:** Operate, ratio ≈ 1.2 on a 17 px Montserrat body. The numeral is outside the scale: it is the one bold move.

| Token | Size | Line-height | Tracking | Use |
|---|---|---|---|---|
| `typography.numeral` | `min(23.6cqi, 3.625rem)`, Bebas 400 | 0.92 | 0 | month total up to 8 characters (`$450.000`), inside the ring: 58 px. When the ring gives way to large text, 30cqi |
| `typography.numeral-long` | `min(18.6cqi, 2.85rem)`, Bebas 400 | 0.92 | 0 | 9+ characters (`$1.250.000`), picked by `formatted.length`; `$12.500.000` fits inside the ring at 320 px. With large text, 24cqi |
| `typography.title` | 20 px Montserrat bold | 1.2 | −0.01em | state headings ("No pudimos cargar tus gastos") |
| `typography.sheet-title` | 17 px Montserrat semibold | 1.3 | 0 | "Por categoría" |
| `typography.heading` | 28 px Montserrat bold | 1.15 | −0.01em | a page's title without a card ("Gastos") and the Django login `h1` "Iniciar sesión", sentence case (owner: "no me gusta como se ve el iniciar sesion tan grande lo haria mas pequeño usaria Montserrat") |
| `typography.body` | 17 px | 1.4 | 0 | row names, state body |
| `typography.amount` | 17 px semibold | 1.3 | 0 | row amounts, with `font-variant-numeric: lining-nums tabular-nums` |
| `typography.label` | 17 px semibold | 1.2 | 0 | button |
| `typography.caption` | 15 px medium | 1.35 | 0 | month label |

**Rules:** `cqi` needs `container-type: inline-size` on the card. The number never wraps (`white-space:
nowrap`). Both stacks fall back to the system face (`-apple-system`, `system-ui`), so a font failure still reads; Bebas Neue's line height is set for its glyphs (cap and `$` reach 0.745 em), so a fallback may sit differently in the clip box. Sentence
case everywhere; es-CL month names are lowercase (`diciembre`).

## 4. Spacing, sizing, layout

- Base unit 4 px on an 8 pt rhythm: `space.1–11` = 2, 4, 8, 12, 16, 20, 24, 32, 40, 56, 72.
- Page margin `space.margin.page` = `min(5.3vw, 1.5rem)` (20 px on a 375–390 pt iPhone). It does not grow with
  the text size: large text needs that room.
- One column, max `size.content.max` = 26.25rem (420 px), centred on the Mac in the space beside the sidebar.
- Radius: `radius.sheet` 30 px (concentric with the iPhone corner), `radius.control` capsule, `radius.skeleton` 10 px. Rows have no radius: they are divided, not boxed.
- Control height 50 px (iOS large button); targets ≥ 44 px.
- Elevation: the light on the glass's border (§6) and one shadow, `shadow.glass`, in both modes.

**Screen composition (T4 builds this):**

1. **The month's card** (`.frame-month`). A ring of 240 px (15rem) and, inside it, "Gastaste en diciembre" (`caption`,
   `text.secondary`), the total, and "23 gastos". One `<h1>` holds the label and the total. Under 11rem of room (large text
   on a phone) the ring becomes small, above, and the text takes the card's width.
   **The ring** (`ring.ts`): segments in the API's order, clockwise from the top, 3 units apart. At most six: from the
   seventh category on, the smallest join in the last one, in the ring only; their rows keep their names and take its
   colour. A tiny segment is at least 6 units long, and the larger ones pay for it in proportion. It is `aria-hidden`:
   the rows say the same.
2. **The sheet**, `space.4` below. Title "Por categoría" (`sheet-title`), a `<ul>` of rows: the icon in a 36 px circle
   whose border is the colour of its segment, name (`body`, `text.primary`), and on the right the amount (`amount`)
   over its share (`caption`), both `text.secondary`. **No lines between rows.** On a narrow phone or with larger text
   the amount and the share go under the name, in every row. `category: null` renders "Sin categoría", in
   grey unless it joined the last segment. A share above 0 that rounds to 0 reads "<1 %".
3. **Ink waves** (`aria-hidden`, no pointer events), behind the whole page in every state. They start behind the
   card, 0.19 of its width below its top, and scroll with the page. §6 has the rules.

**States:**

| State | Card | Sheet |
|---|---|---|
| Loading | label; an empty ring, with `skeleton` blocks where the total and the count will be | title + 3 skeleton rows (§16); a soft opacity pulse, none under reduced motion; `aria-busy="true"` and visually hidden "Cargando tus gastos…" |
| Loaded | ring, label, total, count | rows |
| Empty month (`month_total: 0`, no rows) | empty ring, label, `$0` (the true value), "0 gastos" | body text: "Aún no tienes gastos en diciembre." |
| Error | empty ring, label + "—", no count | not rendered — never a fake `$0`. On the waves, under the card: `title` "No pudimos cargar tus gastos", `body` "Revisa tu conexión e intenta de nuevo.", button "Reintentar" |

**Navigation** (`Navigation.tsx`, `frame.css`): one markup, in the order "Resumen", "Gastos", "Agregar gasto", "Cerrar sesión".

- **Phone:** a glass bar at the bottom with the two pages, and a round "+" beside it. It stands clear of the home
  indicator, and the page always scrolls its last content clear of it. A phone lying down keeps the bar. "Cerrar
  sesión" is not in the bar: on the phone its place is the end of Resumen.
- **Mac** (62.5em and wider): a glass sidebar of 232 px, or 80 px with only the icons; it is remembered in the browser.
  Collapsed, each name stays for a screen reader and comes out beside its icon on hover and on keyboard focus.
- An action without a handler has no button. The current page has a fill, an edge and `aria-current`.
- Pages: `/` and `/gastos`, each with its title. After a change of page the focus goes to `<main>`, named after it.

## 5. Motion

| Token | Value | Use |
|---|---|---|
| `duration.press` | 90 ms | press feedback |
| `duration.fast` | 160 ms | hover on the Mac |
| `duration.base` | 240 ms | state swaps |
| `duration.sheet` | 560 ms | sheet entrance |
| `duration.numeral` | 720 ms | number entrance |
| `duration.stagger` | 40 ms | rows |
| `duration.pulse` | 1600 ms | one breath of the skeleton |
| `ease.enter` | `cubic-bezier(0.16, 1, 0.3, 1)` | entrances (GSAP `expo.out`) |
| `ease.press` | `cubic-bezier(0.3, 0, 0.2, 1)` | press |

**The loading skeleton gives way to the data** (`motion.ts`): the real card takes over from the skeleton's at once,
because they are the same; the two sheets cross-fade (0–0.24 s); the number rises from 0 s while the ring draws
itself once around (0.72 s), and the rows come from 0.12 s. Coming back from another page plays nothing. Never fade an element **around** the glass: an ancestor with opacity below 1
becomes the backdrop's root, and the blur loses the waves.
The plan below is the original one; `motion.ts` holds the current times.

**The one orchestrated entrance (plan for T4, `gsap-react`):**

- Runs **once**, the first time the query reaches `success` (keep a `hasEntered` ref). Never on refetch, never for
  loading or error. A refetched total simply updates.
- `useGSAP(() => { … }, { scope: screenRef, dependencies: [isSuccess] })`, `gsap.registerPlugin(useGSAP)`; targets by
  refs or scoped selectors; cleanup is automatic.
- Built inside `gsap.matchMedia()`: the timeline exists only under `(prefers-reduced-motion: no-preference)`. Under
  `reduce` nothing animates: the content is simply there.
- Only `gsap.from()` / `fromTo()` on transform and opacity (`autoAlpha`), so content is visible at rest if
  JavaScript or GSAP fails (`motion.md` §7b). Never animate the waves or the blur.

```
tl = gsap.timeline({ defaults: { ease: "expo.out" } })
0.00  label      from { y: 8, autoAlpha: 0 }, 0.32 s
0.06  numeral    inner span from { yPercent: 100 } inside an overflow-clip line box, 0.72 s   ← the number lands
0.28  sheet      from { y: 32, autoAlpha: 0 }, 0.56 s, ease "power3.out"
0.40  rows       from { y: 12, autoAlpha: 0 }, 0.40 s, stagger 0.04
0.46  meters     (until 0.5.0; now the ring draws itself, see above)
```

Total ≈ 1.2 s, and nothing blocks input while it runs. No count-up of the number: it would show wrong totals for most
of a second and read as a slot machine.

**Press feedback:** CSS only — `:active { transform: scale(0.97) }` over `duration.press` / `ease.press` on the
retry button; `background: button.hairline.bg-pressed`. A row of the list gets the ground of a field
under it, which its text can only gain contrast on; the rows of Resumen are not pressable and have no press state.

## 6. The frosted glass and the ink waves (rules)

- **One glass, written once:** `.frame-glass` in `src/frame/frame.css`. The month's card, the category sheet, the
  navigation, the login form and the login card use it. `src/frame/glass.test.ts` fails if a second one appears.
- **The material:** 38 px blur, saturation 1.5, a tint from corner to corner, a lit border, one shadow. All of it
  tokens (`glass.*`, `shadow.*`). The phone's bar has a denser tint (`nav.tint`), because anything may scroll under it.
- **The light on the border:** a bright point on the top left corner and its answer on the opposite one, still. It is a
  gradient cut to the border on `::after`, never on the glass itself: a mask there would break the blur. A browser
  without `mask-composite` shows a plain border (`shadow.rim`).
- **Solid by default.** The blur comes inside `@supports`, with the `-webkit-` prefix older iPhones need, and
  `prefers-reduced-transparency: reduce` takes it back to `surface.glass`. Written that way round on purpose: a browser
  that does not know the media feature must still get the glass.
- **Never** give an element around the glass an opacity, a filter or a mask (§5).
- **The waves** start behind the card (`waterlineBehind()` in `inkWaves.ts`) and depend only on the card's top and
  width, never on its height, so large text does not move them. A set is five waves without outlines; a very long page
  repeats it after a calm stretch.
- **Text on the glass:** only `text.primary` and `text.secondary`. `text.tertiary` and `text.link` stay off it and off
  the bare waves; "Reintentar" has a solid fill. Red text goes on its own solid surface: the login's field errors use
  the same box as its alert. Guarded by `glass.test.ts`.
- **Changing a `backdrop.wave-*` colour or a `glass.tint-*`** means measuring the pixels again (§17).

## 7. Iconography & imagery

- **Icons:** one family, drawn in the repository: 24 px grid, 1.8 stroke, round caps, one path each. The 30 category icons of the contract are in `src/icons/categoryIcons.ts` (an unknown key shows `tag`) and the navigation's in `src/frame/navigationIcons.ts`. Always beside a name, always `aria-hidden`. Never emoji. The contactless mark is only on the login card.
- No illustration; empty and error states are typographic.

## 8. Voice & microcopy (es-CL)

Tone: direct, calm, "tú". Sentence case. Verb-first buttons.

| Where | String |
|---|---|
| Month label | `Gastaste en {mes}` — e.g. "Gastaste en diciembre" |
| Count | `{n} gastos`, `1 gasto` |
| Navigation | `Resumen`, `Gastos`, `Agregar gasto`, `Cerrar sesión`; the sidebar's button is `Barra lateral` |
| Page titles | `Resumen · Finanzas`, `Gastos · Finanzas` |
| Sheet title | `Por categoría` |
| Null category | `Sin categoría` |
| Days of the list | `Hoy`, `Ayer`, `Lunes 28`; in another month `Lunes 30 de noviembre`; in another year `Miércoles 31 de diciembre de 2025` |
| Search | `Buscar comercio`, `Borrar búsqueda`; heard: `{n} gastos de «{texto}».` and `Hay más en días anteriores.` |
| Older days | `Ver días anteriores`, `Cargando…`; `No pudimos cargar los días anteriores.` |
| Empty list / no match | `Aún no tienes gastos.` / `No encontramos gastos de «{texto}».` |
| Form titles / fields | `Agregar gasto`, `Editar gasto` / `Monto`, `Comercio`, `Fecha`, `Hora`, `Categoría` (`Automática` when new) |
| Form buttons | `Guardar`, `Guardando…`, `Reintentar`, `Cancelar`, `Borrar gasto` |
| Source | `Registrado con el atajo del iPhone`, `Registrado desde un correo`, `Agregado a mano` |
| Closing with changes | `¿Descartar lo que escribiste?` · `Descartar` / `Seguir editando` |
| Save failed / expense gone | `No pudimos guardar el gasto. Revisa tu conexión e intenta de nuevo.` / `Este gasto ya no existe. Se borró en otro lugar.` · `Volver a la lista` |
| Categories failed | `No pudimos cargar las categorías.` · `Cargar categorías` |
| Deleted | `Gasto borrado` · `Deshacer`; refused: `No pudimos borrar el gasto de {comercio}. Sigue en tu lista.`; no answer: `No supimos si se borró el gasto de {comercio}. Revisa si sigue en tu lista.` |
| Rule for a merchant | `¿Usar {categoría} siempre para {comercio}?` · `Usar siempre`; then `Listo. Usaremos {categoría} para {comercio}.` or `Listo. También quedaron en {categoría} {n} gastos que no tenían categoría.`; failed: `No pudimos guardarlo. Intenta de nuevo.` |
| Sign out failed | `No pudimos cerrar tu sesión. Intenta de nuevo.` |
| Share (visible) | `{n} %`, or `<1 %` for a share that rounds to 0 |
| Share (heard) | `{n} % del mes`, or `menos de 1 % del mes` |
| Loading (visually hidden) | `Cargando tus gastos…` |
| Empty | `Aún no tienes gastos en {mes}.` |
| Error title / body / button | `No pudimos cargar tus gastos` / `Revisa tu conexión e intenta de nuevo.` / `Reintentar` |

Amounts: always `Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP" })` → `$13.480`.

## 9. Platform notes

- Import `frontend/tokens/build/tokens.css` once at the app root. Light is `:root`; dark applies under
  `prefers-color-scheme: dark` unless `data-theme="light"`, or always with `data-theme="dark"` on `<html>`.
- Set `<meta name="color-scheme" content="light dark">` and `<meta name="theme-color">` per scheme
  (`surface.base`); `viewport-fit=cover` for the safe-area insets.
- Fonts are self-hosted, never from a font CDN. React: `@fontsource/bebas-neue/latin-400.css`, and one `@font-face`
  in `src/styles/global.css` for Montserrat's variable Latin file (the package's own CSS would ship every subset).
  Django's login page cannot read `node_modules`, so `expenses/static/expenses/fonts/` holds the same Montserrat
  file and its `OFL.txt`, loaded from `login.css` with `font-display: swap`. Bebas Neue is there too, for one word on
  the card after a login (§15), and is downloaded only when the form is sent.

## 10. Never list

- No count-up animation of the total.
- No red/green money colours; no badges, streaks or progress-to-budget rings.
- No chart other than the month's ring, no second hue in it, no legend; no card per category.
- No second kind of glass; no animated blur; no animated waves; no lines between rows.
- No gradient text, no glow blobs, no imported blue/indigo/violet (`ui-ux-pro-max` suggested `#1E40AF` + a green CTA: rejected, off the owner's palette).
- No Inter, no Caveat/Quicksand (also suggested by `ui-ux-pro-max`: wrong voice for money).

## 11. Review of record (phases 0–4; screen review is T4's phase 7)

| Gate | Grade | One line |
|---|---|---|
| 0 Scripts | pass | `build_tokens.py --check` exit 0, no palette warnings · `contrast.py --tokens` exit 0, 64/64 pairs AA in light and dark · `contrast.py --pairs` exit 0, 22/22 glass composites AA |
| 1 Brief & register honoured | A | R2: one bold move (the number), one entrance, press feedback; every S6 item maps to a token or rule |
| 5 Colour & contrast | A− | owner's six colours verbatim; accent 8° from brand hue; APCA advisory note on dark tertiary |
| 13 Slop & originality | B+ | the data-tinted glass is this direction's own idea; risk: glassmorphism is a trend signal, so it is used once and earns its place |

Scripts not runnable yet: `slop_lint.py` and `shoot.py` need the built screen (T4). `design_log.py check` gave 3
warnings at Phase 0 (all light, diagram result form, market fit) — this direction breaks surface (dark), hue family
(blue, not teal-cyan), result form (figure) and composition (type-poster). `plan --record` gave 2 warnings, answered
under Convergence overrides. Second opinion: `ui-ux-pro-max --design-system` agreed on glassmorphism for a finance
dashboard; its palette and fonts were rejected (§10).
Budget: Standard, R2 target 10–15 min; actual ≈ 25 min — the overrun was the glass contrast proof (composite pairs)
and one fetch failure (copilot.money) replaced by Monarch.
Studio test: a studio would sign the number and the restraint; first change they would ask for is to see the bands
behind the glass at real data before trusting the effect. Open items: owner approval; the two proposals in §1.

## 12. Changelog

| Version | Date | Change |
|---|---|---|
| 0.1.0 | 2026-12-30 | initial direction and tokens (T1) |
| 0.2.0 | 2026-12-30 | clear glass over ink waves replaces the frosted glass and the category bands (T8, §14) |
| 0.3.0 | 2026-12-30 | ink waves behind the login, and the contactless card after a successful login (T7, §15) |
| 0.4.0 | 2026-12-31 | the total on a glass card; one frosted glass for everything; the login card stays and becomes the month's card (T11, §17) |
| 0.5.0 | 2026-12-31 | the total inside a ring of the categories, icons, light on the glass's borders, the navigation and the page Gastos (§18) |
| 0.6.0 | 2026-12-31 | the list of expenses with its search, signing out, and the login card that grows into the month (T5 and T8, §19) |
| 0.7.0 | 2026-12-31 | the form to add and edit an expense, and the notices to undo a deletion and to keep a category for a merchant (T6 and T7, §20) |

## 13. Review of record — the dashboard screen (T4, phase 7)

> History. What it says about the frosted glass, its glow and the category bands was replaced by §14.

Built in `frontend/src/dashboard/` and reviewed on 2026-12-30 from the review data mode
(a development-only demo mode, removed since).

| Gate | Grade | One line |
|---|---|---|
| 0 Scripts | pass | `slop_lint.py frontend/src` grade **B** (3 MED, all `glassmorphism` on the one sheet: earned, the data bands sit behind it) · `contrast.py --pairs` exit 0, 17/17 AA (dark-glass tertiary and link pairs removed, §6) · `shoot.py` exit 0 for loaded, empty and error, dark and light (error was exit 1 before decision 3) |
| 1 Brief & register honoured | A− | the number is the screen at 68 px on the phone (4.5× body) and 103 px on the Mac (6.9×); one entrance; press feedback |
| 6 Accessibility | A− | one `h1` holds label and total; `role="meter"` per row named "Supermercado: 67 % del mes"; `aria-busy` + hidden "Cargando tus gastos…"; error in `role="alert"`; focus ring from `color.focus`; 50 px retry target; no sideways scroll at 375 px |
| 13 Slop & originality | B+ | the glass is tinted by the month's own categories; nothing else competes with the number |

**Decisions made while building (against §4–§5, for the owner to confirm):**
- The entrance animates the number, the rows and the meters only. The label and the sheet are already on screen in the
  loading state, so tweening them from `autoAlpha: 0` would make them blink out and back in when data arrives.
- The backdrop bands sit exactly behind the sheet instead of starting `space.7` above it: above the glass they would
  show as sharp stripes, and §1 says the bands are "invisible as shapes".
- Under a failed **refetch** the last good data stays on screen; the error state is only for "no data at all".
- The sheet title uses the display face, as §3 says (since decision 6: Bebas Neue, `typography.sheet-title`).

**Owner decisions after the first review (2026-12-30).** These supersede §2 (`glass.fill` 85 %) and §4 (the sheet
"runs to the bottom edge" and the error row) where they disagree.

1. **Sheet height: "Ajustada al contenido".** The sheet ends right after its last row on the phone too, with all four
   corners rounded in every state that shows it (loading, loaded, empty). The bottom safe-area inset moved from inside
   the glass to the screen's bottom padding (`env(safe-area-inset-bottom) + space.10`).
2. **Glass glow: "Más brillo".** Dark `glass.fill` is **65 %** (`color.alpha.glass-dark`; it was 85 %, then 82 %,
   which was barely visible). The bound is now `text.secondary` over the brightest band: 4.65:1 on the worst-case
   composite `#385b71` (62 % would give 4.32:1). This needs the rule in §6: `text.tertiary` and `text.link` are never on
   the dark glass; their dark-glass pairs were removed from `contrast-pairs.txt` with the reason. `contrast.py --tokens`
   64/64 and `--pairs` 17/17 pass. Light mode is unchanged (white at 62 %). Non-text on the glass, at 82 % → 65 %:
   the meter fills against their opaque track do not depend on the glass (chart.1 6.67:1, chart.2 6.36:1, chart.3
   3.53:1, chart.4 2.54:1, chart.none 1.77:1, the last two below 3:1 as before, with the amount beside each meter giving
   the value); the track against the glass over the celeste band goes from 1.11:1 to 1.70:1 and over `backdrop.4` from
   1.17:1 to 1.02:1; the sheet rim against the glass goes from 1.48:1 to 1.38:1 over the celeste band (worse) and stays
   about 1.5:1 elsewhere. The rim is a specular edge, not a required boundary: the sheet is separated by its tint.
3. **Error state: "Mantener \"Gastado en\" + \"—\"".** The hero keeps its shape: the label "Gastado en {mes}" and a
   poster-scale em dash in `text.tertiary` at `typography.numeral`, `aria-hidden`. Below it the message (the `h1`, in
   `role="alert"`), the help line and "Reintentar". No amount is ever shown. `shoot.py` now exits 0 for error, dark and light.

**After the independent verification (V1, 2026-12-30).**

4. **Share as text: "Sí, mostrar el %"** (owner, example "Supermercado 56 %"). The verifier found the faintest meter
   fills below 3:1 against their track (`chart.none` 1.39:1 in light), so sighted users had no readable share. Each row
   now writes it after the name, quieter than the amount, which stays the row's strongest element. It is formatted as
   an es-CL integer plus a no-break space and `%`, as §8 writes it; Intl's percent style is not used because ICU data
   differs between engines (Node gives "56%"). The bars and the glass are unchanged.
5. **Fixes from V1:** the month label names the month the data was **fetched** in (`dataUpdatedAt`), so a December
   total never appears under "enero" when the January refetch fails (I1); the numeral's floor is
   `min(4.25rem, 22cqi)` (long: `min(3.5rem, 17.5cqi)`), so `$888.888` and `$12.500.000` fit at 320 px (275 and 279 px
   in a 286 px box, measured in Chromium) while 360 px and wider keep 68 and 56 px (M1); "Reintentar" stays mounted and
   focused and reads "Reintentando…" while it works (M2); a retry while offline keeps the error and its message, and
   recovers when the network returns (M3); a 403 stays in the loading state while the browser goes to the login page
   (M4); the meter width is tested (M6); a real category named "Sin categoría" no longer shares a React key with the
   uncategorized row (M7).

6. **Typeface: Bebas Neue + Montserrat** (owner, 2026-12-30, column B of the sampled pairings): "dale, usemos Bebas
   Neue + Montserrat, pero no me gusta como se ve el iniciar sesion tan grande lo haria mas pequeño usaria Montserrat".
   Montserrat is a brand choice the owner fixed, not a default. Bebas Neue sets the total, the error dash and "Por
   categoría"; Montserrat everything else, and the whole login page, whose `h1` "Iniciar sesión" is now 28 px bold in
   sentence case. And on the total: "y tambien haria un poco mas pequeño lo gastado en el mes, si resalta harto, pero
   unos px mas pequeños estaria bien" — about 100 px at 375 px, proportional at other widths.

**Gate 14 (studio crit), scored alone:** `crit_board.py` found no earlier scored page to compare with. Rescored after
the glass went to 65 %.

| Axis | Score | Why |
|---|---|---|
| Idea | 4 | the glass glows with the month's own spending mix; only this data can light it |
| Memorability | 4 | three seconds on it leaves "a huge white number on ink" |
| Imagery & craft | 4 | at 65 % the dark glass glows celeste under the biggest category and grey under the rest; the sheet ends with its content; the faintest meters (`chart.4`, `chart.none`) stay low-contrast against the track |
| Type & rhythm | 4 | tall condensed Bebas against round Montserrat, a 5.9× scale jump at 375 px, a quieter even list below |
| Completeness | 5 | every string is real es-CL copy; all four states are built, and every share is written, not only drawn |
| Interaction | 3 | an Operate read-out (I2): retry and press feedback are the only interactions, by design |
| **Total** | **24 / 30** | rescored after V1: unchanged. The written share and the fixes make the screen more correct, not more memorable; below A+ only because interaction is I2 by design (was 23 at 85 % and 82 %) |

**Studio test.** 1) A studio would sign the number and the restraint; the first change they would ask for is a stronger
glow in dark mode. 2) Without a logo it reads as an iOS-native money app, not as any one competitor. 3) The month
total, which is the brief's memorable thing. 4) The boldness is spent once, on the number. 5) Removed: the sheet
tween of the entrance (see above).

**Not verified:** a real iPhone (Safari `-webkit-backdrop-filter`, safe-area insets on a notched screen),
`prefers-reduced-transparency` in a browser that supports it, landscape, and the largest text sizes.

## 14. Review of record — clear glass over ink waves (T8, 2026-12-30)

> Superseded by §17: the sheet is frosted again and the lens is gone. Kept as a record.

**Owner's decision.** Asked for "el liquid glass dcomo ios en clear"; after seeing three samples: "dale, vamos con el
clear sobre olas de tinta". This replaces the frosted sheet, the category bands and decision 2 of §13 ("Más brillo").

**Choices made while building, for the owner to see:**
- The rim reads outwards, not inwards as in the sample (§6): the inward version left dark blobs under some row counts.
- The sample's thin celeste lines on the wave crests are gone: across a row name they looked like a strikethrough.
- The third dark wave is `#2a5d74`, a touch darker than the sample's `#2c6078`, so `text.secondary` passes on it bare.
- Light mode: the three faintest meter fills (`chart.3`, `chart.4`, `chart.none`) went one slate step darker.

**Text, worst pixel actually rendered** (text hidden, every pixel inside its box compared; Chromium and WebKit; 320 px,
375 px, landscape and desktop; loaded, 1 row, 14 rows, empty, error, loading):

| Text | Dark | Light |
|---|---|---|
| `text.primary` on the sheet | 7.54:1 | 12.94:1 |
| `text.secondary` on the sheet | 5.61:1 | 8.50:1 |
| the total | 12.86:1 | 14.81:1 |
| month label | 7.64:1 | 6.44:1 |
| error title / help line / "Reintentar" | 8.85 / 6.59 / 10.16:1 | 12.81 / 8.41 / 6.66:1 |

**Meters, before → after** (before = frosted sheet, Chromium; "sheet" = the pixels 2 to 3 px outside the bar, worst case):

| Pair | Dark | Light |
|---|---|---|
| fill 1 on its track | 6.67 → 10.16 | 3.95 → 5.31 |
| fill 2 on its track | 6.36 → 9.68 | 5.15 → 6.93 |
| fill 3 on its track | 3.53 → 5.37 | 2.68 → 5.05 |
| fill 4 on its track | 2.54 → 3.86 | 1.82 → 3.61 |
| fill "Sin categoría" on its track | 1.77 → 2.70 | 1.39 → 2.45 |
| fills against the sheet (1, 2, 3, 4, none) | 3.89, 3.71, 2.06, 1.52, 1.03 → 4.75, 4.53, 2.51, 2.39, 1.26 | 4.51, 6.16, 3.21, 2.18, 1.66 → **3.68, 4.80**, 3.50, 2.76, 1.70 |
| track against the sheet, worst pixel | 1.00 → 1.06 | 1.08 → 1.12 |
| track outline against the sheet | none → 1.72 | none → 1.36 |

Two values went down, both in light mode: fills 1 and 2 against the sheet, because the waves are darker than the old
frosted white. Both stay above 3:1 and both gained against their track. "Sin categoría" is still below 3:1 against its
track; its share is written beside it.

**Drawing time at 3x** (Apple silicon Mac): 335 px phone sheet, median 15 ms in WebKit and 16 ms in Chromium;
landscape 22 and 20 ms; phone sheet with the CPU slowed 4×, 63 ms. One drawing per change; two on a normal load (the
loading sheet, then the loaded one), plus one if a late font changes the row height; none on scroll or when only the page height changes. After a rotation, a refetch
from 5 to 7 rows and a theme change, the lens was pixel-identical to one drawn on a fresh load, in both engines.

**Gate 14 (studio crit), rescored:**

| Axis | Score | Why |
|---|---|---|
| Idea | 3 | was 4: the glass no longer carries the month's own data. Ink and clear glass is a coherent image, but the waves would suit another app |
| Memorability | 5 | was 4: the number standing on moving ink is recognisable in one glance |
| Imagery & craft | 4 | the bend is clean at every size tested; not 5 until it is seen on a real iPhone |
| Type & rhythm | 4 | unchanged |
| Completeness | 5 | the backdrop holds in loading, loaded, empty and error, with a solid fallback |
| Interaction | 3 | unchanged: a read-out (I2) by design |
| **Total** | **24 / 30** | unchanged in total: it gained presence and lost the data-tinted idea |

Scored by the agent that built it, without an outside view.

**Not verified:** a real iPhone (Safari, memory, toolbar movement); `prefers-reduced-transparency` in WebKit (checked in
Chromium only); the largest text sizes.

## 15. The login: ink waves and the contactless card (T7, 2026-12-30)

**Owner's decision.** "megustaria que el iniciar sesion tenga una animacion al oprimir entrar [...] y pasara a la
siguiente pagina para eso usa gsap"; after five prototypes: "dale, vamos con la tarjeta sin contacto".

**What it says.** Paying by phone is how the expenses get here, so entering looks like one payment: the sheet becomes
a card, its waves light up one by one, a check appears, and that card gives way to the month's card (§18).

| Time | What moves |
|---|---|
| 0.00 | the form's content and the heading fade |
| 0.08–0.44 | the form closes to the card's height (`scaleY`) and one glass fades out as the other fades in |
| 0.40–0.72 | the three waves light up, 90 ms apart |
| 0.46 | the card tilts back 14° |
| 0.70–1.04 | the check grows, then its tick is drawn |
| 1.12–1.58 | the card goes up and grows into the month's card, one glass in the other's place |
| 1.38–2.12 | the total appears, the ring draws itself once, then the categories and the navigation arrive (§19) |
| 1.32–1.56 | without the month's data in time: the skeleton appears instead |
| 1.12–1.56 | when `next` leads somewhere else, Gastos included: the card leaves upwards |

**Rules**
- Only after a login, never for a wrong password. Leaving is capped at 2.4 s after the server's answer, even if the
  animation stalls, and the page is then put in its final state. `prefers-reduced-motion`, or no GSAP: straight to the dashboard.
- Django decides the destination. The page follows Django's redirect and never reads its own `next`.
- The card is the page's own glass in both modes. It names no bank or card
  network, and it is `aria-hidden`: it repeats what the page already said.
- What only the login shows scales with the card (`cqi`) and stops growing with the text size. A long
  username ends in an ellipsis before the check.
- The form is on the glass; its fields are more opaque, and its errors solid. "Finanzas" (`text.tertiary`) and the heading stand above the waves' crests.
- **One source for the waves:** `frontend/src/glass/inkWaves.ts`. `npm run sync:login` writes Django's copy, and GSAP's
  and Bebas Neue's; `frontend/deploy/loginAssets.test.ts` fails when a copy is out of date. The waterline comes from
  `waterlineBehind()` in the same file, and the card's shape from `src/frame/frame.css`; the same test covers both.
- **The first frame already has the waves.** `src/frame/firstFrame.ts` is bundled into a small inline script in the
  built `index.html`; React replaces its drawing. A future Content-Security-Policy must allow it (hash).

**Copy added:** `Verificando…` while the server answers; `No pudimos iniciar sesión. Intenta de nuevo.` when the
request itself fails (not for wrong credentials, which keep Django's message).

**Measured** (Chromium and WebKit): the waves are identical on both pages at 320, 375, 812 and 1440 px wide; worst text
contrast 5.31:1 (the button, light), 5.94:1 on the card; frames without waves between the pages, 31 of 32 logins before
the inline script and 0 of 32 after.

**Not verified:** a real iPhone (password saving, the keyboard closing under the card, back gesture), a screen reader,
and the largest text sizes.

## 16. The skeleton: no empty moment (T9, 2026-12-30)

The skeleton takes over from the login card, stays while the page changes, and gives way to the data in place.

- **One source.** `src/frame/skeleton.ts` (the shape) and `src/frame/frame.css` (its boxes, shared with the real screen).
  The login page, the first frame of `index.html` and React all use them. `npm run sync:login` writes Django's copies;
  `loginAssets.test.ts` fails when one is out of date.
- **It invents nothing:** the month label and "Por categoría" are true; the rest are blocks without text. It is
  `aria-hidden`; a screen reader hears "Cargando tus gastos…".
- **The pulse follows the clock**, so it carries on from one page to the next.
- **Preload.** Once Django accepts the login, `preload.js` reads the page `fetch` already received and preloads its
  `/assets/` files during the card. The login never waits for it.
- **No screen where only a reload helps** (T10). Every wait has a limit, and after it there is an error and a button:
  a login try, 20 s; the month's data, 16 s for all its automatic retries together (20 s with the last pause); the move
  from the login to the dashboard, or from an expired session to the login, 15 s. A move that is only slow still
  arrives after its limit; the next tap gives it up. Chromium shows its own error page when a move fails.
- **If the main script fails**, or has not run after 15 s, the first frame shows the error state itself, with
  "Reintentar" (it reloads the page).
- **Rows with large text.** The amount moves to its own line when the name's longest word does not fit beside it. A
  word breaks only when it is wider than the whole row.

**Measured** (production build, real Django, Chromium and WebKit, 375 px, dark and light; warm cache, empty cache,
slow network; after the login and opening `/` directly): 0 ms without card, skeleton or data in every recording,
layout shift 0. From leaving the login to React on a slow 4G: about 1340 ms without the preload, about 50 ms with it.

**Not verified:** a real iPhone and a real screen reader. At 320 px and 200 % text, "Entretenimiento" and
"Supermercado" are wider than the row and still break.

## 17. The month's card, on frosted glass (T11, 2026-12-31)

**Owner's decision.** After seeing the four screens before and after: "dale, lo apruebo así, con la tarjeta del login
quedándose" and "dale, apruebo los cinco cambios". This replaces the clear sheet of §14 and its lens (canvas, tokens
and tests removed).

**What changed.** The total stands on a card; card, sheet, login form and login card are one frosted glass (§6); no
lines between rows and 4 px meters; "Por categoría" in Montserrat; the waves start behind the card; and the card of the
login stays, and becomes the month's card (§15).

**The page change.** The login card is laid out in the month card's place from the start and a transform holds it over
the form, so it ends without one, on whole pixels. The login page keeps the skeleton over the card, because the
dashboard paints its sheet over the card's shadow. Measured with the settled login page against the dashboard's first
screen, at five sizes and both modes: 0 pixels differ in WebKit; in Chromium, 0 where the column starts on a whole
pixel, and otherwise only the smoothing of some letter edges (up to 0.13 % of the pixels).

**Contrast, worst rendered pixel** (Chromium and WebKit; 320, 375, 812 landscape and 1440 px; 1, 2, 5 and 12 categories).
The dark tint is deeper than in the approved picture for these to pass; no text size changed.

| What | Dark | Light |
|---|---|---|
| Month label | 7.95 | 11.47 |
| Total | 7.03 | 13.86 |
| Total, 9+ characters | 7.03 | 13.51 |
| Error dash | 5.24 | 9.10 |
| "Por categoría" | 5.91 | 14.22 |
| Category name | 5.93 | 13.83 |
| Share | 4.55 | 9.06 |
| Amount | 4.92 | 8.87 |
| Empty month | 4.55 | 8.90 |
| Error title (waves) | 6.21 | 10.58 |
| Error body (waves) | 4.63 | 7.32 |
| Login label | 4.91 | 9.16 |
| Typed text | 11.40 | 17.19 |
| Login alert and field errors | 7.08 | 6.68 |
| Login button | 10.16 | 5.31 |
| Field border / glass | 4.03 | 3.72 |
| Field border / field | 6.93 | 4.68 |
| Invalid border / glass | 3.75 | 5.87 |
| Focus ring / glass | 4.21 | 3.85 |
| Meter 1 / track | 3.35 | 3.21 |
| Meter 2 / track | 4.12 | 7.32 |
| Meter 3 / track | 5.22 | 4.79 |
| Meter 4+ / track | 4.58 | 3.66 |
| Sin categoría / track | 3.16 | 3.01 |
| Track / glass (decorative) | 1.10 | 1.13 |

The track is decorative: the share is written beside it and is the meter's accessible value.

**Smoothness.** Login animation in Chromium with the CPU 4 times slower, 6 runs each: median 16.7 ms and 95th
percentile 16.8 ms before and after; no frame over 20 ms after.

**Recordings** (production build, real Django, 375 px, dark and light; warm cache, empty cache, slow network; after
the login and opening `/` directly; both engines): 24 of 24 without an empty moment, layout shift 0, card and sheet in
one place throughout.

**Not verified:** a real iPhone. Playwright's WebKit does not paint `backdrop-filter`, so how the blur looks and what it
costs was only seen in Chromium. Autofill colours were not rendered either: the field is solid `surface.base` then,
and that pair is checked by tokens.

## 18. The ring, the icons, the lit borders and the navigation (T4 of expenses-ui, 2026-12-31)

**Owner's decision.** The owner chose the ring, the bar and sidebar, the icons and the light on the borders on
approved pictures. This reverses "no chart, no donut" (§1, §10): the ring does not compete with the total, it goes around it.

**The login card** no longer *becomes* the month's card (§17): the new card has another shape, so the login card goes
to its place and grows into it (§19).

**The waves stay still** from page to page: the waterline counts from 56 px or lower, so the Mac's card, which stands
higher beside the sidebar, does not move it.

**Contrast, worst rendered pixel** (full Chromium; 320, 375, 812 landscape, 1280 and 1920 px; 12 categories, a long
total, empty, error and Gastos; the navigation at every 45 px of scroll). The approved picture's ring colours were
moved until each one passed 3:1.

| What | Dark | Light |
|---|---|---|
| Month label | 7.88 | 10.25 |
| Total | 9.15 | 14.98 |
| Total, 9+ characters | 9.01 | 15.12 |
| Count | 6.91 | 9.63 |
| Error dash | 7.43 | 9.78 |
| "Por categoría" | 6.00 | 13.93 |
| Category name | 6.20 | 13.96 |
| Amount | 5.87 | 9.08 |
| Share | 6.51 | 9.30 |
| Empty month | 4.83 | 9.04 |
| Error title (waves) | 6.21 | 10.72 |
| Error body (waves) | 4.63 | 7.33 |
| Navigation labels, over anything scrolled | 4.84 | 5.31 |
| Navigation icons | 4.75 | 5.31 |
| Category icon / its circle | 4.67 | 17.17 |
| Circle / glass | 5.52 | 3.68 |
| Segment 1 / glass | 8.70 | 10.04 |
| Segment 2 / glass | 7.42 | 7.82 |
| Segment 3 / glass | 6.34 | 6.01 |
| Segment 4 / glass | 5.52 | 4.76 |
| Segment 5 / glass | 4.82 | 3.85 |
| Segment 6 / glass | 4.25 | 3.22 |
| Sin categoría / glass | 3.92 | 3.74 |

The dark tones 4 to 6 are close to each other. The gap between segments and the list under the ring carry the
difference, not the hue.

**How to measure:** Playwright's headless shell does not always paint `backdrop-filter`; launch the full build
(`channel: "chromium"`). Its WebKit never paints it.

**Not verified:** a real iPhone (the bar over Safari's own, the home indicator, the cost of the blur while scrolling)
and a real screen reader.

## 19. The list of expenses, signing out and the end of the login (T5 and T8 of expenses-ui, 2026-12-31)

**The list.** One sheet of glass with every day in it. A day is a quiet line with its total; what separates two days
is room, not a line. The badge has the glass's border, not a segment's colour: there is no ring here to match. The
merchant takes one line and ends in an ellipsis; at 320 px and with large text the amount goes under it. Days and
hours are Chile's, whatever the device says.

**Older days** load with a button, not while scrolling: it works the same with a keyboard and a screen reader, and the
end of the page can be reached. The focus goes to the first day that came. **The search** needs no button: it waits
for a 300 ms pause, keeps the last results until the new ones arrive, and says how many it found.

**Signing out** stands at the end of Resumen on the phone and at the bottom of the sidebar on the Mac. When a session
ends, by this button or by itself, the page shows only its skeleton while the login comes, and forgets what it had
loaded. A page that the back button brings back starts from nothing.

**The end of the login.** The card *becomes* the month: 0.9 s from the check to the finished picture. The login asks
for the month while the card plays. In time, it draws it (`src/frame/month.ts`, which `month.test.tsx` holds equal to
React's) and hands it to the next page through this tab's storage; the first frame reads it once, deletes it and opens
with the same picture, so the ring is never drawn twice. Late or failed, the skeleton holds and the dashboard loads, or
says that it could not. Card and month card grow by `scale` only; the text appears when the scale is all but 1.

**Contrast, worst rendered pixel** (as in §18, over the whole length of the list):

| What | Dark | Light |
|---|---|---|
| Day | 4.61 | 7.86 |
| Total of a day | 5.35 | 7.93 |
| Merchant | 6.01 | 12.57 |
| Category | 4.70 | 8.69 |
| Amount | 4.69 | 7.83 |
| Search placeholder | 7.79 | 11.04 |
| Sign out (phone) | 11.16 | 8.63 |

The category's caption is the secondary text with 15 % of the primary: alone it fell to 4.49 on the lightest wave.

## 20. The form and the notices (T6 and T7 of expenses-ui, 2026-12-31)

**The form** (`ExpenseForm.tsx`) is a native modal `<dialog>` with one sheet of the glass, as dense as the bar because
there is text behind. The page goes back under `surface.base` at 60 %. On the phone it stands at the bottom, near the
thumb, inside the part of the screen that the keyboard leaves free; on the Mac, in the middle. The form scrolls, the
page does not. Its fields and its button are the login's. Date and hour are two fields, side by side while both fit
whole. The amount gets its separators while it is typed. It is
in whole pesos: a comma, or a dot typed at the end, stays with up to two digits and is dropped when the field is left;
with three, it was separating the thousands. Typed and pasted give the same. An error is red text on its solid ground, under its field.

- The question about unsaved changes takes the place of the buttons. It is not another window.
- "Borrar gasto" is a hairline button beside the source. It is not red: it can be undone.
- After saving, the form stays until the page has the new values, 4 s at most.

**The notice** (`NoticeBar.tsx`): one at a time, above the bar, announced without taking the focus. In the order of the
keyboard it is just before the page, so from the start of the page it is one step back. What has the focus is scrolled
clear of it. Its time (6 s for a deletion, 8 s for the rest) stops while it has the focus or a moving pointer, or
while the form covers it, and starts again with each Tab.

- **A deletion** is sent when its notice ends; until then the list and the month are drawn without the expense. A
  second deletion or signing out sends the first. Closing the page forgets it, and the expense stays.
- While a deletion is on its way, the month is not asked for: nobody could tell if the answer still counts the expense.
  Without an answer, the list is asked again and the notice only says what is known.
- When everything on the list has been deleted and there are older days, they load by themselves.
- **A question about a merchant** goes away when its expense is saved again, on the screen or in its turn. If it was
  already accepted, the save waits for its answer: the API uses the merchant that the expense has at that moment.
- Whatever else has something to say waits for a deletion: its "Deshacer" is not taken away.

**Motion:** both come up 12 px while they appear, `duration.base`. Nothing plays when they leave, nor under reduced
motion.

**Contrast, worst rendered pixel** (five sizes, both modes, over the length of the list; Chromium, because Playwright's
WebKit does not paint the blur):

| What | Dark | Light |
|---|---|---|
| Form: title | 14.41 | 17.85 |
| Form: label, source | 10.72 | 11.73 |
| Form: field's text | 15.32 | 18.50 |
| Form: field's border / glass | 8.64 | 4.83 |
| Form: error | 7.08 | 6.68 |
| Form: main button | 10.16 | 5.31 |
| Hairline button: text | 7.89 | 5.85 |
| Hairline button: border / glass | 8.18 | 5.13 |
| Notice: text | 12.95 | 18.05 |
| Row under the pointer: amount | 10.49 | 12.04 |
