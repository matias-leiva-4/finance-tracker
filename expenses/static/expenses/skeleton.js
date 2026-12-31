// Generated from frontend/src/frame/loginSkeleton.ts by `npm run sync:login`. Do not edit by hand.
// src/dashboard/monthName.ts
var e = new Intl.DateTimeFormat("es-CL", { month: "long" }), 
// src/navigation/routes.ts
t = {
	summary: {
		path: "/",
		name: "Resumen"
	},
	expenses: {
		path: "/gastos",
		name: "Gastos"
	}
}, 
// src/frame/navigationIcons.ts
n = {
	summary: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z",
	expenses: "M5 3v18l2.3-1.5L9.7 21l2.3-1.5 2.3 1.5 2.4-1.5L19 21V3l-2.3 1.5L14.3 3 12 4.5 9.7 3 7.3 4.5zM9 9h6M9 13h6",
	add: "M12 5v14M5 12h14",
	collapse: "m14 6-6 6 6 6",
	signOut: "M10 4H5v16h5M15 8l4 4-4 4M19 12H9"
}, 
// src/frame/navigation.ts
r = (e) => `<svg class="frame-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${e}"></path></svg>`, i = (e) => `<span class="frame-nav-label">${e}</span>`, a = (e, a) => `<li><a href="${t[e].path}" class="frame-nav-item"${e === a ? " aria-current=\"page\"" : ""}>${r(n[e])}${i(t[e].name)}</a></li>`, o = (e, t) => `<nav class="frame-nav" aria-label="Principal"><span class="frame-nav-plate frame-glass" data-frame="nav"></span><div class="frame-nav-head" data-frame="nav"><span class="frame-nav-brand">Finanzas</span><button type="button" class="frame-nav-toggle" aria-expanded="${!t}">${r(n.collapse)}${i("Barra lateral")}</button></div><ul class="frame-nav-pages frame-glass" data-frame="nav">${a("summary", e)}${a("expenses", e)}</ul></nav>`, 
// src/frame/sidebar.ts
s = "finanzas:sidebar", c = "collapsed", 
// src/frame/skeleton.ts
l = 3, u = "<div class=\"frame-row\"><span class=\"frame-badge\"></span><span class=\"frame-row-text\"><span class=\"skeleton-name\"></span><span class=\"skeleton-amount\"></span></span></div>", d = "<svg class=\"frame-ring\" viewBox=\"0 0 240 240\" aria-hidden=\"true\" focusable=\"false\"><circle class=\"frame-ring-track\" cx=\"120\" cy=\"120\" r=\"110\"/></svg>", f = 1e7, p = () => `-${Date.now() % f}ms`, m = (e) => `<span class="frame-label">Gastaste en ${e}</span>`, h = (e) => `<div class="frame-month frame-glass" data-frame="hero"><div class="frame-month-stack">${d}<div class="frame-figures">${e}</div></div></div>`;
// src/frame/loginSkeleton.ts
function g(t) {
	t.insertAdjacentHTML("beforeend", function(e) {
		return `<div class="skeleton" data-skeleton="" aria-hidden="true" style="--skeleton-clock:${p()}"><div class="frame-screen">` + h(`<div class="frame-heading">${m(e)}<span class="frame-total"><span class="skeleton-total"></span></span></div><span class="frame-count skeleton-count"></span>`) + `<div class="frame-sheet frame-glass" data-frame="sheet"><p class="frame-title">Por categoría</p>${u.repeat(l)}</div></div></div>`;
	}(function(t) {
		return e.format(t);
	}(/* @__PURE__ */ new Date())));
	let n = t.lastElementChild, r = function() {
		try {
			return localStorage.getItem(s) === c;
		} catch {
			return document.documentElement.dataset.sidebar === c;
		}
	}();
	return function(e) {
		e ? document.documentElement.dataset.sidebar = c : delete document.documentElement.dataset.sidebar;
		try {
			e ? localStorage.setItem(s, c) : localStorage.removeItem(s);
		} catch {}
	}(r), n.insertAdjacentHTML("afterbegin", o("summary", r)), n.inert = !0, n.style.visibility = "hidden", n;
}
export { g as addSkeleton };
