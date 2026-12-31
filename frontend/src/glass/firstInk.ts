/*
 * The ink waves in the very first frame, before React has loaded. vite.config.ts bundles this file into a
 * small inline script at the end of index.html's body (production build only). It draws inside #root, so
 * React's first commit replaces it with the same waves in the same place.
 */
import { inkWaves } from "./inkWaves";

const root = document.getElementById("root")!;

// The empty shape of the page down to the hero's bottom (DashboardScreen.module.css, MonthHero.module.css).
root.innerHTML =
  '<div style="box-sizing:content-box;max-width:var(--size-content-max);margin:auto;' +
  "padding:calc(env(safe-area-inset-top) + var(--space-10))" +
  " max(var(--space-margin-page),env(safe-area-inset-right)) 0" +
  ' max(var(--space-margin-page),env(safe-area-inset-left))">' +
  '<div style="container-type:inline-size"><div style="height:calc(' +
  "var(--typography-caption-size)*var(--typography-caption-lh) + var(--space-3) + " +
  'var(--typography-numeral-size)*var(--typography-numeral-lh))"></div></div></div>';

const { width } = root.getBoundingClientRect();
const height = window.innerHeight;
const waterline = Math.round(
  root.firstElementChild!.getBoundingClientRect().bottom,
);

root.innerHTML =
  `<svg aria-hidden="true" width="${width}" height="${height}" style="position:absolute;inset:0">` +
  inkWaves({ width, height, waterline })
    .map(
      ({ tone, path }) =>
        `<path d="${path}" style="fill:var(--color-backdrop-wave-${tone})"/>`,
    )
    .join("") +
  "</svg>";
