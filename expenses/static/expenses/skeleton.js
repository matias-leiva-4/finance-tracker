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
}), new Intl.DateTimeFormat("en-GB", {
	hour: "2-digit",
	minute: "2-digit",
	timeZone: e
}), new Intl.DateTimeFormat("es-CL", {
	weekday: "long",
	timeZone: "UTC"
}), new Intl.DateTimeFormat("es-CL", {
	month: "long",
	timeZone: "UTC"
});
// src/dashboard/ring.ts
var r = 2 * Math.PI * 110, i = 6, a = 6;
function o(e) {
	return Math.round(e * 100);
}
var s = new Intl.NumberFormat("es-CL", { maximumFractionDigits: 0 });
function c(e) {
	let t = o(e);
	return e > 0 && t === 0 ? `<${s.format(1)}\xA0%` : `${s.format(t)}\xA0%`;
}
// src/format/formatCLP.ts
var l = new Intl.NumberFormat("es-CL", {
	style: "currency",
	currency: "CLP"
});
function u(e) {
	return l.format(e);
}
// src/format/formatCount.ts
var d = new Intl.NumberFormat("es-CL"), f = (e) => `${d.format(e)} ${e === 1 ? "gasto" : "gastos"}`, 
// src/icons/categoryIcons.ts
p = {
	cart: "M2.5 3H5l2.6 12h11L21 7H6M9 18.7a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6zM17.6 18.7a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6z",
	basket: "M3 10h18l-1.7 9a1.5 1.5 0 0 1-1.5 1.2H6.2a1.5 1.5 0 0 1-1.5-1.2zM7.5 10l3.5-6.5M16.5 10 13 3.5M9.5 13.7v3M14.5 13.7v3",
	utensils: "M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21v-7M17 14c-2 0-3-2-3-5.5S15.5 3 17 3z",
	bus: "M6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 14.5v-8A2.5 2.5 0 0 1 6.5 4zM4 11h16M8 17v3M16 17v3M8 14h.01M16 14h.01",
	fuel: "M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M2.5 21h13M4 10h10M14 13h1.2a1.8 1.8 0 0 1 1.8 1.8v2.4a1.8 1.8 0 0 0 3.6 0V8.5L17.2 5",
	pill: "M4.57 13.77l9.2-9.2a4 4 0 0 1 5.66 5.66l-9.2 9.2a4 4 0 0 1-5.66-5.66zM9.17 9.17l5.66 5.66",
	house: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z",
	bolt: "M13 2.5 4.5 13.5H11l-1 8 8.5-11H12z",
	repeat: "M17 2.5 20.5 6 17 9.5M3.5 11.5V10a4 4 0 0 1 4-4h13M7 21.5 3.5 18 7 14.5M20.5 12.5V14a4 4 0 0 1-4 4h-13",
	bag: "M5.5 8h13l1 12a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1zM8.5 11V7a3.5 3.5 0 0 1 7 0v4",
	ticket: "M3 7a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v2.5a2.5 2.5 0 0 0 0 5V17a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-2.5a2.5 2.5 0 0 0 0-5zM14 6v1.5M14 11.2v1.6M14 16.5V18",
	dumbbell: "M6.5 6v12M17.5 6v12M3 9v6M21 9v6M6.5 12h11",
	book: "M12 6.5C10 5 7 4.5 3 4.5v14c4 0 7 .5 9 2 2-1.5 5-2 9-2v-14c-4 0-7 .5-9 2zM12 6.5v14",
	plane: "M20.3 3.7c-.8-.6-2.6-.1-3.8 1.1l-4 4L4.7 7 3 8.7l6.3 3.5-3 3-2.3-.4L2.8 16l3.7 1.5L8 21.2 9.2 20l-.4-2.3 3-3 3.5 6.3 1.7-1.7-1.8-7.8 4-4c1.2-1.2 1.7-3 1.1-3.8z",
	scissors: "M6 3.7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM6 15.3a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM8 7.7 20.5 17.5M8 16.3 20.5 6.5",
	tag: "M3 11V4a1 1 0 0 1 1-1h7l10 10-8 8zM7.5 7.5h.01",
	gift: "M4.5 11.5h15V20a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1zM3 7.5h18v4H3zM12 7.5V21M12 7.5c-1.5 0-4.5-.5-4.5-2.7A2.2 2.2 0 0 1 9.7 2.6C11.5 2.6 12 5.5 12 7.5zM12 7.5c1.5 0 4.5-.5 4.5-2.7a2.2 2.2 0 0 0-2.2-2.2C12.5 2.6 12 5.5 12 7.5z",
	heart: "M12 20.5C7 17 3 13.5 3 9a4.7 4.7 0 0 1 9-2 4.7 4.7 0 0 1 9 2c0 4.5-4 8-9 11.5z",
	paw: "M12 11.5c-2.5 0-5.5 3.5-5.5 6A2.5 2.5 0 0 0 9.2 20c1 0 1.8-.5 2.8-.5s1.8.5 2.8.5a2.5 2.5 0 0 0 2.7-2.5c0-2.5-3-6-5.5-6zM4.5 9.2a1.3 1.6 0 1 0 0 3.2 1.3 1.6 0 0 0 0-3.2zM9 4.2a1.3 1.7 0 1 0 0 3.4 1.3 1.7 0 0 0 0-3.4zM15 4.2a1.3 1.7 0 1 0 0 3.4 1.3 1.7 0 0 0 0-3.4zM19.5 9.2a1.3 1.6 0 1 0 0 3.2 1.3 1.6 0 0 0 0-3.2z",
	baby: "M12 3.5a8.7 8.7 0 1 0 0 17.4 8.7 8.7 0 0 0 0-17.4zM12 3.5c1.7.8 1.7 3.2 0 3.2M9 11.5h.01M15 11.5h.01M9 15c1.5 1.7 4.5 1.7 6 0",
	phone: "M8 2.5h8a2 2 0 0 1 2 2v15a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2zM11 18.3h2",
	wifi: "M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9.5 9.5 0 0 1 13 0M8.7 16a5 5 0 0 1 6.6 0M12 19.5h.01",
	laptop: "M6 5h12a1 1 0 0 1 1 1v9H5V6a1 1 0 0 1 1-1zM5 15l-2.5 4h19L19 15",
	music: "M9 18V5.5L20 3v12.5M6.5 15.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM17.5 13a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z",
	gamepad: "M7.5 6.5h9a5 5 0 0 1 5 4.5l.5 5a2.4 2.4 0 0 1-4.3 1.7L15.5 15h-7l-2.2 2.7A2.4 2.4 0 0 1 2 16l.5-5a5 5 0 0 1 5-4.5zM8 9.3v3M6.5 10.8h3M14.5 10.8h.01M17 10.8h.01",
	coffee: "M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10.5h1.3a2.5 2.5 0 0 1 0 5H17M8 3v2.5M13 3v2.5",
	shirt: "M8.5 3 3 6l1.5 5 2.5-.5V20a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-9.5l2.5.5L21 6l-5.5-3a3.5 3.5 0 0 1-7 0z",
	car: "M5 11l1.7-4.6A2 2 0 0 1 8.6 5h6.8a2 2 0 0 1 1.9 1.4L19 11M4.5 11h15a1.5 1.5 0 0 1 1.5 1.5V17a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-4.5A1.5 1.5 0 0 1 4.5 11zM6 18v2M18 18v2M7 14.5h.01M17 14.5h.01",
	coins: "M9 3a6 6 0 1 0 0 12A6 6 0 0 0 9 3zM18 9.8A6 6 0 1 1 9.8 18M9 6.8v4.4",
	wrench: "M20.3 7.2 17 10.5 13.5 7l3.3-3.3a5 5 0 0 0-6.6 6.3l-6.7 6.7a2.3 2.3 0 0 0 3.8 3.8l6.7-6.7a5 5 0 0 0 6.3-6.6z"
}, m = (e) => p[((e) => Object.hasOwn(p, e))(e) ? e : "tag"], 
// src/navigation/routes.ts
h = {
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
g = {
	summary: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z",
	expenses: "M5 3v18l2.3-1.5L9.7 21l2.3-1.5 2.3 1.5 2.4-1.5L19 21V3l-2.3 1.5L14.3 3 12 4.5 9.7 3 7.3 4.5zM9 9h6M9 13h6",
	add: "M12 5v14M5 12h14",
	collapse: "m14 6-6 6 6 6",
	signOut: "M10 4H5v16h5M15 8l4 4-4 4M19 12H9",
	search: "M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0M20 20l-4-4",
	choose: "m7 10 5 5 5-5",
	clear: "m7 7 10 10M17 7 7 17"
}, 
// src/frame/navigation.ts
_ = (e) => `<svg class="frame-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${e}"></path></svg>`, v = (e) => `<span class="frame-nav-label">${e}</span>`, y = (e, t) => `<li><a href="${h[e].path}" class="frame-nav-item"${e === t ? " aria-current=\"page\"" : ""}>${_(g[e])}${v(h[e].name)}</a></li>`, b = (e, t) => `<nav class="frame-nav" aria-label="Principal"><span class="frame-nav-plate frame-glass" data-frame="nav"></span><div class="frame-nav-head" data-frame="nav"><span class="frame-nav-brand">Finanzas</span><button type="button" class="frame-nav-toggle" aria-expanded="${!t}">${_(g.collapse)}${v("Barra lateral")}</button></div><ul class="frame-nav-pages frame-glass" data-frame="nav">${y("summary", e)}${y("expenses", e)}</ul><button type="button" class="frame-nav-item frame-nav-add frame-glass" data-frame="nav">${_(g.add)}${v("Agregar gasto")}</button><button type="button" class="frame-nav-item frame-nav-out" data-frame="nav">${_(g.signOut)}${v("Cerrar sesión")}</button></nav>`, 
// src/frame/numeralClass.ts
x = 9, S = (e) => e.length >= x ? "frame-numeral frame-numeral-long" : "frame-numeral", 
// src/frame/month.ts
C = {
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	"\"": "&quot;"
}, w = (e) => e.replace(/[&<>"]/g, (e) => C[e]), T = "cx=\"120\" cy=\"120\" r=\"110\"", 
// src/frame/sidebar.ts
E = "finanzas:sidebar", D = "collapsed", 
// src/frame/skeleton.ts
O = 3, k = "<div class=\"frame-row\"><span class=\"frame-badge\"></span><span class=\"frame-row-text\"><span class=\"skeleton-name\"></span><span class=\"skeleton-amount\"></span></span></div>", A = "<svg class=\"frame-ring\" viewBox=\"0 0 240 240\" aria-hidden=\"true\" focusable=\"false\"><circle class=\"frame-ring-track\" cx=\"120\" cy=\"120\" r=\"110\"/></svg>", j = 1e7, M = () => `-${Date.now() % j}ms`, N = (e) => `<span class="frame-label">Gastaste en ${e}</span>`, P = (e) => `<div class="frame-month frame-glass" data-frame="hero"><div class="frame-month-stack">${A}<div class="frame-figures">${e}</div></div></div>`, 
// src/frame/handOver.ts
F = "finanzas:month";
function I(e) {
	try {
		sessionStorage.setItem(F, JSON.stringify({
			...e,
			at: Date.now()
		}));
	} catch {}
}
function L() {
	try {
		sessionStorage.removeItem(F);
	} catch {}
}
// src/frame/loginSkeleton.ts
function R(e) {
	e.insertAdjacentHTML("beforeend", function(e) {
		return `<div class="skeleton" data-skeleton="" aria-hidden="true" style="--skeleton-clock:${M()}"><div class="frame-screen">` + P(`<div class="frame-heading">${N(e)}<span class="frame-total"><span class="skeleton-total"></span></span></div><span class="frame-count skeleton-count"></span>`) + `<div class="frame-sheet frame-glass" data-frame="sheet"><p class="frame-title">Por categoría</p>${k.repeat(O)}</div></div></div>`;
	}(n(/* @__PURE__ */ new Date())));
	let t = e.lastElementChild, r = function() {
		try {
			return localStorage.getItem(E) === D;
		} catch {
			return document.documentElement.dataset.sidebar === D;
		}
	}();
	return function(e) {
		e ? document.documentElement.dataset.sidebar = D : delete document.documentElement.dataset.sidebar;
		try {
			e ? localStorage.setItem(E, D) : localStorage.removeItem(E);
		} catch {}
	}(r), t.insertAdjacentHTML("afterbegin", b("summary", r)), t.inert = !0, t.style.visibility = "hidden", t;
}
function z(e, t) {
	let l = function(e, t) {
		let { month_total: n, expense_count: l, category_totals: d } = e, { segments: p, tones: v } = function(e) {
			let t = e.length > a ? 5 : e.length, n = 0, o = e.map(({ category: e }, r) => r >= t ? "6" : e === null ? "none" : String(++n)), s = e.slice(0, t).map(({ total: e }, t) => ({
				tone: o[t],
				total: e
			}));
			if (t < e.length) {
				let n = e.slice(t).reduce((e, { total: t }) => e + t, 0);
				s.push({
					tone: "6",
					total: n
				});
			}
			let c = s.filter(({ total: e }) => e > 0), l = c.length > 1 ? 3 : 0, u = function(e, t) {
				let n = e.map(() => !1);
				for (;;) {
					let r = t - n.filter(Boolean).length * i, a = e.reduce((e, t, r) => n[r] ? e : e + t, 0), o = e.map((e, t) => n[t] ? i : e / a * r), s = o.findIndex((e) => e < i);
					if (s === -1) return o;
					n[s] = !0;
				}
			}(c.map(({ total: e }) => e), r - c.length * l), d = l / 2;
			return {
				segments: c.map(({ tone: e }, t) => {
					let n = {
						tone: e,
						start: d,
						length: u[t]
					};
					return d += u[t] + l, n;
				}),
				tones: o
			};
		}(d), y = u(n), b = p.map(({ tone: e, start: t, length: n }) => `<circle data-enter="segment" ${T} stroke-dasharray="${n} ${r}" stroke-dashoffset="${-t}" style="stroke:var(--color-chart-${e})"></circle>`).join(""), x = d.map(({ category: e, icon: t, total: r }, i) => `<li class="frame-row" data-enter="row"><span class="frame-badge" style="border-color:var(--color-chart-${v[i]})">${_(m(t))}</span><span class="frame-row-text"><span class="frame-row-name">${w(e ?? "Sin categoría")}</span> <span class="frame-row-figures"><span class="frame-row-amount">${u(r)}</span> ${function(e) {
			let t = w(c(e)), n = function(e) {
				let t = o(e);
				return e > 0 && t === 0 ? `menos de ${s.format(1)}\xA0%` : `${s.format(t)}\xA0%`;
			}(e);
			return "<span class=\"frame-row-share\">" + (c(e) === n ? t : `<span aria-hidden="true">${t}</span><span class="visually-hidden">${n}</span>`) + "<span class=\"visually-hidden\"> del mes</span></span>";
		}((
		// src/dashboard/shareOfMonth.ts
		function(e, t) {
			return t > 0 ? e / t : 0;
		})(r, n))}</span></span></li>`).join("");
		return `<main class="frame-screen" tabindex="-1" aria-label="${h.summary.name}" aria-busy="false"><div class="frame-month frame-glass" data-frame="hero"><div class="frame-month-stack"><svg class="frame-ring" viewBox="0 0 240 240" aria-hidden="true" focusable="false">${b || `<circle class="frame-ring-track" ${T}></circle>`}</svg><div class="frame-figures"><h1 class="frame-heading"><span class="frame-label">Gastaste en ${t}</span><span class="frame-total"><span class="${S(y)}" data-enter="numeral">${y}</span></span></h1><p class="frame-count">${f(l)}</p></div></div></div><section class="frame-sheet frame-glass" data-frame="sheet" data-enter="sheet" aria-labelledby="by-category"><h2 id="by-category" class="frame-title">Por categoría</h2>` + (x ? `<ul class="frame-rows">${x}</ul>` : `<p class="frame-empty">Aún no tienes gastos en ${t}.</p>`) + `</section><button type="button" class="frame-sign-out" data-enter="row">${_(g.signOut)}Cerrar sesión</button></main>`;
	}(t, n(/* @__PURE__ */ new Date()));
	return e.removeAttribute("data-skeleton"), e.querySelector(".frame-screen").outerHTML = l, {
		summary: t,
		html: l
	};
}
export { R as addSkeleton, L as dropHandOver, I as handOver, z as showMonth };
