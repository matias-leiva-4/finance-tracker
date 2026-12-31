// Generated from frontend/src/frame/loginSkeleton.ts by `npm run sync:login`. Do not edit by hand.
// src/dashboard/monthName.ts
var e = new Intl.DateTimeFormat("es-CL", { month: "long" });
function t(t) {
	return e.format(t);
}
// src/frame/contactless.ts
var n = [
	"M12 15a14 14 0 0 1 0 14",
	"M20 10a23 23 0 0 1 0 24",
	"M28 5a33 33 0 0 1 0 34"
], 
// src/frame/skeleton.ts
r = 3, i = "<div class=\"frame-row\"><span class=\"skeleton-name\"></span><span class=\"skeleton-amount\"></span><span class=\"frame-meter\"></span></div>", a = "<svg class=\"frame-mark\" viewBox=\"0 0 44 44\" fill=\"none\" aria-hidden=\"true\" focusable=\"false\">" + n.map((e) => `<path d="${e}"/>`).join("") + "</svg>", o = 1e7, s = () => `-${Date.now() % o}ms`, c = (e) => `<div class="frame-hero frame-glass" data-frame="hero">${a}${e}</div>`, l = (e) => `<div class="frame-heading"><span class="frame-label">Gastado en ${e}</span><span class="frame-total"><span class="skeleton-total"></span></span></div>`;
// src/frame/loginSkeleton.ts
function u(e) {
	e.insertAdjacentHTML("beforeend", function(e) {
		return `<div class="skeleton" data-skeleton="" aria-hidden="true" style="--skeleton-clock:${s()}"><div class="frame-screen">${c(l(e))}<div class="frame-sheet frame-glass" data-frame="sheet"><p class="frame-title">Por categoría</p>${i.repeat(r)}</div></div></div>`;
	}(t(/* @__PURE__ */ new Date())));
	let n = e.lastElementChild;
	return n.style.visibility = "hidden", n;
}
function d(e) {
	return e.style.setProperty("--skeleton-clock", s()), e.insertAdjacentHTML("beforeend", l(t(/* @__PURE__ */ new Date()))), e.lastElementChild;
}
export { d as addMonth, u as addSkeleton };
