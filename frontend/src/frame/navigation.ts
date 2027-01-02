/*
 * The navigation as plain HTML, for the first frame of index.html and Django's login page. Navigation.test.tsx
 * checks that it is what Navigation.tsx draws.
 */
import { routes, type Route } from "../navigation/routes";
import { navigationIcons } from "./navigationIcons";

export const iconHtml = (path: string) =>
  `<svg class="frame-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${path}"></path></svg>`;

const labelHtml = (label: string) =>
  `<span class="frame-nav-label">${label}</span>`;

const pageHtml = (page: Route, current: Route) =>
  `<li><a href="${routes[page].path}" class="frame-nav-item"${page === current ? ' aria-current="page"' : ""}>` +
  `${iconHtml(navigationIcons[page])}${labelHtml(routes[page].name)}</a></li>`;

export const navigationHtml = (route: Route, isCollapsed: boolean) =>
  '<nav class="frame-nav" aria-label="Principal">' +
  '<span class="frame-nav-plate frame-glass" data-frame="nav"></span>' +
  '<div class="frame-nav-head" data-frame="nav"><span class="frame-nav-brand">Finanzas</span>' +
  `<button type="button" class="frame-nav-toggle" aria-expanded="${!isCollapsed}">` +
  `${iconHtml(navigationIcons.collapse)}${labelHtml("Barra lateral")}</button></div>` +
  '<ul class="frame-nav-pages frame-glass" data-frame="nav">' +
  `${pageHtml("summary", route)}${pageHtml("expenses", route)}</ul>` +
  '<button type="button" class="frame-nav-item frame-nav-add frame-glass" data-frame="nav">' +
  `${iconHtml(navigationIcons.add)}${labelHtml("Agregar gasto")}</button>` +
  `<button type="button" class="frame-nav-item frame-nav-out" data-frame="nav">` +
  `${iconHtml(navigationIcons.signOut)}${labelHtml("Cerrar sesión")}</button></nav>`;
