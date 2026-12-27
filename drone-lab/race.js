/* مسارات السباق فوق بغداد القديمة، والطيار الآلي، والدروس */
(function (root) {
const E = root.Engine, R = root.Rigid, clamp = E.clamp;
/* كل بوابة: مركزها x وy وz بالمتر. القيمة الرابعة 1 تعني بوابة مائلة مع المسار للنزول */
const T = {
  garden: { n: 'مضمار حديقة القشلة', lv: 'سهل', loop: 1, laps: 3, bot: [9, 5.5], g: [[4, 1.8, -22], [12, 1.9, -48], [16, 2.2, -78], [20, 2, -108], [6, 2.4, -128], [-12, 2.1, -116], [-15, 2.3, -92], [-11, 3.4, -69], [-18, 2.1, -46], [-23, 1.9, -22], [-12, 1.8, -3]] },
  street: { n: 'سباق شارع المتنبي', lv: 'متوسط', loop: 0, laps: 1, bot: [11, 6], g: [[-14, 2, 7], [-29, 2.1, 20], [-24, 2.1, 32], [-8, 2.1, 37], [12, 2.2, 38.5], [32, 2.2, 41.5], [60, 2.6, 42.3], [92, 2.2, 44], [124, 2.8, 44], [158, 2.2, 44], [194, 2.4, 43], [214, 2.6, 38.6], [244, 2.2, 39.4], [278, 2.4, 42]] },
  river: { n: 'مضمار دجلة تحت جسر الشهداء', lv: 'متقدم', loop: 1, laps: 2, bot: [15, 8], g: [[-32, 3, 2], [-64, 3, 22], [-82, 2.6, 60], [-90, 2.8, 110], [-90.5, 3, 152], [-90.5, 3.1, 192], [-98, 4, 228], [-124, 8, 246], [-146, 13.5, 226], [-146, 14, 192], [-138, 8, 150], [-124, 4, 104], [-110, 3, 58], [-92, 3, 14], [-66, 3, -16], [-38, 3, -20]] },
  tower: { n: 'مضمار برج ساعة القشلة', lv: 'متقدم', loop: 1, laps: 2, bot: [10, 6.5], g: [[4, 2.4, -20], [2, 4, -44], [-10, 7, -58], [-14, 9.5, -74], [-26, 12, -85], [-39, 14.5, -76], [-40, 17, -60], [-28, 19, -52], [-12, 20, -60], [2, 19, -74], [12, 11, -88, 1], [18, 3.4, -103], [10, 2.4, -120], [-6, 2.4, -122], [-12, 2.6, -104], [-6, 2.6, -84], [10, 2.4, -66], [18, 2.2, -44], [14, 2.2, -22], [8, 2.2, -8]] },
  line: { n: 'خمس بوابات مستقيمة', loop: 0, laps: 1, bot: [7, 5], g: [[0, 2, -18], [0, 2, -40], [0, 2.4, -62], [0, 2, -84], [0, 2, -106]] },
  slalom: { n: 'مسار متعرج', loop: 0, laps: 1, bot: [7, 5], g: [[5, 2, -16], [-5, 2, -32], [6, 2.2, -48], [-5, 2.2, -64], [7, 2.2, -80], [-3, 2, -96]] } };
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(...a), nor = a => { const l = len(a) || 1; return a.map(v => v / l); };
/* منحنى أملس يمر بكل البوابات */
function make(id, S = 3) {
  const t = T[id], n = t.g.length, st = [0, 1.6, 0], pts = t.g.map(g => g.slice(0, 3)), C = i => t.loop ? pts[(i + n) % n] : i < 0 ? st : i >= n ? add(pts[n - 1], sub(pts[n - 1], pts[n - 2]), .6) : pts[i], L = [], seg = t.loop ? n : n; let s = 0; const from = t.loop ? 0 : -1, at = [];
  for (let i = from; i < from + seg + (t.loop ? 0 : 1); i++) { const a = i - 1 < from && !t.loop ? add(st, [0, 0, 6]) : C(i - 1), b = C(i), c = C(i + 1), d = C(i + 2); if (i >= 0) at[i] = L.length; for (let k = 0; k < 16; k++) { const u = k / 16, p = [0, 1, 2].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u ** 3)); L.push(p); } }
  if (!t.loop) at[n - 1] ??= L.length - 1; const N = L.length, tan = L.map((_, i) => nor(sub(L[t.loop ? (i + 1) % N : Math.min(N - 1, i + 1)], L[t.loop ? (i - 1 + N) % N : Math.max(0, i - 1)])));
  const gates = t.g.map((g, i) => { const k = tan[at[i]], f = g[3] ? k : nor([k[0], 0, k[2]]), r = nor([-f[2], 0, f[0]]), u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]].map(v => v * (g[3] ? 1 : 1)); return { c: g.slice(0, 3), f, r, u: u[1] < 0 ? u.map(v => -v) : u, S }; });
  gates.forEach(g => { if (g.c[1] - S / 2 < .15) g.c = [g.c[0], S / 2 + .2, g.c[2]]; }); return { id, ...t, S, L, tan, at, gates, N };
}
/* عبور البوابة بين موضعين: 1 عبور صحيح، −1 اصطدام بالإطار، 0 لا شيء */
function pass(g, a, b) { const da = dot(sub(a, g.c), g.f), db = dot(sub(b, g.c), g.f); if (!(da < 0 && db >= 0) && !(da > 0 && db <= 0)) return 0; const q = add(a, sub(b, a), da / (da - db)), d = sub(q, g.c), x = Math.abs(dot(d, g.r)), y = Math.abs(dot(d, g.u)), h = g.S / 2; if (x < h - .06 && y < h - .06) return da < 0 ? 1 : 2; return x < h + .22 && y < h + .22 ? -1 : 0; }
/* سرعة مرجعية لكل نقطة: محدودة بانحناء المسار ثم بالتسارع والكبح */
function speeds(tr, vm, al) { const n = tr.N, L = tr.L, ds = L.map((p, i) => len(sub(L[tr.loop ? (i + 1) % n : Math.min(n - 1, i + 1)], p)) || .01), v = L.map((_, i) => { const j = tr.loop ? (i + 1) % n : Math.min(n - 1, i + 1), k = len(sub(tr.tan[j], tr.tan[i])) / ds[i]; return Math.min(vm, Math.sqrt(al / Math.max(k, 1e-4))); }); for (let q = 0; q < 2; q++) { for (let i = n - 1; i >= 0; i--) { const j = (i + 1) % n; if (j || tr.loop) v[i] = Math.min(v[i], Math.sqrt(v[j] ** 2 + al * ds[i])); } for (let i = 0; i < n; i++) { const j = (i - 1 + n) % n; if (i || tr.loop) v[i] = Math.min(v[i], Math.sqrt(v[j] ** 2 + al * ds[j])); } } return v; }
/* الطيار الآلي: يعطي مواضع العصي نفسها التي يعطيها الإنسان في وضع تثبيت الأفق */
function bot(tr, lvl = 0) {
  const vm = tr.bot[lvl], al = lvl ? 3 : 7, sp = speeds(tr, vm, al); let i = 0;
  return s => {
    const d2 = k => { const q = tr.L[k]; return (q[0] - s.p[0]) ** 2 + (q[1] - s.p[1]) ** 2 + (q[2] - s.p[2]) ** 2; }; for (let k = 0; k < 14; k++) { const j = tr.loop ? (i + 1) % tr.N : Math.min(tr.N - 1, i + 1); if (j !== i && d2(j) <= d2(i)) i = j; else break; }
    const j = (tr.loop ? (i + 2) % tr.N : Math.min(tr.N - 1, i + 2)), p = tr.L[i], t = tr.tan[i], t2 = tr.tan[j], e = sub(p, s.p), al0 = dot(e, t), lat = add(e, t, -al0), v = sp[i], vd = add(t.map(q => q * v), lat, 2.6), ff = sub(t2, t).map(q => q * v * v / Math.max(.3, len(sub(tr.L[j], p)))); let a = [0, 1, 2].map(k => 3.2 * (vd[k] - s.v[k]) + ff[k]);
    const h = Math.hypot(a[0], a[2]); if (h > 13) { a[0] *= 13 / h; a[2] *= 13 / h; } a[1] = clamp(a[1], -7, 10); const yaw = R.heading(s), S = Math.sin(yaw), C = Math.cos(yaw), fw = a[0] * S + a[2] * C, rt = -a[0] * C + a[2] * S, up = 9.81 + a[1];
    const la = tr.tan[(tr.loop ? (i + 4) % tr.N : Math.min(tr.N - 1, i + 4))]; let ye = Math.atan2(la[0], la[2]) - yaw; ye = Math.atan2(Math.sin(ye), Math.cos(ye));
    const F = s.P.m * Math.hypot(fw, rt, up) / 4, w = Math.sqrt(F / s.P.kt) / Math.max(.6, s.V / s.P.V0), tb = s.P.tab; let u = 0; while (u < 39 && tb[u + 1] < w) u++; const thr = (u + (w - tb[u]) / Math.max(1, tb[u + 1] - tb[u])) / 40;
    return { t: clamp(thr, .05, 1), r: clamp(Math.atan2(rt, up) * 57.3 / 60, -1, 1), p: clamp(Math.atan2(fw, up) * 57.3 / 60, -1, 1), y: clamp(-ye * 1.1, -1, 1), i };
  };
}
root.Race = { T, make, pass, bot, speeds, add, sub, dot, len, nor };
})(typeof window !== 'undefined' ? window : globalThis);
