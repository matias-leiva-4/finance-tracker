/*
 * The dashboard's ink waves behind the login page. inkWaves.js holds the shapes and is generated from the React
 * app's own file. The heading's column is where the dashboard's card will be, so both pages get the same waterline
 * and the waves do not move when one page gives way to the other.
 */
import { inkWaves, waterlineBehind } from "./inkWaves.js";

const SVG = "http://www.w3.org/2000/svg";
const backdrop = document.querySelector("[data-login-backdrop]");
const column = document.querySelector("[data-login-head]");
let drawn = "";

function draw() {
  const page = document.body.getBoundingClientRect();
  // offsetTop, because the heading moves a little when the card comes in.
  const waterline = waterlineBehind(column.offsetTop, column.getBoundingClientRect().width);
  const scene = { width: page.width, height: page.height, waterline };
  const key = JSON.stringify(scene);
  if (key === drawn) {
    return;
  }
  drawn = key;
  backdrop.setAttribute("width", scene.width);
  backdrop.setAttribute("height", scene.height);
  backdrop.replaceChildren(
    ...inkWaves(scene).map(({ tone, path }) => {
      const wave = document.createElementNS(SVG, "path");
      wave.setAttribute("d", path);
      wave.style.fill = `var(--color-backdrop-wave-${tone})`;
      return wave;
    }),
  );
}

draw();
new ResizeObserver(draw).observe(document.body);
