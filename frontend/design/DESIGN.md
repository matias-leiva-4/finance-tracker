# Finance tracker — DESIGN.md

> The source of truth for how the dashboard looks, feels and moves. T4 (and any later screen) loads this first.
> Raw values live in `frontend/tokens/*.json` (DTCG); this document explains **why**. UI code uses only the
> compiled variables in `frontend/tokens/build/tokens.css` (semantic and component names, never primitives).

## 0. Status

| Field | Value |
|---|---|
| Version | 0.1.0, **awaiting the owner's approval of the direction** |
| Owner | Owner of the repository (directs); agents write (S7) |
| Last reviewed | 2026-12-30 |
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
| Monarch-style dashboards let charts compete with the total | no chart, no donut: a ranked list with one thin meter per row | category rows |
| The owner asked for liquid glass; glass over a flat colour is just a tinted card | the glass sheet sits over bands painted from the month's own categories, so what refracts through it is the data | `color.backdrop.*` |

**Attributes / anti-attributes:**

| We are | We are not | Visual consequence |
|---|---|---|
| Immediate | Busy | one number at poster scale; no cards, charts or badges competing |
| Calm, private | Alarming, gamified | owner's ink and slate; one celeste accent for the biggest category and the one action; no red or green for money |
| Native to the iPhone | Web template | Montserrat for UI text (the owner's choice, §3), capsule controls, a glass sheet with a 30 px radius concentric with the screen corner |

**Direction: "Tinta y vidrio" (ink and glass)** — the typographic gravity of a newspaper's one-fact front page ×
the owner's blue-slate ink palette × an iOS 26 glass sheet that the month's categories shine through.

The month total is set in Bebas Neue at poster scale, flush left, on the owner's darkest ink
(`#06141B`). Below it, one liquid-glass sheet holds the breakdown: a ranked list, a name and an amount per row, and a
thin meter showing that category's share of the month. Behind the sheet, invisible as shapes, sit vertical bands, one
per category, as wide as its share and coloured by rank (celeste for the biggest, then the owner's slates). The glass
blurs them into a soft horizontal light: a month dominated by Supermercado makes the glass glow celeste; a spread-out
month makes it grey. The glass is tinted by your month.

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
| R6 | Maison de Verre, Pierre Chareau, Paris 1932 (glass-block facade) | architecture | glass that passes light and colour but not shapes: what is behind reads as a glow | the data bands behind the glass |
| R7 | SBB / Swiss railway departure boards | signage | a number set to be read in one glance from far away; tight figures, nothing decorative around it | hero numeral |
| R8 | A newspaper front page that runs a single figure as its headline (Schibsted's Aftenposten / VG tradition) | print | headline weight for one fact; the figure carries the page | typeface choice, scale |

**Alternative considered — "Libreta" (R1 Utility, one register down)**: light surfaces only, no glass and no blur;
the total at `h1` scale (~40 px) above a dense table of categories with amount, share and count; motion limited to
state changes, no GSAP. It costs about half of T4's styling time and has no transparency fallbacks to maintain. Not
chosen: the owner asked for liquid glass and for the number as the hero (S6b–c), and a 40 px total stops being the
thing you remember. Choose it if the glass ever feels slow on the phone.

**Imagery art direction:** no photographs, no illustration. Anchor type: **type as image** — the month total.
Photographs needed: no — the anchor is the number; the only other "image" is the blurred data bands, drawn from tokens.

**Register techniques used** (`expression-register.md` §7, R2 row): poster-scale display type for one element; one
orchestrated entrance; press feedback. Off-row, justified: a translucent material (liquid glass) — owner's request,
with solid fallbacks.

**Signature interaction:** none owed (Operate surface; `interaction-depth.md` §3). The read-out is the screen; retry
on error is the only action. Result form: **figure** — the answer is one number.

**Proposals to confirm** (not stated by the owner):
- The meter shows each category's **share of the month total** (not its size relative to the biggest category) — so the meters of all rows add up to the whole month. Owner confirms at check-in.
- The screen follows the phone's light/dark setting; dark is the designed signature mode. Owner may prefer dark always.

**Convergence overrides** (warnings in `design/convergence-warnings.json`):
- **opening** (`h-left;panel-under` matches another industry's page): an Operate screen on a 375 px phone has one column, and the breakdown can only sit under the figure it breaks down. The departure from the market's `h-none` opening is because the market line comes from marketing heroes; here the "heading" is the data. The repeat is not the skill's habit (heading + tool panel): there is no tool and no panel of controls, only the number and its parts.
- **market fit** (4 departures): each is written under "Departs on:" with the brief item that buys it (S6b palette, S6c number, S6d motion, iOS layout). Before this answer the direction departed on 7 axes; it moved back to the market on chroma (achromatic), density (medium) and controls (hairline).
Placed: one screen, two regions (hero, sheet). The screen ends on the last category row; there is no next step to push.

**Design principles:**
1. *The number first* — when anything competes with the month total for size, weight or colour, the number wins.
2. *Glass is a material, not a decoration* — glass is used once (the sheet) and only where something sits behind it; when glass and legibility conflict, legibility wins and the solid fallback is used.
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
| `surface.glass` | `#ecf1f3` | `#11212D` | **solid** fallback of the glass sheet |
| `glass.fill` | white / 62 % | `#11212D` / 85 % | translucent sheet tint under `backdrop-filter` |
| `glass.rim` / `glass.sheen` | white / 75 % · / 90 % | ink-white / 14 % · / 22 % | 1 px edge and inset top highlight (the specular edge) |
| `text.primary` | `#06141B` | `#eaeff1` | the number, row names |
| `text.secondary` | `#253745` | `#CCD0CF` | amounts, state body |
| `text.tertiary` | `#4A5C6A` | `#9BA8AB` | month label, captions |
| `text.link` | `#005e83` | `#80c8ee` | retry label |
| `action.primary` | `#00739f` | `#80c8ee` | hairline button border, focus |
| `chart.1…4`, `chart.none`, `chart.track` | celeste, then slates | celeste, then slates | row meters, ranked; `none` = Sin categoría |
| `backdrop.1…4`, `backdrop.none` | pale celeste, light slates | celeste, slates | bands behind the glass, ranked like the meters |
| `border.subtle` | `#d9dfe2` | `#253745` | row dividers |

**Dark mode rules:** elevation by lightness (the glass rim and sheen, no shadow), text off-white `#eaeff1`, accent at
`brand.6`. Dark is its own palette, not an inversion.

**Contrast policy:** WCAG 2.2 AA for every text role, verified twice: `contrast.py --tokens` (every text role × every
surface, both modes) and `contrast.py --pairs design/contrast-pairs.txt` (every text role on the **worst-case glass
composite**: the glass tint alpha-blended without blur over the brightest band in dark mode and the darkest band in
light mode; blur only averages toward these values). Results in §11. APCA is advisory here: dark `text.tertiary`
(owner's `#9BA8AB`) reads APCA Lc 53 — fine for the 15 px medium month label by WCAG (7.6:1), not for long text, so
tertiary is never used for paragraphs.

## 3. Typography

| Role | Family | Why this face | Weights loaded |
|---|---|---|---|
| Display (the number, the error dash, the sheet title) | **Bebas Neue** (OFL-1.1, `@fontsource/bebas-neue`) | the owner's choice (2026-12-30, from four sampled pairings: "dale, usemos Bebas Neue + Montserrat"). A condensed display face with one weight and capitals only: the total stands tall and narrow, so it reads at poster scale in less width; its figures are tabular (every 8-character total is 2.988 em) | 400 only, Latin; `font-synthesis: none` so the browser never fakes a bold |
| Text / UI | **Montserrat** (OFL-1.1, `@fontsource-variable/montserrat`) | the owner's choice, fixed by the owner with the display face; it replaces the earlier "SF on purpose" reason (the screen no longer imitates the OS). A geometric sans that pairs with Bebas Neue's geometry; it has lining tabular figures (`lining-nums tabular-nums` on amounts and shares). It is wider than SF, checked with long names at 320 px | variable 100–900, Latin subset only (40 KB); 400, 500, 600 and 700 used |

**Scale:** Operate, ratio ≈ 1.2 on a 17 px Montserrat body. The numeral is outside the scale: it is the one bold move.

| Token | Size | Line-height | Tracking | Use |
|---|---|---|---|---|
| `typography.numeral` | `clamp(2.5rem, 30cqi, 10.25rem)`, Bebas 400 | 0.92 | 0 | month total up to 8 characters (`$450.000`): 86 px at 320, 100 px at 375, 163 px on the Mac. Proportional to the hero width, about 100 px at 375 by the owner's word: "y tambien haria un poco mas pequeño lo gastado en el mes, si resalta harto, pero unos px mas pequeños estaria bien" |
| `typography.numeral-long` | `clamp(2rem, 24cqi, 8.25rem)`, Bebas 400 | 0.92 | 0 | 9+ characters (`$1.250.000`), picked by `formatted.length`; `$12.500.000` is 273 px in the 286 px hero at 320 |
| `typography.title` | 20 px Montserrat bold | 1.2 | −0.01em | state headings ("No pudimos cargar tus gastos") |
| `typography.sheet-title` | 26 px Bebas 400 | 1 | 0.02em | "Por categoría", shown in capitals by the face; the text stays sentence case |
| `typography.heading` | 28 px Montserrat bold | 1.15 | −0.01em | the Django login `h1` "Iniciar sesión", sentence case (owner: "no me gusta como se ve el iniciar sesion tan grande lo haria mas pequeño usaria Montserrat") |
| `typography.body` | 17 px | 1.4 | 0 | row names, state body |
| `typography.amount` | 17 px semibold | 1.3 | 0 | row amounts, with `font-variant-numeric: lining-nums tabular-nums` |
| `typography.label` | 17 px semibold | 1.2 | 0 | button |
| `typography.caption` | 15 px medium | 1.35 | 0 | month label |

**Rules:** `cqi` needs `container-type: inline-size` on the hero wrapper. The number never wraps (`white-space:
nowrap`). Both stacks fall back to the system face (`-apple-system`, `system-ui`), so a font failure still reads; Bebas Neue's line height is set for its glyphs (cap and `$` reach 0.745 em), so a fallback may sit differently in the clip box. Sentence
case everywhere; es-CL month names are lowercase (`diciembre`).

## 4. Spacing, sizing, layout

- Base unit 4 px on an 8 pt rhythm: `space.1–11` = 2, 4, 8, 12, 16, 20, 24, 32, 40, 56, 72.
- Page margin `space.margin.page` = `clamp(1rem, 5.3vw, 1.5rem)` (20 px on a 375–390 pt iPhone).
- One column, max `size.content.max` = 34rem, centred on the Mac.
- Radius: `radius.sheet` 30 px (concentric with the iPhone corner), `radius.control` capsule, `radius.meter` capsule, `radius.skeleton` 10 px. Rows have no radius: they are divided, not boxed.
- Control height 50 px (iOS large button); targets ≥ 44 px.
- Elevation: light mode `shadow.glass` (two layers, hue 240); dark mode none.

**Screen composition (T4 builds this):**

1. **Hero** (on `surface.base`, never under glass). Top: `env(safe-area-inset-top)` + `space.10`. Month label
   "Gastado en diciembre" (`caption`, `text.tertiary`), then `space.3`, then the total (`numeral`, `text.primary`).
   Semantics: one `<h1>` containing both spans, so a screen reader hears "Gastado en diciembre, $13.480".
2. **Glass sheet**, `space.8` below the number. Title "Por categoría" (`title`). A `<ul>` of rows: name left
   (`body`, `text.primary`), amount right (`amount`, `text.secondary`), then a 6 px meter (`chart.track`, fill
   `chart.<rank>`, width = category total ÷ month total). Row padding `space.inset.row`, hairline `border.subtle`
   between rows. `category: null` renders "Sin categoría" with `chart.none`. Rank = position in the API order
   (already `-total`), ranks ≥ 4 use `chart.4`. Each row also shows its share as text after the name ("Supermercado 56 %", `caption` size, regular, `text.secondary`, `aria-hidden` because the meter announces it); a share above 0 that rounds to 0 reads "<1 %".
   On the phone the sheet runs to the bottom edge (`padding-bottom: env(safe-area-inset-bottom)`), top corners
   rounded; on the Mac all four corners are rounded.
3. **Backdrop bands** (`aria-hidden`), behind the sheet only, starting `space.7` above its top edge: a flex row of
   one `div` per category, `flex-grow` = its total, colour `backdrop.<rank>`. Not rendered when the month is empty
   or when the fallback is active.

**States:**

| State | Hero | Sheet |
|---|---|---|
| Loading | label shown; a `skeleton` block the height of the numeral, 60 % wide | title + 3 skeleton rows; no shimmer; `aria-busy="true"` and visually hidden "Cargando tus gastos…" |
| Loaded | label + total | rows over the bands |
| Empty month (`month_total: 0`, no rows) | label + `$0` (the true value) | no bands; body text: "Aún no tienes gastos en diciembre." |
| Error | label hidden; in its place `title` "No pudimos cargar tus gastos", `body` "Revisa tu conexión e intenta de nuevo.", hairline button "Reintentar" | not rendered — never a fake `$0` |

## 5. Motion

| Token | Value | Use |
|---|---|---|
| `duration.press` | 90 ms | press feedback |
| `duration.fast` | 160 ms | hover on the Mac |
| `duration.base` | 240 ms | state swaps |
| `duration.sheet` | 560 ms | sheet entrance |
| `duration.numeral` | 720 ms | number entrance |
| `duration.stagger` | 40 ms | rows, meters |
| `ease.enter` | `cubic-bezier(0.16, 1, 0.3, 1)` | entrances (GSAP `expo.out`) |
| `ease.press` | `cubic-bezier(0.3, 0, 0.2, 1)` | press |

**The one orchestrated entrance (plan for T4, `gsap-react`):**

- Runs **once**, the first time the query reaches `success` (keep a `hasEntered` ref). Never on refetch, never for
  loading or error. A refetched total simply updates.
- `useGSAP(() => { … }, { scope: screenRef, dependencies: [isSuccess] })`, `gsap.registerPlugin(useGSAP)`; targets by
  refs or scoped selectors; cleanup is automatic.
- Built inside `gsap.matchMedia()`: the timeline exists only under `(prefers-reduced-motion: no-preference)`. Under
  `reduce` nothing animates: the content is simply there.
- Only `gsap.from()` / `fromTo()` on transform and opacity (`autoAlpha`), so content is visible at rest if
  JavaScript or GSAP fails (`motion.md` §7b). Never animate `backdrop-filter`, blur or the bands.

```
tl = gsap.timeline({ defaults: { ease: "expo.out" } })
0.00  label      from { y: 8, autoAlpha: 0 }, 0.32 s
0.06  numeral    inner span from { yPercent: 100 } inside an overflow-clip line box, 0.72 s   ← the number lands
0.28  sheet      from { y: 32, autoAlpha: 0 }, 0.56 s, ease "power3.out"
0.40  rows       from { y: 12, autoAlpha: 0 }, 0.40 s, stagger 0.04
0.46  meters     from { scaleX: 0, transformOrigin: "left center" }, 0.60 s, stagger 0.04
```

Total ≈ 1.2 s, and nothing blocks input while it runs. No count-up of the number: it would show wrong totals for most
of a second and read as a slot machine.

**Press feedback:** CSS only — `:active { transform: scale(0.97) }` over `duration.press` / `ease.press` on the
retry button; `background: button.hairline.bg-pressed`. Rows are not interactive in v1, so they get no press state.

## 6. The liquid glass (rules)

- **One glass surface:** the category sheet. Not the number, not the button, not a header.
- CSS: `background: var(--glass-sheet-bg); -webkit-backdrop-filter: blur(var(--glass-sheet-blur));
  backdrop-filter: blur(var(--glass-sheet-blur)); border: var(--border-width-hairline) solid var(--glass-sheet-rim);
  box-shadow: inset 0 1px 0 var(--glass-sheet-sheen), var(--shadow-glass); border-radius: var(--glass-sheet-radius)`.
- **Fallbacks** (both: solid `--glass-sheet-bg-fallback`, bands not rendered):
  `@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))` and
  `@media (prefers-reduced-transparency: reduce)`.
- **Contrast is proven on composites**, not on the translucent token: §2 and §11. Changing `glass.fill` alpha or a
  `backdrop.*` colour requires re-running `contrast.py --pairs`.
- The hero number never sits under glass, at rest or while scrolling (no sticky glass header in v1).
- **Text roles on the dark glass:** only `text.primary` and `text.secondary`. **`text.tertiary` is never placed on the
  dark glass, and neither is `text.link`.** At `glass.fill` 65 % they fall below AA over the celeste band (2.96:1 and
  3.93:1), so the month label, captions and the retry button stay on the page surface. Guarded by
  `src/dashboard/glassTextRoles.test.ts` (fails if `CategorySheet.module.css` uses either variable). Owner, 2026-12-30.

## 7. Iconography & imagery

- No icons are needed in v1. If one is added later: Lucide, 1.5 px stroke, `text.tertiary`. Never emoji.
- No illustration; empty and error states are typographic.

## 8. Voice & microcopy (es-CL)

Tone: direct, calm, "tú". Sentence case. Verb-first buttons.

| Where | String |
|---|---|
| Month label | `Gastado en {mes}` — e.g. "Gastado en diciembre" |
| Sheet title | `Por categoría` |
| Null category | `Sin categoría` |
| Share (visible, `aria-hidden`) | `{n} %`, or `<1 %` for a share that rounds to 0 |
| Share (meter name, heard) | `{categoría}: {n} % del mes`, or `{categoría}: menos de 1 % del mes` |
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
  file and its `OFL.txt`, loaded from `login.css` with `font-display: swap`. The login page uses no Bebas Neue.

## 10. Never list

- No count-up animation of the total.
- No red/green money colours; no badges, streaks or progress-to-budget rings.
- No chart or donut next to the number; no card per category.
- No glass on the number; no animated blur; no second glass surface.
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

## 13. Review of record — the dashboard screen (T4, phase 7)

Built in `frontend/src/dashboard/` and reviewed on 2026-12-30 from the review data mode
(`VITE_DEMO=loaded|empty|error|loading`, development only; see `src/demo/demoFetch.ts`).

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
