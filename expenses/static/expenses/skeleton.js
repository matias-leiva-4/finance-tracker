// Generated from frontend/src/frame/loginSkeleton.ts by `npm run sync:login`. Do not edit by hand.
import { inkWaves as e } from "./inkWaves.js";
// src/dashboard/monthName.ts
var t = new Intl.DateTimeFormat("es-CL", { month: "long" });
// src/glass/measureScene.ts
function n(e, t) {
	return e.querySelector(`[data-frame="${t}"]`);
}
var r = (e) => Math.round(e * 10) / 10;
// src/glass/refractEdges.ts
function i({ depth: e, scale: t }) {
	return Math.ceil(e * t) + 1;
}
function a(e, t, n) {
	let { radius: r, bezel: a, depth: o, scale: s } = n, { width: c, data: l } = e, { width: u, height: d, data: f } = t, p = i(n), m = c * 4, h = u / 2, g = d / 2, _ = Math.min(r * s, h, g), v = a * s, y = o * s, b = Math.ceil(Math.max(_, v));
	for (let e = 0; e < d; e++) {
		let t = e + .5 - g, n = Math.abs(t) - (g - _), r = e >= b && e < d - b;
		for (let i = 0; i < u; i++) {
			r && i === b && u > 2 * b && (i = u - b);
			let a = i + .5 - h, o = Math.abs(a) - (h - _), s, d = 0, g = 0;
			if (o > 0 && n > 0) {
				let e = Math.hypot(o, n);
				s = _ - e, d = o / e * Math.sign(a), g = n / e * Math.sign(t);
			} else o > n ? (s = _ - o, d = Math.sign(a)) : (s = _ - n, g = Math.sign(t));
			if (s >= v) continue;
			let x = 1 - Math.max(s, 0) / v, S = (1 - Math.sqrt(1 - x * x)) * y, C = p + i + d * S, w = p + e + g * S, T = Math.floor(C), E = Math.floor(w), D = C - T, O = w - E, k = (E * c + T) * 4, A = (1 - D) * (1 - O), j = D * (1 - O), M = (1 - D) * O, N = D * O, P = (e * u + i) * 4;
			for (let e = 0; e < 4; e++) {
				let t = k + e;
				f[P + e] = l[t] * A + l[t + 4] * j + l[t + m] * M + l[t + m + 4] * N;
			}
		}
	}
}
// src/glass/drawLens.ts
var o = 3, 
// src/frame/skeleton.ts
s = 3, c = "<div class=\"frame-row\"><span class=\"skeleton-name\"></span><span class=\"skeleton-amount\"></span><span class=\"frame-meter\"></span></div>", l = 1e7;
// src/frame/loginSkeleton.ts
function u(u) {
	u.insertAdjacentHTML("beforeend", function(e) {
		return `<div class="skeleton" data-skeleton="" aria-hidden="true" style="--skeleton-clock:-${Date.now() % l}ms"><div class="frame-screen"><div class="frame-hero" data-frame="hero"><div class="frame-heading"><span class="frame-label">Gastado en ${e}</span><span class="skeleton-total"></span></div></div><div class="frame-sheet" data-frame="sheet"><canvas class="frame-lens" data-frame="lens"></canvas><p class="frame-title">Por categoría</p>${c.repeat(s)}</div></div></div>`;
	}(function(e) {
		return t.format(e);
	}(/* @__PURE__ */ new Date())));
	let d = u.lastElementChild;
	d.style.visibility = "hidden";
	let f = function(e) {
		let t = e.getBoundingClientRect(), i = n(e, "hero")?.getBoundingClientRect();
		if (!i || t.width === 0 || t.height === 0) return null;
		let a = n(e, "sheet")?.getBoundingClientRect();
		return {
			width: t.width,
			height: t.height,
			waterline: Math.round(i.bottom - t.top),
			sheet: a ? {
				x: r(a.x - t.x),
				y: r(a.y - t.y),
				width: r(a.width),
				height: r(a.height)
			} : null
		};
	}(u), p = n(d, "sheet"), m = n(d, "lens");
	return f && p && m && function(t, n, r, s) {
		r !== null && !window.matchMedia("(prefers-reduced-transparency: reduce)").matches && function(t, n, r, s) {
			try {
				let c = Math.min(window.devicePixelRatio || 1, o), l = Math.round(r.width * c), u = Math.round(r.height * c), d = getComputedStyle(n), f = (e) => d.getPropertyValue(e).trim(), p = {
					radius: Number.parseFloat(f("--glass-sheet-radius")),
					bezel: Number.parseFloat(f("--glass-sheet-bezel")),
					depth: Number.parseFloat(f("--glass-sheet-refraction")),
					scale: c
				};
				if (![
					p.radius,
					p.bezel,
					p.depth
				].every(Number.isFinite)) return !1;
				let m = i(p), h = document.createElement("canvas");
				h.width = l + 2 * m, h.height = u + 2 * m;
				let g = h.getContext("2d", { willReadFrequently: !0 }), _ = t.getContext("2d");
				if (!g || !_ || l === 0 || u === 0) return !1;
				g.fillStyle = f("--color-surface-base"), g.fillRect(0, 0, h.width, h.height), g.translate(m, m), g.scale(l / r.width, u / r.height), g.translate(-r.x, -r.y);
				for (let { tone: t, path: n } of e({
					width: s.width,
					height: r.y + r.height + p.depth * 2,
					waterline: s.waterline
				})) g.fillStyle = f(`--color-backdrop-wave-${t}`), g.fill(new Path2D(n));
				let v = _.createImageData(l, u);
				return a(g.getImageData(0, 0, h.width, h.height), v, p), t.width = l, t.height = u, _.putImageData(v, 0, 0), !0;
			} catch {
				return !1;
			}
		}(n, t, r, s) ? t.dataset.glass = "clear" : delete t.dataset.glass;
	}(p, m, f.sheet, f), d;
}
export { u as addSkeleton };
