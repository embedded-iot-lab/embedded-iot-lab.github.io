/* فيزياء جسم صلب بست درجات حرية لطائرة رباعية X، مع متحكم معدلات دوران ووضع تثبيت الأفق.
   محاور الجسم: z إلى الأمام، y إلى الأعلى، واليمين هو ‎−x. ترتيب المحركات كما في Betaflight:
   1 خلفي أيمن، 2 أمامي أيمن، 3 خلفي أيسر، 4 أمامي أيسر */
(function (root) {
const E = root.Engine, clamp = E.clamp, G = 9.81, RAD = Math.PI / 180;
/* تدوير متجه بالرباعية q=[w,x,y,z] */
const rot = (q, v) => { const [w, x, y, z] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };
const inv = q => [q[0], -q[1], -q[2], -q[3]], mul = (a, b) => [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2], a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]];
const yawQ = a => [Math.cos(a / 2), 0, Math.sin(a / 2), 0];
function params(d) {
  const c = E.calc({ ...d, type: 'quad' }), m = c.g / 1000, a = d.wb / 2000 * Math.SQRT1_2, mm = (c.m.g + c.p.g + c.w.esc / 4 + c.w.frame / 8) / 1000, body = Math.max(.05, m - 4 * mm), sz = Math.max(.05, d.wb / 2000 * .55);
  const Ix = 4 * mm * a * a + body * sz * sz / 6, Iy = 4 * mm * 2 * a * a + body * sz * sz / 4;
  /* جدول سرعة الدوران حسب الخانق عند الجهد الكامل */
  const V0 = E.voc(d.chem, 1) * d.cells, tab = Array.from({ length: 41 }, (_, i) => E.atThrottle(c.m, c.p, i / 40, V0).w), R = c.p.D / 2;
  return { c, d, m, a, Ix, Iy, V0, tab, R, tau: .012 + .0022 * d.pd, kt: c.p.kt, kq: c.p.kq, hov: c.hov.u, Tm: c.p.kt * tab[40] ** 2, S: .012 * (d.wb / 220) ** 1.6 * 1.1 + .004 };
}
function make(d, o = {}) {
  return { P: params(d), p: [o.x || 0, o.y ?? .06, o.z || 0], v: [0, 0, 0], q: yawQ(o.yaw || 0), w: [0, 0, 0], mo: [0, 0, 0, 0], V: 0, soc: 1, mah: 0, I: 0, t: 0, crash: '', gnd: 1, it: [0, 0, 0], pr: [0, 0, 0], fl: [0, 0, 0], env: { t: 0, x: 0, y: 0, z: 0 }, acc: [0, 1, 0], seed: 77 };
}
const rnd = s => { s.seed = s.seed * 16807 % 2147483647; return s.seed / 2147483647 - .5; };
/* معدلات الدوران بالدرجة في الثانية: دحرجة لليمين، رفع المقدمة، انعراج لليمين */
const rates = s => [s.w[2] / RAD, -s.w[0] / RAD, -s.w[1] / RAD];
/* زاويتا الدحرجة لليمين ورفع المقدمة بالدرجة */
const angles = s => { const u = rot(inv(s.q), [0, 1, 0]); return [Math.atan2(u[0], u[1]) / RAD, Math.asin(clamp(u[2], -1, 1)) / RAD]; };
const heading = s => { const f = rot(s.q, [0, 0, 1]); return Math.atan2(f[0], f[2]); };
/* خطوة فيزيائية واحدة. cmd أربعة أوامر من 0 إلى 1 */
function step(s, cmd, dt, hit) {
  const P = s.P, d = P.d, m = P.m; s.t += dt; if (s.crash) return;
  s.env.x = s.p[0]; s.env.y = s.p[1]; s.env.z = s.p[2]; if (!(s.k = ((s.k || 0) + 1) % 8)) s.wind = E.gustAt(s.env, d, dt * 8); const W = s.wind || [0, 0, 0];
  const oc = E.voc(d.chem, s.soc) * d.cells; s.V += ((oc - s.I * P.c.b.R) - s.V) * Math.min(1, dt * 40); if (!s.V) s.V = oc;
  const vr = Math.max(.2, s.V / P.V0), rel = [s.v[0] - W[0], s.v[1] - W[1] * .4, s.v[2] - W[2]], rb = rot(inv(s.q), rel), lat = Math.hypot(rb[0], rb[2]);
  let F = 0, Ib = 0; const T = [0, 0, 0, 0];
  for (let i = 0; i < 4; i++) {
    const u = clamp(cmd[i] || 0, 0, 1), k = u * 40, j = Math.min(39, k | 0), wt = (P.tab[j] + (P.tab[j + 1] - P.tab[j]) * (k - j)) * vr; s.mo[i] += (wt - s.mo[i]) * Math.min(1, dt / P.tau);
    const w = s.mo[i], wR = Math.max(12, w * P.R), J = clamp(rb[1] / (wR * .32), -.4, 1), gr = s.p[1] < P.R * 3 ? 1 + .12 * (1 - s.p[1] / (P.R * 3)) : 1; T[i] = P.kt * w * w * (1 - J) * gr * (1 + 1.2 * (lat / wR) ** 2); F += T[i];
    const Im = P.kq * w * w / P.c.m.Kt * (1 - .5 * Math.max(0, J)) + P.c.m.I0; Ib += Im * u * (w > 5 ? 1 : 0);
  }
  s.I = Ib + .6; s.mah += s.I * dt / 3.6; s.soc = Math.max(0, 1 - s.mah / d.mah); s.T = F; if (s.soc <= 0) { s.dead = 1; }
  /* الحلقة الدوامية: الهبوط العمودي بسرعة قريبة من سرعة الهواء المستحثة يدخل المراوح في هوائها، فيهبط الدفع وتهتز الطائرة */
  const vh = Math.sqrt(Math.max(.01, F / 4) / (2 * E.RHO * Math.PI * P.R * P.R)), kv = -rb[1] / vh, vs = s.p[1] < 1 ? 0 : clamp(Math.min((kv - .4) / .5, (1.9 - kv) / .5), 0, 1) * clamp(1.25 - lat / vh, 0, 1); s.vrs = vs;
  if (vs) { F = 0; const q = Math.exp(-dt / .045), z = Math.sqrt(1 - q * q); s.bf ||= [0, 0, 0, 0]; for (let i = 0; i < 4; i++) { s.bf[i] = s.bf[i] * q + rnd(s) * 3.4 * z; T[i] *= 1 - vs * (.3 + .2 * clamp(s.bf[i], -2, 2)); F += T[i]; } }
  /* العزوم */
  const a = P.a, kq = P.kq / P.kt, vib = E.vibe(d, (s.mo[0] + s.mo[1] + s.mo[2] + s.mo[3]) / 4 * 9.55); s.vib = vib;
  const roll = a * (T[2] + T[3] - T[0] - T[1]), pit = a * (T[1] + T[3] - T[0] - T[2]) + .02 * F * P.R * clamp(rb[2] / 10, -2, 2), yaw = kq * (T[1] + T[2] - T[0] - T[3]);
  const M = [-pit + rnd(s) * vib * P.Ix * 60, -yaw * 2.2, roll + rnd(s) * vib * P.Ix * 60 - .02 * F * P.R * clamp(-rb[0] / 10, -2, 2)], w = s.w, dz = .35;
  w[0] += (M[0] / P.Ix - dz * w[0]) * dt; w[1] += (M[1] / P.Iy - dz * 1.5 * w[1]) * dt; w[2] += (M[2] / P.Ix - dz * w[2]) * dt;
  const dq = mul(s.q, [0, w[0], w[1], w[2]]); for (let i = 0; i < 4; i++) s.q[i] += .5 * dq[i] * dt; const n = Math.hypot(...s.q); s.q = s.q.map(x => x / n);
  /* القوى: الدفع على محور الجسم، وسحب البدن وسحب الشفرات */
  const up = rot(s.q, [0, F / m, 0]), sp = Math.hypot(...rel), wR = Math.max(30, (s.mo[0] + s.mo[1] + s.mo[2] + s.mo[3]) / 4 * P.R), kd = .5 * E.RHO * P.S * sp / m, kh = F / m * .8 / wR, hb = rot(s.q, [-kh * rb[0], 0, -kh * rb[2]]), f = [0, 1, 2].map(i => up[i] - kd * rel[i] + hb[i]);
  s.acc = rot(inv(s.q), f).map(x => x / G); for (let i = 0; i < 3; i++) { s.v[i] += (f[i] - (i === 1 ? G : 0)) * dt; s.p[i] += s.v[i] * dt; }
  s.gnd = 0; const spd = Math.hypot(...s.v);
  if (s.p[1] <= .05) {
    const u = rot(s.q, [0, 1, 0])[1]; s.p[1] = .05; if (root.World?.water(s.p[0], s.p[2])) { s.crash = 'سقطت في نهر دجلة'; return; }
    if (s.v[1] < -4.5 || Math.hypot(s.v[0], s.v[2]) > 7) { s.crash = `ارتطام بالأرض بسرعة ${E.f1(spd)} m/s`; return; } if (u < .4) { s.crash = 'انقلبت على الأرض'; return; }
    s.gnd = 1; if (s.v[1] < 0) s.v[1] = 0; if (F < m * G * .9) { const k = Math.exp(-dt * 9); s.v[0] *= k; s.v[2] *= k; w[0] *= k; w[1] *= k; w[2] *= k; const h = heading(s), l = yawQ(h), b = 1 - Math.exp(-dt * 10), sg = Math.sign(s.q[0] * l[0] + s.q[2] * l[2]) || 1; s.q = s.q.map((x, i) => x + (l[i] * sg - x) * b); const nn = Math.hypot(...s.q); s.q = s.q.map(x => x / nn); }
  }
  const h = root.World?.hit(s.p[0], s.p[1], s.p[2], .18) || hit?.(s.p); if (h) { s.crash = `اصطدمت: ${h}`; return; }
  if (Math.hypot(s.p[0], s.p[2]) > 480 || s.p[1] > 160) s.crash = 'خرجت من منطقة الطيران';
}
/* المتحكم: يحوّل خطأ معدل الدوران إلى فرق بين المحركات، مع معايرة تلقائية حسب عزم القصور */
function gains(P) { const g = P.a * 4 * P.Tm * 2 * Math.max(.25, P.hov) / P.Ix, bw = clamp(.55 / P.tau, 9, 26); return { kp: bw / g, ki: bw * 5 / g, kd: bw * .012 / g, ky: Math.min(.16, 7 / (P.kq / P.kt * 2.2 * 4 * P.Tm * 2 * Math.max(.25, P.hov) / P.Iy)) }; }
/* مضاعفات المستخدم فوق القيم المحسوبة تلقائيًا */
const tune = (g, t) => t ? { kp: g.kp * t.p, ki: g.ki * t.i, kd: g.kd * t.d, ky: g.ky } : g;
function rateCtl(s, sp, thr, dt) {
  const g = s.gn ||= tune(gains(s.P), s.tn), r = rates(s), o = [0, 0, 0];
  /* قراءة الجايروسكوب بعد المرشحات: متأخرة، وفيها ما تبقى من الضوضاء */
  const nf = s.nf; if (nf) { s.mr ||= [...r]; const k = 1 - Math.exp(-dt / Math.max(nf.tau, 1e-4)); for (let i = 0; i < 3; i++) r[i] = s.mr[i] += (r[i] - s.mr[i]) * k; }
  for (let i = 0; i < 3; i++) { const e = (sp[i] - r[i]) * RAD; if (s.gnd && thr < .12) s.it[i] = 0; else s.it[i] = clamp(s.it[i] + e * dt, -.6, .6); const df = (r[i] - s.pr[i]) * RAD / dt; s.pr[i] = r[i]; s.fl[i] += (df - s.fl[i]) * Math.min(1, dt * 500); o[i] = i < 2 ? g.kp * e + g.ki * s.it[i] - g.kd * s.fl[i] : g.ky * e + g.ky * 2 * s.it[i]; o[i] = clamp(o[i], -.45, .45); }
  let m = [thr - o[0] - o[1] - o[2], thr - o[0] + o[1] + o[2], thr + o[0] - o[1] + o[2], thr + o[0] + o[1] - o[2]];
  if (nf) m = m.map(x => x + rnd(s) * nf.jit * 3.46);
  /* خلاط مع حفظ فرق العزم عند بلوغ الحد (Airmode) */
  const hi = Math.max(...m), lo = Math.min(...m), sh = hi > 1 ? 1 - hi : lo < .04 ? .04 - lo : 0; return m.map(x => clamp(x + sh, .04, 1));
}
/* منحنى Actual Rates: الحساسية عند المركز، والمعدل الأقصى، ونسبة Expo */
const actual = (x, r) => { const a = Math.abs(x), ex = a * (x ** 5 * r[2] + x * (1 - r[2])), cs = x * r[0]; return cs + Math.max(0, r[1] - r[0]) * ex; };
/* الأوضاع: easy تثبيت الأفق والارتفاع، angle تثبيت الأفق، acro معدلات دوران فقط */
function pilot(s, st, mode, rt, dt, maxA = 45) {
  let sp, thr = clamp(st.t, 0, 1); const an = angles(s);
  if (mode === 'acro') sp = [actual(st.r, rt.rp), -actual(st.p, rt.rp), actual(st.y, rt.y)];
  else {
    sp = [clamp((st.r * maxA - an[0]) * 7, -500, 500), clamp((-st.p * maxA - an[1]) * 7, -500, 500), actual(st.y, rt.y) * (mode === 'easy' ? .35 : .6)];
    if (mode === 'easy') { const cl = Math.abs(st.t - .5) < .06 ? 0 : (st.t - .5) * 2; if (s.gnd && cl <= 0) { thr = 0; s.ah = null; s.vi = 0; } else { if (cl) s.ah = null; else s.ah ??= s.p[1]; const vt = cl ? cl * 5 : clamp((s.ah - s.p[1]) * 1.6, -3, 3), e = vt - s.v[1]; s.vi = clamp((s.vi || 0) + e * dt * .12, -.3, .4); const tl = Math.max(.45, Math.cos(an[0] * RAD) * Math.cos(an[1] * RAD)); thr = clamp((s.P.hov + s.vi + e * .11) / Math.sqrt(tl), 0, .92); } }
  }
  s.sp = sp; if (s.dead) thr = 0; return rateCtl(s, sp, thr, dt);
}
root.Rigid = { make, step, pilot, rateCtl, rates, angles, heading, rot, inv, mul, yawQ, actual, params, gains };
})(typeof window !== 'undefined' ? window : globalThis);
