# Assets — Finance tracker dashboard

Every font, icon and image the design uses, where it comes from, and what must be supplied. See `DESIGN.md` §1, §7.

## Art direction (from `DESIGN.md`)

| Dimension | Decision |
|---|---|
| Anchor type | type as image — the month total in Schibsted Grotesk Heavy |
| Subject | the owner's own month: the total and its categories |
| People | none |
| Light | none (no photography); the only "light" is the clear sheet's rim; behind it, five waves of ink drawn in code from the tokens (`src/glass/inkWaves.ts`), no image file |
| Treatment | owner's ink and slate palette, one celeste accent |
| Ratios | not applicable |
| Banned | stock photos of cards, coins, piggy banks, phones on tables; 3D coins; gradient meshes; emoji |

## Photographs used

None, by decision: the anchor is typographic and there is nothing to photograph in a personal read-out.

## Fonts

| Face | Use | Source | Licence | Status |
|---|---|---|---|---|
| Schibsted Grotesk (variable, weights 700–800 used) | hero number, sheet title, state titles | Google Fonts / `@fontsource-variable/schibsted-grotesk` (self-hosted, latin subset) | SIL OFL 1.1 | to be added by T4 (`frontend/package.json` is T2's) |
| SF Pro (system, `-apple-system`) | all UI text | the operating system | Apple system font, not embedded | nothing to supply |

## Icons

None in v1. If one is needed later: Lucide (ISC licence), 1.5 px stroke.

## To supply

Nothing. No logo or brand name appears on the screen (the reference site's name, logo and branding are never used).
