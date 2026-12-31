// Generated from frontend/src/frame/loginSkeleton.ts by `npm run sync:login`. Do not edit by hand.
// src/dashboard/monthName.ts
var e = new Intl.DateTimeFormat("es-CL", { month: "long" }), 
// src/frame/skeleton.ts
t = 3, n = "<div class=\"frame-row\"><span class=\"frame-badge\"></span><span class=\"frame-row-text\"><span class=\"skeleton-name\"></span><span class=\"skeleton-amount\"></span></span></div>", r = "<svg class=\"frame-ring\" viewBox=\"0 0 240 240\" aria-hidden=\"true\" focusable=\"false\"><circle class=\"frame-ring-track\" cx=\"120\" cy=\"120\" r=\"110\"/></svg>", i = 1e7, a = () => `-${Date.now() % i}ms`, o = (e) => `<span class="frame-label">Gastaste en ${e}</span>`, s = (e) => `<div class="frame-month frame-glass" data-frame="hero"><div class="frame-month-stack">${r}<div class="frame-figures">${e}</div></div></div>`;
// src/frame/loginSkeleton.ts
function c(r) {
	r.insertAdjacentHTML("beforeend", function(e) {
		return `<div class="skeleton" data-skeleton="" aria-hidden="true" style="--skeleton-clock:${a()}"><div class="frame-screen">` + s(`<div class="frame-heading">${o(e)}<span class="frame-total"><span class="skeleton-total"></span></span></div><span class="frame-count skeleton-count"></span>`) + `<div class="frame-sheet frame-glass" data-frame="sheet"><p class="frame-title">Por categoría</p>${n.repeat(t)}</div></div></div>`;
	}(function(t) {
		return e.format(t);
	}(/* @__PURE__ */ new Date())));
	let i = r.lastElementChild;
	return i.style.visibility = "hidden", i;
}
export { c as addSkeleton };
