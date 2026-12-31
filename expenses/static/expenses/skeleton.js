// Generated from frontend/src/frame/loginSkeleton.ts by `npm run sync:login`. Do not edit by hand.
// src/format/chileTime.ts
var e = "America/Santiago", t = new Intl.DateTimeFormat("es-CL", {
	month: "long",
	timeZone: e
}), n = (e) => t.format(e);
new Intl.DateTimeFormat("en-US", {
	year: "numeric",
	month: "2-digit",
	day: "2-digit",
	timeZone: e
}), new Intl.DateTimeFormat("es-CL", {
	weekday: "long",
	timeZone: "UTC"
}), new Intl.DateTimeFormat("es-CL", {
	month: "long",
	timeZone: "UTC"
});
// src/navigation/routes.ts
var r = {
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
i = {
	summary: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z",
	expenses: "M5 3v18l2.3-1.5L9.7 21l2.3-1.5 2.3 1.5 2.4-1.5L19 21V3l-2.3 1.5L14.3 3 12 4.5 9.7 3 7.3 4.5zM9 9h6M9 13h6",
	add: "M12 5v14M5 12h14",
	collapse: "m14 6-6 6 6 6",
	signOut: "M10 4H5v16h5M15 8l4 4-4 4M19 12H9",
	search: "M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0M20 20l-4-4",
	clear: "m7 7 10 10M17 7 7 17"
}, 
// src/frame/navigation.ts
a = (e) => `<svg class="frame-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${e}"></path></svg>`, o = (e) => `<span class="frame-nav-label">${e}</span>`, s = (e, t) => `<li><a href="${r[e].path}" class="frame-nav-item"${e === t ? " aria-current=\"page\"" : ""}>${a(i[e])}${o(r[e].name)}</a></li>`, c = (e, t) => `<nav class="frame-nav" aria-label="Principal"><span class="frame-nav-plate frame-glass" data-frame="nav"></span><div class="frame-nav-head" data-frame="nav"><span class="frame-nav-brand">Finanzas</span><button type="button" class="frame-nav-toggle" aria-expanded="${!t}">${a(i.collapse)}${o("Barra lateral")}</button></div><ul class="frame-nav-pages frame-glass" data-frame="nav">${s("summary", e)}${s("expenses", e)}</ul><button type="button" class="frame-nav-item frame-nav-out" data-frame="nav">${a(i.signOut)}${o("Cerrar sesión")}</button></nav>`, 
// src/frame/sidebar.ts
l = "finanzas:sidebar", u = "collapsed", 
// src/frame/skeleton.ts
d = 3, f = "<div class=\"frame-row\"><span class=\"frame-badge\"></span><span class=\"frame-row-text\"><span class=\"skeleton-name\"></span><span class=\"skeleton-amount\"></span></span></div>", p = "<svg class=\"frame-ring\" viewBox=\"0 0 240 240\" aria-hidden=\"true\" focusable=\"false\"><circle class=\"frame-ring-track\" cx=\"120\" cy=\"120\" r=\"110\"/></svg>", m = 1e7, h = () => `-${Date.now() % m}ms`, g = (e) => `<span class="frame-label">Gastaste en ${e}</span>`, _ = (e) => `<div class="frame-month frame-glass" data-frame="hero"><div class="frame-month-stack">${p}<div class="frame-figures">${e}</div></div></div>`;
// src/frame/loginSkeleton.ts
function v(e) {
	e.insertAdjacentHTML("beforeend", function(e) {
		return `<div class="skeleton" data-skeleton="" aria-hidden="true" style="--skeleton-clock:${h()}"><div class="frame-screen">` + _(`<div class="frame-heading">${g(e)}<span class="frame-total"><span class="skeleton-total"></span></span></div><span class="frame-count skeleton-count"></span>`) + `<div class="frame-sheet frame-glass" data-frame="sheet"><p class="frame-title">Por categoría</p>${f.repeat(d)}</div></div></div>`;
	}(n(/* @__PURE__ */ new Date())));
	let t = e.lastElementChild, r = function() {
		try {
			return localStorage.getItem(l) === u;
		} catch {
			return document.documentElement.dataset.sidebar === u;
		}
	}();
	return function(e) {
		e ? document.documentElement.dataset.sidebar = u : delete document.documentElement.dataset.sidebar;
		try {
			e ? localStorage.setItem(l, u) : localStorage.removeItem(l);
		} catch {}
	}(r), t.insertAdjacentHTML("afterbegin", c("summary", r)), t.inert = !0, t.style.visibility = "hidden", t;
}
export { v as addSkeleton };
