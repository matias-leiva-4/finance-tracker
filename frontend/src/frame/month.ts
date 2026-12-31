/*
 * Resumen with its data, as plain HTML: Django's login page ends as this picture, and the first frame of index.html
 * opens with it. month.test.tsx checks that it is what DashboardScreen.tsx draws.
 */
import type { components } from "../api/schema";
import { RING_LENGTH, ringOf } from "../dashboard/ring";
import {
  formatShare,
  shareOfMonth,
  spokenShare,
} from "../dashboard/shareOfMonth";
import { UNCATEGORIZED } from "../dashboard/uncategorized";
import { formatCLP } from "../format/formatCLP";
import { formatCount } from "../format/formatCount";
import { iconPath } from "../icons/categoryIcons";
import { routes } from "../navigation/routes";
import { iconHtml } from "./navigation";
import { navigationIcons } from "./navigationIcons";
import { numeralClass } from "./numeralClass";
import { RING_BOX, RING_RADIUS } from "./ringShape";

type Summary = components["schemas"]["DashboardSummary"];

const ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
};

/** A category's name is whatever the owner typed. */
const escapeHtml = (text: string) =>
  text.replace(/[&<>"]/g, (character) => ESCAPES[character]);

const CIRCLE = `cx="${RING_BOX / 2}" cy="${RING_BOX / 2}" r="${RING_RADIUS}"`;

function shareHtml(share: number): string {
  const written = escapeHtml(formatShare(share));
  const spoken = spokenShare(share);
  return (
    '<span class="frame-row-share">' +
    (formatShare(share) === spoken
      ? written
      : `<span aria-hidden="true">${written}</span><span class="visually-hidden">${spoken}</span>`) +
    '<span class="visually-hidden"> del mes</span></span>'
  );
}

/** @param month "diciembre", from monthName(). */
export function monthHtml(summary: Summary, month: string): string {
  const { month_total, expense_count, category_totals } = summary;
  const { segments, tones } = ringOf(category_totals);
  const total = formatCLP(month_total);

  const ring = segments
    .map(
      ({ tone, start, length }) =>
        `<circle data-enter="segment" ${CIRCLE} stroke-dasharray="${length} ${RING_LENGTH}" ` +
        `stroke-dashoffset="${-start}" style="stroke:var(--color-chart-${tone})"></circle>`,
    )
    .join("");
  const rows = category_totals
    .map(
      ({ category, icon, total }, index) =>
        '<li class="frame-row" data-enter="row">' +
        `<span class="frame-badge" style="border-color:var(--color-chart-${tones[index]})">` +
        `${iconHtml(iconPath(icon))}</span><span class="frame-row-text">` +
        `<span class="frame-row-name">${escapeHtml(category ?? UNCATEGORIZED)}</span> ` +
        `<span class="frame-row-figures"><span class="frame-row-amount">${formatCLP(total)}</span> ` +
        `${shareHtml(shareOfMonth(total, month_total))}</span></span></li>`,
    )
    .join("");

  return (
    `<main class="frame-screen" tabindex="-1" aria-label="${routes.summary.name}" aria-busy="false">` +
    '<div class="frame-month frame-glass" data-frame="hero"><div class="frame-month-stack">' +
    `<svg class="frame-ring" viewBox="0 0 ${RING_BOX} ${RING_BOX}" aria-hidden="true" focusable="false">` +
    `${ring || `<circle class="frame-ring-track" ${CIRCLE}></circle>`}</svg>` +
    `<div class="frame-figures"><h1 class="frame-heading"><span class="frame-label">Gastaste en ${month}</span>` +
    `<span class="frame-total"><span class="${numeralClass(total)}" data-enter="numeral">${total}</span></span></h1>` +
    `<p class="frame-count">${formatCount(expense_count)}</p></div></div></div>` +
    '<section class="frame-sheet frame-glass" data-frame="sheet" data-enter="sheet" aria-labelledby="by-category">' +
    '<h2 id="by-category" class="frame-title">Por categoría</h2>' +
    (rows
      ? `<ul class="frame-rows">${rows}</ul>`
      : `<p class="frame-empty">Aún no tienes gastos en ${month}.</p>`) +
    "</section>" +
    '<button type="button" class="frame-sign-out" data-enter="row">' +
    `${iconHtml(navigationIcons.signOut)}Cerrar sesión</button></main>`
  );
}
