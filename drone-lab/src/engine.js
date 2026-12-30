/* محرك الحسابات: دوال خالصة بلا واجهة، تُستعمل في كل المحاكيات وفي التطبيق لاحقًا.
   الوحدات: متر، كغم، نيوتن، فولت، أمبير، ثانية. النموذج تقريبي مبني على معاملات نموذجية. */
(function (root) {
const G = 9.81, IN = 0.0254;
/* الجو: يتغيران مع حرارة الجو في التصميم. المعايرة عند 35 درجة */
let RHO = 1.225, AMB = 35;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/* n محركات الرفع أو الدفع العاملة معًا، all عددها الكلي */
const TYPES = { bi: { n: 2, all: 2 }, tri: { n: 3, all: 3 }, quad: { n: 4, all: 4 }, penta: { n: 5, all: 5 }, hexa: { n: 6, all: 6 }, octo: { n: 8, all: 8 }, wing: { n: 1, all: 1 }, vtol: { n: 4, all: 5 } };
const MATS = {
  carbon: { l: 'ألياف كربون', s: 500, E: 60, m: 1 }, alu: { l: 'ألمنيوم 6061', s: 240, E: 69, m: 1.45 },
  nylon: { l: 'نايلون مقوّى بالزجاج', s: 120, E: 6, m: 1.1 }, pla: { l: 'طباعة ثلاثية الأبعاد PLA', s: 45, E: 3, m: 1.15 } };
const CHEM = {
  lipo: { l: 'ليثيوم بوليمر LiPo', nom: 3.7, g: c => 6 + 0.012 * c, curve: [[0, 3.0], [.05, 3.45], [.1, 3.6], [.2, 3.7], [.4, 3.78], [.6, 3.87], [.8, 4.02], [1, 4.2]] },
  lihv: { l: 'ليثيوم عالي الجهد LiHV', nom: 3.8, g: c => 5.8 + 0.012 * c, curve: [[0, 3.0], [.05, 3.45], [.1, 3.62], [.2, 3.73], [.4, 3.83], [.6, 3.95], [.8, 4.12], [1, 4.35]] },
  semi: { l: 'شبه صلبة Semi-solid (نحو 300 Wh/kg)', nom: 3.7, g: c => 3.5 + 0.015 * c, curve: [[0, 2.8], [.05, 3.3], [.1, 3.48], [.2, 3.6], [.4, 3.73], [.6, 3.85], [.8, 4.02], [1, 4.2]] },
  liion: { l: 'ليثيوم أيون Li-ion', nom: 3.6, g: () => 4.4, curve: [[0, 2.6], [.05, 3.0], [.1, 3.2], [.2, 3.4], [.4, 3.58], [.6, 3.75], [.8, 3.95], [1, 4.2]] } };
const RADIO = {
  elrs24: { l: 'ExpressLRS 2.4 GHz', f: 2440, s: -108 }, elrs9: { l: 'ExpressLRS 868/915 MHz', f: 900, s: -117 },
  gemx: { l: 'ExpressLRS GemX مزدوج النطاق (LR1121)', f: 900, s: -120 },
  crsf: { l: 'Crossfire 868/915 MHz', f: 900, s: -120 }, d16: { l: 'FrSky D16 2.4 GHz', f: 2440, s: -98 },
  afhds: { l: 'FlySky AFHDS 2A 2.4 GHz', f: 2440, s: -95 } };
const ENV = { open: { l: 'أرض مفتوحة', a: 10 }, sub: { l: 'ضواحٍ وأشجار', a: 20 }, city: { l: 'مدينة ومبانٍ', a: 32 } };
const FC = {
  bf: { l: 'F405 مع Betaflight', nav: 1, uart: 5, loop: 8000 }, inav: { l: 'F722 مع INAV', nav: 1, uart: 5, loop: 4000 },
  ap: { l: 'H743 مع ArduPilot', nav: 1, uart: 7, loop: 2000 }, basic: { l: 'متحكم تعليمي بلا ملاحة', nav: 0, uart: 1, loop: 400 } };
const VTX = {
  none: { l: 'بدون كاميرا', w: 0, ms: 0, g: 0 }, analog: { l: 'بث تماثلي 5.8 GHz', w: 4, ms: 25, g: 18 },
  hdz: { l: 'رقمي HDZero ثابت التأخير', w: 6, ms: 17, g: 25 }, walk: { l: 'رقمي Walksnail Avatar', w: 8, ms: 28, g: 30 }, o4: { l: 'رقمي DJI O4 Pro', w: 9, ms: 26, g: 35 },
  digital: { l: 'بث رقمي عام', w: 9, ms: 35, g: 45 }, wifi: { l: 'كاميرا Wi-Fi', w: 3, ms: 180, g: 25 } };
const GPSC = { none: { l: 'بدون GPS', v: 0 }, gps: { l: 'GPS فقط', v: 10 }, two: { l: 'GPS + GLONASS', v: 17 }, four: { l: 'GPS + GLONASS + Galileo + BeiDou', v: 30 } };
/* نوع المستقبل: خطأ المدى المكافئ بالمتر، والكتلة */
const GMOD = { l1: { l: 'أحادي التردد L1 (فئة M10)', e: 1.8, g: 10, w: .1 }, l5: { l: 'مزدوج التردد L1/L5 (فئة F10)', e: .9, g: 14, w: .3 }, rtk: { l: 'RTK سنتيمتري مع محطة أرضية (فئة F9P وX20P)', e: 1.2, g: 35, w: .6 } };
const ESCP = {
  pwm: { l: 'PWM تقليدي', us: 2000 }, os125: { l: 'OneShot125', us: 250 }, ds300: { l: 'DShot300', us: 53.3 }, ds600: { l: 'DShot600', us: 26.7 } };
/* AWG: مقاومة ملي أوم/متر، القطر الخارجي مع العازل ملم */
const AWG = { 10: [3.28, 5.5], 12: [5.21, 4.5], 14: [8.29, 3.5], 16: [13.2, 3], 18: [21, 2.3], 20: [33.3, 1.8], 22: [53, 1.7] };
const CONN = { xt30: { l: 'XT30', a: 30 }, xt60: { l: 'XT60', a: 60 }, xt90: { l: 'XT90', a: 90 } };

function parseMotor(code) {
  const m = /^\s*(\d{2})(\d{2}(?:\.\d)?)\s*$/.exec(String(code));
  if (!m) return null;
  const D = +m[1], H = +m[2];
  return D >= 8 && D <= 90 && H >= 2 && H <= 50 ? { D, H } : null;
}
/* معاملات المعايرة على جداول اختبار منشورة */
const CAL = [3.27, .167, .0266, .1261, .625, .709, .35];
function motor(d) {
  const p = parseMotor(d.mcode) || { D: 22, H: 7 }, vol = p.D * p.D * p.H, kv = clamp(+d.kv || 1000, 50, 30000);
  const Kt = 60 / (2 * Math.PI * kv), Km = 2.97e-5 * Math.pow(vol, .82), R = CAL[0] * Math.pow(vol / 3388, CAL[1]) * (Kt / Km) ** 2; /* مقاومة مكافئة: الملف + المنظم + فقد الحديد */
  const Q0 = .0071 * Math.pow(vol / 3388, .8), I0 = Q0 / Kt;
  const Lmax = 233 * Math.pow(vol / 3388, .7) * Math.pow(clamp(kv / 1750, .05, 1.1), 1.15);
  return { D: p.D, H: p.H, vol, kv, Kt, R, I0, Q0, Lmax, Imax: Math.sqrt(Lmax / R), g: 32 * Math.pow(vol / 3388, .878) };
}
function prop(d) {
  const D = d.pd * IN, pd = clamp(d.pp / d.pd, .1, 1.5), B = +d.pb;
  const Ct = (CAL[2] + CAL[3] * pd) * Math.pow(B / 2, CAL[4]);
  let fm = CAL[5] - CAL[6] * (pd - .45) - .04 * (B - 2);
  if (d.pd < 5) fm *= .8 + .04 * d.pd;
  const Cp = .7979 * Math.pow(Ct, 1.5) / clamp(fm, .3, .75);
  const k = RHO / (4 * Math.PI ** 2);
  const dm = (d.dmg || 0) / 100;
  return { D, Ct, Cp, J0: pd * 1.2 + .1, kt: Ct * k * D ** 4 * (1 - .7 * dm), kq: Cp * k * D ** 5 / (2 * Math.PI) * (1 + .5 * dm), g: .16 * Math.pow(d.pd, 2) * (B / 2) ** .7 };
}
/* نقطة العمل عند خانق u وجهد V */
function atThrottle(m, p, u, V) {
  const a = m.R * p.kq / m.Kt, b = m.Kt, c = -(u * V - m.R * m.I0);
  if (c >= 0) return { w: 0, rpm: 0, T: 0, I: 0, Ib: 0, P: 0, loss: 0 };
  return fill(m, p, (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a), u);
}
function fill(m, p, w, u) {
  const I = p.kq * w * w / m.Kt + m.I0;
  return { w, u, rpm: w * 60 / (2 * Math.PI), T: p.kt * w * w, I, Ib: u * I, P: p.kq * w ** 3, loss: I * I * m.R + m.Q0 * w };
}
/* نقطة العمل المطلوبة لتوليد دفع T */
function atThrust(m, p, T, V) {
  const w = Math.sqrt(Math.max(0, T) / p.kt), I = p.kq * w * w / m.Kt + m.I0;
  return fill(m, p, w, (w * m.Kt + I * m.R) / V);
}
function voc(chem, s) {
  const c = CHEM[chem].curve; s = clamp(s, 0, 1);
  for (let i = 1; i < c.length; i++) if (s <= c[i][0]) { const [a, y] = c[i - 1], [b, z] = c[i]; return y + (z - y) * (s - a) / (b - a); }
  return c[c.length - 1][1];
}
function battery(d) {
  const Ah = d.mah / 1000, ch = CHEM[d.chem], Rc = .455 / (Ah * d.c) * (1 + Math.max(0, 25 - (d.atmp ?? 35)) * .025), Wh = Ah * d.cells * ch.nom;
  return { Ah, Wh, R: Rc * d.cells, Rc, maxA: Ah * d.c, g: Wh * ch.g(d.c) + 12, nom: ch.nom * d.cells };
}
function avionicsW(d) { return 2 + VTX[d.vtx].w + (d.gps === 'none' ? 0 : .3 + GMOD[d.gmod].w); }
function fullPower(d, m, p, b, n, soc) {
  const V0 = voc(d.chem, soc) * d.cells; let V = V0, o;
  for (let i = 0; i < 40; i++) { o = atThrottle(m, p, 1, V); V = .6 * V + .4 * Math.max(V0 * .3, V0 - n * o.Ib * b.R); }
  return { ...o, V };
}
function gpsInfo(d) {
  const jm = (d.gpsi || 0) / 100 * (d.gmod === 'l1' ? 1 : .6), sats = Math.round(GPSC[d.gps].v * (1 - (d.sky || 0) / 100) * (1 - jm));
  const hdop = sats >= 4 ? 3.6 / Math.sqrt(sats - 3) : Infinity;
  const rtk = d.gmod === 'rtk', fixed = rtk && sats >= 10;
  return { sats, hdop, sigma: (fixed ? .015 * hdop + .005 : rtk ? hdop * .35 : hdop * GMOD[d.gmod].e) * (1 + 4 * jm), ok: sats >= 6, fix: sats < 4 ? 'بلا حل' : sats < 6 ? 'حل ضعيف' : fixed ? 'RTK Fixed' : rtk ? 'RTK Float' : 'حل ثلاثي الأبعاد 3D' };
}
function link(d, dist) {
  const t = RADIO[d.tx], fspl = 20 * Math.log10(Math.max(dist, 1) / 1000) + 20 * Math.log10(t.f) + 32.44;
  const pt = 10 * Math.log10(d.txmw), rx = pt + 2 + 2 - fspl - ENV[d.env].a, nz = Math.max(0, (d.rfi || 0) * (t.f > 2000 ? 1 : d.tx === 'gemx' ? .3 : .45) - (d.aDiv ? 6 : 0)), margin = rx - RADIO[d.rx].s - nz;
  const zero = 1000 * Math.pow(10, (pt + 4 - ENV[d.env].a - RADIO[d.rx].s - nz - 32.44 - 20 * Math.log10(t.f)) / 20);
  return { pt, fspl, rx, nz, margin, max: zero, safe: zero / 2, bound: d.tx === d.rx };
}
function arm(d, T) {
  const mt = MATS[d.mat], L = d.wb / 2, I = d.armW * d.armT ** 3 / 12, F = T;
  return { stress: 6 * F * L / (d.armW * d.armT ** 2), defl: F * L ** 3 / (3 * mt.E * 1000 * I), sf: mt.s / (6 * F * L / (d.armW * d.armT ** 2)) };
}
/* ===== أثر الريح في المراوح: الريح الجانبية تقلل القدرة المستحثة أولًا، ثم يغلب عليها سحب الشفرات ===== */
function inWind(m, p, T, V, vr) {
  const o0 = atThrust(m, p, T, V); if (T <= 0 || vr < .1) return { ...o0, mu: 0, kH: 0 };
  const R = p.D / 2, vh = Math.sqrt(T / (2 * RHO * Math.PI * R * R)); let vi = vh; for (let i = 0; i < 12; i++) vi = .5 * vi + .5 * vh * vh / Math.hypot(vr, vi);
  const mu = vr / Math.max(1, o0.w * R), fp = .62 * vi / vh + .38 * (1 + 4.65 * mu * mu) + .03 * vr / vh, ft = 1 + 1.2 * mu * mu + .12 * (1 - vi / vh);
  const o = atThrust(m, { ...p, kt: p.kt * ft, kq: p.kq * fp * ft ** 1.5 }, T, V); return { ...o, mu, vi, vh, fp };
}
const TILT = Math.tan(35 * Math.PI / 180) * G;
/* تسارع السحب الأفقي: سحب البدن مع سحب الشفرات الدوارة H-force */
const dragA = (d, m, vr, wR) => .5 * RHO * (.012 * (d.wb / 220) ** 1.6 * 1.1 + .004) * vr * vr / m + G * 1.2 * vr / Math.max(20, wR);
/* ثبات الطائرة في مكانها أمام ريح سرعتها v */
function hold(d, c, v) {
  const m = c.g / 1000, V1 = voc(d.chem, .55) * d.cells; let V = V1, wR = c.hov.w * c.p.D / 2, a = 0, T = 0, o, I = 0; const av = avionicsW(d);
  for (let i = 0; i < 8; i++) { a = dragA(d, m, v, wR); T = m * Math.hypot(G, a) / c.n; o = inWind(c.m, c.p, T, V, v * Math.cos(Math.atan(a / G))); wR = o.w * c.p.D / 2; I = c.n * Math.min(o.u, 1.2) * o.I + av / V; V = Math.max(V1 * .4, V1 - I * c.b.R); }
  /* المراوح المواجهة للريح تنتج دفعًا أكبر، فيخفف المتحكم سرعتها ويزيد الخلفية */
  const dT = Math.min(.45, 1.1 * o.mu), hi = inWind(c.m, c.p, T * (1 + dT / 2), V, v), lo = inWind(c.m, c.p, T * (1 - dT / 2), V, v);
  return { v, a, tilt: Math.atan(a / G) * 180 / Math.PI, T, op: o, hi, lo, I, V, mu: o.mu, mach: (wR + v) / 343, rev: o.mu * 100, Tm: AMB + hi.loss * 80 / c.m.Lmax, min: c.b.Ah * .8 * 60 / I, ok: a <= TILT && hi.u < .97 && c.canHover };
}
function windMax(d, c) { if (!c.canHover) return 0; let a = 0, b = 40; if (hold(d, c, b).ok) return b; for (let i = 0; i < 11; i++) { const m = (a + b) / 2; hold(d, c, m).ok ? a = m : b = m; } return a; }
/* اهتزاز الهيكل من تلف الشفرات بوحدة g عند سرعة الدوران الحالية */
const vibe = (d, rpm) => (d.dmg || 0) * .09 * (rpm / 10000) ** 2 * (d.pd / 5) ** 1.5 * (d.aRpm ? .25 : 1);
function calc(d) {
  AMB = d.atmp ?? 35; RHO = 1.225 * 308.15 / (273.15 + AMB);
  const n = TYPES[d.type].n, m = motor(d), p = prop(d), b = battery(d), mt = MATS[d.mat];
  const isW = d.type === 'wing' || d.type === 'vtol', all = TYPES[d.type].all, S0 = d.span * d.chord / 1e6;
  const w = { frame: isW ? 2100 * Math.pow(S0, 1.05) * (d.type === 'vtol' ? 1.35 : 1) : 110 * Math.pow(d.wb / 220, 1.35) * Math.pow(n / 4, .7) * mt.m, motors: m.g * all, props: p.g * all,
    esc: all * (3 + .18 * d.escA), battery: b.g, avionics: 25 + VTX[d.vtx].g + (d.gps === 'none' ? 0 : 2 + GMOD[d.gmod].g) + ({ tri: 25, bi: 50, wing: 45, vtol: 45 }[d.type] || 0) + .02 * (isW ? d.span / 2 : d.wb), payload: +d.payload || 0 };
  const g = Object.values(w).reduce((a, x) => a + x, 0), W = g / 1000 * G;
  const full = fullPower(d, m, p, b, n, .9), twr = full.T * n / W;
  const V1 = voc(d.chem, .55) * d.cells; let hov = atThrust(m, p, W / n, V1), V = V1;
  const av = avionicsW(d);
  for (let i = 0; i < 12; i++) { V = Math.max(V1 * .4, V1 - (n * hov.Ib + av / V) * b.R); hov = atThrust(m, p, W / n, V); }
  const Ih = n * hov.Ib + av / V, canHover = hov.u < 1 && twr > 1;
  const c = { n, m, p, b, w, g, W, full, twr, hov, Ih, Vh: V, canHover, Itot: n * full.Ib + av / full.V,
    min: canHover ? b.Ah * .8 * 60 / Ih : 0, gW: hov.T / G * 1000 / Math.max(1e-6, hov.Ib * V),
    maxProp: d.wb * Math.sin(Math.PI / n) / 25.4 * .95, gap: d.wb * Math.sin(Math.PI / n) - d.pd * 25.4,
    mach: full.w * p.D / 2 / 343, pitchV: full.rpm / 60 * d.pp * IN, arm: arm(d, full.T), gps: gpsInfo(d), link: link(d, 500) };
  if (isW) {
    const wg = c.wing = wingGeo(d, W), cr = E0 => windThrust(m, p, wg.drag(wg.vc, W), E0, wg.vc); let o = cr(V1), Vv = V1; for (let i = 0; i < 6; i++) { Vv = Math.max(V1 * .4, V1 - (o.Ib + av / Vv) * b.R); o = cr(Vv); }
    let vm = wg.vc; while (vm < 80 && windThrottle(m, p, 1, full.V, vm).T > wg.drag(vm, W)) vm += .25;
    c.hovMin = c.min; c.cr = { ...o, V: Vv, vmax: vm, ok: o.u < 1 && vm > wg.vs * 1.3 }; const I = o.Ib + av / Vv; c.crI = I;
    const t = b.Ah * .8 * 60; c.min = c.cr.ok ? (d.type === 'vtol' ? Math.max(0, t - (c.canHover ? c.Ih : c.Itot) * 1.5) / I : t / I) : 0; c.load = c.g / (wg.S * 100);
    if (d.type === 'wing') { c.hov = o; c.Ih = I; c.canHover = c.cr.ok; c.gW = 0; }
    c.gap = d.type === 'wing' ? 999 : c.gap; if (d.type === 'wing') c.maxProp = d.span / 25.4 * .3;
  }
  let vm; Object.defineProperty(c, 'vmax', { get: () => vm ??= d.type === 'wing' ? 0 : windMax(d, c) }); c.vib = vibe(d, c.hov.rpm);
  c.need = d.type === 'wing' ? c.wing.drag(c.wing.vc, W) / G * 1000 : c.g / n;
  c.checks = checks(d, c);
  return c;
}
const f0 = x => Math.round(x).toLocaleString('en-US'), f1 = x => (Math.round(x * 10) / 10).toFixed(1), f2 = x => x.toFixed(2);
function checks(d, c) {
  const r = [], add = (id, part, lv, t, x) => r.push({ id, part, lv, t, x });
  if (c.wing) {
    const g = c.wing, v = c.cr;
    add('stall', 'frame', v.ok ? v.vmax < g.vs * 1.8 ? 'warn' : 'ok' : 'bad', `سرعة الانهيار ${f1(g.vs)} m/s والقصوى ${f1(v.vmax)} m/s`, v.ok ? 'المدى بين السرعتين هو مجال الطيران الآمن. سرعة الطواف ' + f1(g.vc) + ' m/s.' : 'القدرة لا تكفي للطيران المستوي. كبّر الجناح أو خفّف الوزن أو اختر خطوة مروحة أعلى.');
    add('load', 'frame', c.load > 110 ? 'bad' : c.load > 75 ? 'warn' : 'ok', `حمل الجناح ${f0(c.load)} g/dm²`, c.load > 75 ? 'جناح محمّل يحتاج سرعة إقلاع وهبوط عالية. زد مساحة الجناح.' : 'مناسب للإقلاع والهبوط بسرعة معتدلة.');
    add('ar', 'frame', g.AR < 4.5 ? 'warn' : 'ok', `نسبة الباع إلى الوتر ${f1(g.AR)}`, g.AR < 4.5 ? 'جناح قصير عريض، مقاومته المستحثة عالية. زد الباع.' : 'كفاءة الجناح مقبولة.');
    if (d.wind > g.vc * .6) add('wind', 'frame', d.wind > g.vc * .9 ? 'bad' : 'warn', `الريح ${f0(d.wind)} m/s مقابل طواف ${f1(g.vc)} m/s`, 'قد لا تتقدم الطائرة عكس الريح. لا تطر بهذه الظروف.');
  }
  if (d.type === 'wing') add('twr', 'motor', c.twr < .3 ? 'bad' : c.twr < .5 ? 'warn' : 'ok', `نسبة الدفع إلى الوزن ${f2(c.twr)}`, c.twr < .5 ? 'الإقلاع من المدرج بطيء أو متعذر. المطلوب 0.5 فأكثر للجناح الثابت.' : 'تكفي للإقلاع والصعود، فالجناح هو الذي يحمل الوزن.');
  else add('twr', 'motor', c.twr < 1.2 ? 'bad' : c.twr < 2 ? 'warn' : 'ok', `نسبة الدفع إلى الوزن ${f1(c.twr)}`,
    c.twr < 1.2 ? 'الطائرة لا تقلع أو لا يمكن التحكم بها. خفّف الوزن أو استعمل محركًا ومروحة أكبر.' : c.twr < 2 ? 'تقلع لكن الاحتياط قليل أمام الريح والمناورة. المطلوب 2 فأكثر.' : 'احتياط كافٍ للإقلاع والمناورة.');
  const mr = c.full.I / c.m.Imax;
  add('heat', 'motor', mr > 1.25 ? 'bad' : mr > 1 ? 'warn' : 'ok', `تيار المحرك الأقصى ${f1(c.full.I)} A من حد تقديري ${f1(c.m.Imax)} A`,
    mr > 1.25 ? 'المحرك يحترق عند الخانق الكامل. قلّل قطر المروحة أو خطوتها أو KV أو عدد الخلايا.' : mr > 1 ? 'مقبول لثوانٍ فقط. لا تُطل الطيران بالخانق الكامل.' : 'المحرك ضمن حدوده الحرارية.');
  const er = d.escA / c.full.I;
  add('esc', 'esc', er < 1 ? 'bad' : er < 1.2 ? 'warn' : 'ok', `منظم السرعة ${f0(d.escA)} A مقابل سحب ${f1(c.full.I)} A`,
    er < 1.2 ? `اختر منظمًا لا يقل عن ${f0(Math.ceil(c.full.I * 1.2 / 5) * 5)} A (السحب مع هامش 20%).` : 'الهامش 20% أو أكثر.');
  const br = c.b.maxA / c.Itot;
  add('batt', 'battery', br < .7 ? 'bad' : br < 1.1 ? 'warn' : 'ok', `البطارية تعطي ${f0(c.b.maxA)} A والسحب الأقصى ${f0(c.Itot)} A`,
    br < 1.1 ? 'ارفع السعة أو معدل التفريغ C، أو حدّد الخانق الأقصى، وإلا هبط الجهد وسخنت البطارية.' : 'معدل التفريغ كافٍ.');
  if (d.type !== 'wing') add('gap', 'prop', c.gap < 0 ? 'bad' : d.pd > c.maxProp ? 'warn' : 'ok', c.gap < 0 ? 'المراوح تتداخل مع بعضها' : `الفراغ بين مروحتين متجاورتين ${f0(c.gap)} mm`,
    d.pd > c.maxProp ? `أكبر مروحة لهذا الهيكل ${f1(c.maxProp)} بوصة تقريبًا.` : 'المروحة مناسبة لمقاس الهيكل.');
  add('mach', 'prop', c.mach > .9 ? 'bad' : c.mach > .72 ? 'warn' : 'ok', `سرعة طرف الريشة ${f2(c.mach)} ماخ`, c.mach > .72 ? 'تقترب من سرعة الصوت: ضجيج وهبوط في الكفاءة. خفّض KV أو القطر.' : 'بعيدة عن سرعة الصوت.');
  if (d.type !== 'wing') add('arm', 'frame', c.arm.sf < 1.5 ? 'bad' : c.arm.sf < 3 ? 'warn' : 'ok', `معامل أمان الذراع ${f1(c.arm.sf)}`, c.arm.sf < 3 ? 'زد سماكة الذراع أولًا، فالإجهاد يقل مع مربع السماكة.' : 'الذراع يتحمل الدفع الكامل.');
  add('bind', 'radio', c.link.bound ? 'ok' : 'bad', c.link.bound ? 'المرسل والمستقبل بالبروتوكول نفسه' : 'بروتوكول المرسل لا يطابق المستقبل', c.link.bound ? `المدى الآمن التقديري ${f0(c.link.safe)} m.` : 'لن يتم الاقتران (Binding). اختر البروتوكول نفسه للطرفين.');
  const need = 1 + (d.gps !== 'none') + (d.vtx !== 'none'), u = FC[d.fc].uart;
  add('uart', 'fc', u < need ? 'bad' : 'ok', `منافذ UART المطلوبة ${need} والمتاحة ${u}`, u < need ? 'المتحكم لا يكفي لتوصيل المستقبل مع بقية الملحقات.' : 'المنافذ كافية.');
  const nav = FC[d.fc].nav && c.gps.ok;
  add('nav', 'gps', nav ? 'ok' : d.gpsReq ? 'bad' : 'warn', nav ? `العودة إلى نقطة الإقلاع متاحة (${c.gps.sats} قمرًا)` : 'وحدة GPS غير جاهزة للملاحة', nav ? 'المتحكم يدعم الملاحة والأقمار كافية.' : 'تحتاج متحكمًا يدعم الملاحة ووحدة GPS ترى 6 أقمار على الأقل. عند فقد الإشارة ستهبط الطائرة في مكانها.');
  if (c.n > 4 && (d.fc === 'bf' || d.fc === 'inav')) add('cpu', 'fc', 'warn', `معالج ${d.fc === 'bf' ? 'F405' : 'F722'} مع ${c.n} محركات`, 'توجيهات Betaflight للمصنّعين تحصر تصاميم F4 وF7 الجديدة بأربعة مخارج محركات. اختر متحكم H7 للخماسية وما فوقها.');
  const wr = wire(d, c);
  add('wire', 'wiring', wr.T > 180 || c.Ih > CONN[d.conn].a ? 'bad' : wr.T > 110 || c.Itot > CONN[d.conn].a * 2 ? 'warn' : 'ok', `سلك ${d.awg} AWG مع موصل ${CONN[d.conn].l}`, `حرارة السلك المتوقعة ${f0(wr.T)}°C وهبوط الجهد عند الذروة ${f2(wr.dV)} V.${c.Itot > CONN[d.conn].a * 2 ? ` ذروة التيار ${f0(c.Itot)} A أعلى من ضعف تيار الموصل المستمر، فلا تُطل الخانق الكامل أو اختر موصلًا أكبر.` : ''}`);
  add('usb', 'fc', d.usbOn ? 'bad' : 'ok', d.usbOn ? 'كابل USB ما زال موصولًا' : 'كابل USB مفصول', d.usbOn ? 'المتحكم يمنع تسليح المحركات أثناء الاتصال بالحاسوب. افصل الكابل قبل الطيران.' : 'جاهز للتسليح.');
  if (d.type !== 'wing') { const pk = d.wind * (1 + (d.gust || 0) / 50); if (pk > 3 && c.canHover && !hold(d, c, pk / .7).ok) add('gale', 'frame', pk > c.vmax ? 'bad' : 'warn', `هبّات الريح ${f0(pk)} m/s وأقصى ريح تثبت أمامها ${f0(c.vmax)} m/s`, 'فوق هذا الحد تنجرف الطائرة مع الريح مهما كان المتحكم جيدًا. أجّل الطيران، أو زد الدفع وقلّل مساحة الهيكل.'); }
  if (c.link.bound && c.link.safe < 400) add('rf', 'radio', c.link.safe < 150 ? 'bad' : 'warn', `المدى الآمن للإشارة ${f0(c.link.safe)} m`, 'ضوضاء الموجات أو العوائق تقصّر المدى. انتقل إلى 900 MHz، أو استعمل هوائيين متنوعين، أو ابتعد عن مصادر البث.');
  if (c.vib > .3) add('vib', 'prop', c.vib > 1.2 ? 'bad' : 'warn', `اهتزاز الهيكل ${f1(c.vib)} g`, 'شفرة متشققة أو غير موزونة. استبدلها، فالاهتزاز يربك الجايروسكوب ويسخّن المحرك.');
  if ((d.mag || 0) * (d.aMast ? .25 : 1) > 20) add('mag', 'gps', (d.mag || 0) * (d.aMast ? .25 : 1) > 50 ? 'bad' : 'warn', `خطأ البوصلة ${f0((d.mag || 0) * (d.aMast ? .25 : 1))}°`, 'تدور الطائرة حول النقطة بدل الثبات عليها. ارفع البوصلة على سارية وابتعد عن الحديد وخطوط الكهرباء.');
  const top = root.World ? root.World.top : 24; if (d.type !== 'wing' && d.rth < top + 3) add('rth', 'gps', 'warn', `ارتفاع العودة ${f0(d.rth)} m وأعلى عائق ${f0(top)} m`, 'قد تصطدم الطائرة بمئذنة أو برج أثناء العودة الآلية. ارفعه فوق أعلى عائق بثلاثة أمتار على الأقل.');
  return r;
}
function wire(d, c) {
  const [r, od] = AWG[d.awg], L = d.wlen / 100, cont = c.Ih * 1.6;
  return { cont, dV: c.Itot * 2 * L * r / 1000, loss: c.Itot ** 2 * 2 * L * r / 1000, T: AMB + cont ** 2 * r / 1000 / (15 * Math.PI * od / 1000) };
}
/* محاكي PID لمحور واحد: خطوة 20° ثم اضطراب عند 1 ثانية */
function pid(P, I, D) {
  const PK = .0004, DK = .000008, IK = .0015, dt = .0005, tau = .035, K = 900, N = 4000, pts = []; const dl = new Float64Array(12); let th = 0, w = 0, mt = 0, it = 0, wf = 0, wp = 0, s = 7, over = 0, last = 0, e2 = 0, nz = 0, up = 0;
  const rnd = () => (s = s * 16807 % 2147483647) / 2147483647 - .5;
  for (let i = 0; i < N; i++) {
    const t = i * dt, ref = t < .1 ? 0 : 20, e = ref - th, wr = clamp(e * 7, -300, 300), gy = dl[i % 12] + rnd() * 6; dl[i % 12] = w;
    wf += (gy - wf) * dt / (dt + .0016);
    const er = wr - wf; it = clamp(it + er * dt * I * IK, -.5, .5);
    const u = clamp(er * P * PK + it - (wf - wp) / dt * D * DK, -1, 1); wp = wf; nz += Math.abs(u - up); up = u;
    mt += (u - mt) * dt / tau;
    w += (mt * K * 9 - w * 1.2 + (t > 1 && t < 1.06 ? -4500 : 0) + (t > .05 ? -2500 : 0)) * dt; th += w * dt;
    if (t > .1 && t < 1) over = Math.max(over, th - 20);
    if (t > .1 && t < 1 && Math.abs(th - 20) > 1) last = t - .1;
    if (t > 1.6) e2 += (th - 20) ** 2 * dt;
    if (i % 16 === 0) pts.push([t, clamp(th, -40, 80)]);
  }
  return { pts, over: over / 20 * 100, settle: last, osc: Math.sqrt(e2 / .4), final: th, noise: nz / N * 100 };
}

/* ===== محاكاة الطيران ===== */
const WPS = [[20, 28, -20], [40, 26, 46], [-62, 26, 120], [-90, 24, 175], [22, 28, 262]];
function newFlight() {
  return { mode: 'off', t: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, ax: 0, az: 0, soc: 1, V: 0, I: 0, mah: 0, u: 0, rpm: 0, Tm: AMB, Te: AMB, wp: 0, ph: '', cut: 0, lost: 0, fail: 0, gt: 0, fix: 0, gcut: 0, sat: 0, log: [], maxAlt: 0, maxD: 0, maxV: 0, lowV: 0, stuck: 0, fs: '' };
}
const say = (s, lv, x) => { s.log.push({ t: s.t, lv, x }); };
/* الملاحة متاحة: متحكم يدعمها، وتثبيت مكتمل، وإشارة غير مقطوعة */
const navOk = (s, d, c) => !!(FC[d.fc].nav && c.gps.ok && s.fix && !s.gcut);
/* التقاط الأقمار بعد التشغيل، بزمن مضغوط */
function acquire(s, d, c, dt) {
  if (d.gps === 'none') { s.sat = 0; s.fix = 0; return; }
  s.gt += dt; s.sat = s.gcut ? 0 : Math.round(c.gps.sats * (1 - Math.exp(-s.gt / 2.2)));
  if (!s.fix && s.sat >= 6 && s.gt > 3) { s.fix = 1; const e = c.gps.sigma; s.hx = .8 * e; s.hz = -.55 * e; say(s, 'ok', `اكتمل تثبيت GPS (${c.gps.fix})، سُجلت نقطة الإقلاع`); if (s.queue) { const q = s.queue; s.queue = ''; command(s, d, c, q); } }
}
const blocked = c => c.checks.filter(k => k.lv === 'bad' && ['usb', 'bind', 'uart', 'gap', 'nav'].includes(k.id));
function command(s, d, c, cmd) {
  if (cmd === 'gps') { if (d.gps === 'none') return say(s, 'bad', 'لا توجد وحدة GPS في هذا التصميم'); s.gcut = s.gcut ? 0 : 1; say(s, s.gcut ? 'warn' : 'ok', s.gcut ? 'فُقدت إشارة GPS' : 'عادت إشارة GPS'); return; }
  if (['arm', 'takeoff', 'mission'].includes(cmd) && s.mode === 'off' && !blocked(c).length && d.gps !== 'none' && c.gps.ok && !s.fix && !s.gcut && (d.gpsReq || cmd === 'mission')) { s.queue = cmd; return say(s, 'ok', 'بانتظار تثبيت GPS، وسيُنفَّذ الأمر عند اكتماله'); }
  const nav = navOk(s, d, c), air = s.y > .05 || ['takeoff', 'hover', 'mission', 'rth', 'land'].includes(s.mode);
  if (cmd === 'arm') {
    if (s.mode !== 'off') return;
    const stop = blocked(c);
    if (d.gpsReq && s.gcut) return say(s, 'bad', 'رُفض التسليح: لا توجد إشارة GPS');
    if (stop.length) return say(s, 'bad', 'رُفض التسليح: ' + stop.map(k => k.t).join('، '));
    s.mode = 'armed'; return say(s, 'ok', 'تم تسليح المحركات، المراوح تدور على الخانق الأدنى');
  }
  if (cmd === 'disarm') { if (s.mode === 'armed') { s.mode = 'off'; say(s, 'ok', 'أُطفئت المحركات'); } return; }
  if (cmd === 'takeoff' || cmd === 'mission') {
    if (s.mode === 'off') { command(s, d, c, 'arm'); if (s.mode === 'off') return; }
    if (cmd === 'mission' && !nav) return say(s, 'bad', 'المهمة الآلية تحتاج GPS ومتحكم ملاحة');
    if (s.mode === 'armed') { s.mode = 'takeoff'; s.stuck = 0; s.next = cmd === 'mission' ? 'mission' : 'hover'; s.wp = 0; s.gam = s.bank = s.va = 0; s.crs = undefined; s.hold = undefined; if (d.type === 'wing') { s.x = s.y = s.z = 0; s.yaw = Math.PI; } say(s, 'ok', d.type === 'wing' ? 'تسارع على المدرج' : d.type === 'vtol' && cmd === 'mission' ? 'إقلاع عمودي إلى ارتفاع 40 m' : 'إقلاع إلى ارتفاع 10 m'); }
    else if (cmd === 'mission' && s.mode === 'hover') { s.mode = 'mission'; s.wp = 0; say(s, 'ok', 'بدأت المهمة الآلية'); }
    return;
  }
  if (!air || s.mode === 'crash' || s.mode === 'off') return;
  if (cmd === 'hover') { s.mode = 'hover'; s.hp = null; s.crs = s.yaw; s.hold = s.y; if (s.fw) { s.fw = 0; s.ax = s.az = 0; } say(s, 'ok', d.type === 'wing' ? 'طيران مستوٍ وتحكم يدوي' : 'تحويق وتحكم يدوي'); }
  if (cmd === 'land') { s.mode = 'land'; s.ph = ''; s.crs = s.yaw; say(s, 'ok', d.type === 'wing' ? (nav ? 'توجّه إلى خط المدرج للهبوط' : 'هبوط انزلاقي إلى الأمام') : 'هبوط في المكان الحالي'); }
  if (cmd === 'rth') {
    if (!nav) return say(s, 'bad', 'العودة إلى نقطة الإقلاع غير متاحة: تحتاج GPS ومتحكم ملاحة');
    s.mode = 'rth'; s.ph = 'climb'; say(s, 'ok', `العودة إلى نقطة الإقلاع على ارتفاع ${f0(c.wing && (d.type === 'wing' || s.fw) ? d.rth : Math.max(s.y, d.rth))} m`);
  }
  if (cmd === 'cut') { s.cut = s.cut ? 0 : 1; say(s, s.cut ? 'warn' : 'ok', s.cut ? 'قُطعت إشارة المرسل' : 'عادت إشارة المرسل'); }
  if (cmd === 'fail') {
    if (s.fail) return; s.fail = 1; s.crs = s.yaw;
    if (d.type === 'wing') { say(s, 'warn', 'توقف المحرك: انزلاق وهبوط اضطراري'); s.mode = 'land'; return; }
    if (s.fw) { s.fail = 0; s.fw = 0; s.ax = s.az = 0; s.mode = 'land'; return say(s, 'warn', 'توقف محرك الدفع: عادت محركات الرفع لهبوط عمودي'); }
    if (c.n < 5) crash(s, `توقف محرك واحد، وطائرة لها ${c.n === 2 ? 'محركان' : c.n + ' محركات'} لا تستطيع حفظ توازنها`);
    else { say(s, 'warn', `توقف محرك واحد، بقية المحركات الـ${c.n - 1} تعوّض. هبوط اضطراري`); s.mode = 'land'; }
  }
}
function crash(s, why) { s.mode = 'crash'; s.why = why; s.u = 0; s.rpm = 0; s.I = 0; say(s, 'bad', 'تحطم: ' + why); }
/* الكهرباء والحرارة لكل خطوة، وتعيد 1 إذا تعطلت قطعة */
function elec(s, d, c, dt, op, Ib, idle) {
  s.u = op.u; s.rpm = op.rpm; s.Im = op.I;
  const V0 = voc(d.chem, s.soc) * d.cells, liion = d.chem === 'liion'; s.I = Ib + avionicsW(d) / (s.V || V0);
  const Vt = Math.max(V0 * .3, V0 - s.I * c.b.R); s.V = s.V ? s.V + (Vt - s.V) * Math.min(1, dt * 20) : Vt;
  s.mah += s.I * dt / 3.6; s.soc = Math.max(0, 1 - s.mah / d.mah);
  s.Tm += (op.loss - (s.Tm - AMB) * c.m.Lmax / 80) * dt / (c.m.g * .55);
  s.Te += (AMB + (op.I / d.escA) ** 2 * 65 - s.Te) * dt / 8;
  if (s.Te > 130) { crash(s, 'احترق منظم السرعة، تياره المقنن أقل من السحب'); return 1; }
  if (s.Tm > 135) { crash(s, 'احترق ملف المحرك من الحرارة الزائدة'); return 1; }
  if (!idle && s.V / d.cells < (liion ? 2.5 : 3)) { s.lowV += dt; if (s.lowV > 1.5) { crash(s, 'انهار جهد البطارية تحت الحمل وانطفأ المتحكم'); return 1; } } else s.lowV = 0;
  if (s.soc <= 0 && s.y > .1) { crash(s, 'نفدت البطارية في الجو'); return 1; }
  return 0;
}

/* ===== الجناح ===== */
const CLM = 1.2;
/* دفع المروحة وعزمها أثناء التقدم بسرعة va: يقلان مع نسبة التقدم J */
function adv(p, w, va) { const n = w / (2 * Math.PI), x = n > 0 ? clamp(va / (n * p.D) / p.J0, 0, 1) : 1; return { t: 1 - x, q: 1 - .78 * x }; }
function propT(m, p, w, va, u, V) { const a = adv(p, w, va), Q = p.kq * a.q * w * w, I = Q / m.Kt + m.I0; return { w, rpm: w * 60 / (2 * Math.PI), T: p.kt * a.t * w * w, I, u: u ?? (w * m.Kt + I * m.R) / V, P: Q * w, loss: I * I * m.R + m.Q0 * w }; }
function windThrottle(m, p, u, V, va) { let a = 0, b = V / m.Kt; for (let i = 0; i < 30; i++) { const w = (a + b) / 2, o = propT(m, p, w, va, u, V); if (u * V - o.I * m.R - w * m.Kt > 0) a = w; else b = w; } const o = propT(m, p, a, va, u, V); o.Ib = u * o.I; return o; }
function windThrust(m, p, T, V, va) { let a = 0, b = V / m.Kt; for (let i = 0; i < 30; i++) { const w = (a + b) / 2; if (propT(m, p, w, va, 0, V).T < T) a = w; else b = w; } const o = propT(m, p, b, va, null, V); o.Ib = Math.min(o.u, 1) * o.I; return o; }
function wingGeo(d, W) {
  const b = d.span / 1000, ch = d.chord / 1000, S = b * ch, AR = b / ch, cd0 = d.type === 'vtol' ? .08 : .055, k = 1 / (Math.PI * .8 * AR), vs = Math.sqrt(2 * W / (RHO * S * CLM));
  const drag = (v, L) => { const q = .5 * RHO * v * v * S; return q * cd0 + k * L * L / q; };
  return { b, ch, S, AR, cd0, k, vs, drag, vc: Math.max(1.35 * vs, Math.sqrt(2 * W / (RHO * S) * Math.sqrt(k / cd0))) };
}
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const hitB = (s, d) => { const h = root.World ? root.World.hit(s.x, s.y, s.z, Math.min(.6, d.wb / 2000)) : ''; if (!h) return 0; crash(s, s.mode === 'rth' ? `اصطدمت أثناء العودة الآلية: ${h}، وارتفاع العودة ${f0(d.rth)} m` : `اصطدمت: ${h}`); return 1; };
/* ريح متغيرة: تزداد مع الارتفاع، وتقل بين المباني مع اضطراب أشد، وفوقها هبّات عشوائية متصلة */
function gustAt(s, d, dt) {
  s.rs ??= 12345; const rn = () => ((s.rs = s.rs * 16807 % 2147483647) / 2147483647 - .5) * 3.46, sh = root.World && root.World.sheltered(s.x, s.y, s.z), pf = (clamp(s.y, 1, 120) / 10) ** .18 * (sh ? .5 : 1), v = d.wind * pf, sg = d.wind * (d.gust ?? 25) / 100 * (sh ? .9 : 1), k = Math.exp(-dt / 1.6), q = Math.sqrt(1 - k * k);
  s.g1 = (s.g1 || 0) * k + rn() * sg * q; s.g2 = (s.g2 || 0) * k + rn() * sg * .8 * q; s.g3 = (s.g3 || 0) * k + rn() * sg * .35 * q;
  const a = (-48 - (d.wdir ?? 315)) * Math.PI / 180, S = Math.sin(a), C = Math.cos(a), u = v + s.g1; return [u * S + s.g2 * C, s.y > .3 ? s.g3 : 0, u * C - s.g2 * S];
}
let PLAN = null; const setPlan = p => { PLAN = p && p.w.length ? p : null; };
const WPW = [[70, -140], [135, 30], [90, 185], [0, 215]];
function stepWing(s, d, c, dt, inp, nav, wx, wz) {
  const m = c.g / 1000, W = c.W, g = c.wing, V0 = voc(d.chem, s.soc) * d.cells, Vb = s.V || V0, vt = d.type === 'vtol', dist = Math.hypot(s.x, s.z);
  if (Math.hypot(s.x, s.z) > 760) return crash(s, 'خرجت من منطقة الطيران');
  if (s.mode === 'armed') { elec(s, d, c, dt, atThrottle(c.m, c.p, .06, V0), .1, 1); return; }
  s.gam ??= 0; s.bank ??= 0; s.va ??= 0;
  let vT = g.vc, alt = 45, course = s.crs ?? s.yaw, sink = null, i = s.margin < 0 ? { x: 0, y: 0, yaw: 0, up: 0 } : inp;
  const to = (x, z) => { course = Math.atan2(x - s.x, z - s.z); return Math.hypot(x - s.x, z - s.z); };
  const roll = s.y <= 0;
  /* حد مساحة الطيران */
  if (dist > 600 && !roll && s.mode !== 'land' && s.mode !== 'rth' && !s.fence) { s.fence = 1; if (s.mode === 'takeoff') { say(s, 'bad', 'الدفع لا يكفي للصعود إلى الارتفاع المطلوب: هبوط اضطراري'); s.fail = 1; s.crs = s.yaw; s.mode = 'land'; } else { say(s, 'warn', 'بلغت حد مساحة الطيران 600 m: استدارة نحو نقطة الإقلاع'); s.mode = 'hover'; s.crs = Math.atan2(-s.x, -s.z); } }
  if (dist < 450) s.fence = 0;
  if (s.mode === 'takeoff') { course = Math.PI; if (s.x) course += clamp(s.x * .02, -.3, .3); vT = g.vc * 1.05; if (s.y > 35) { s.mode = s.next; s.crs = s.yaw; s.hold = 45; say(s, 'ok', s.next === 'mission' ? 'بدأت المهمة الآلية' : 'اكتمل الصعود، طيران مستوٍ وتحكم يدوي'); } }
  else if (s.mode === 'mission') { const w = WPW[s.wp], e = to(w[0], w[1]); if (e < 25) { s.wp++; say(s, 'ok', `نقطة المسار ${s.wp} من ${WPW.length}`); if (s.wp >= WPW.length) command(s, d, c, 'rth'); } }
  else if (s.mode === 'rth') { const e = to(0, 0); alt = d.rth; if (vt && e < 55) { s.fw = 0; s.ph = 'back'; s.ra = s.y; s.ax = s.az = 0; say(s, 'ok', 'انتقال إلى محركات الرفع قرب نقطة الإقلاع'); return; } if (!vt && e < 30) { s.mode = 'land'; s.ph = 'ip'; s.home = 1; say(s, 'ok', 'فوق نقطة الإقلاع، بدأ نمط الاقتراب إلى المدرج'); } }
  else if (s.mode === 'hover') { s.hold = clamp((s.hold ?? s.y) + i.up * 6 * dt, 8, 120); alt = s.hold; vT = i.y >= 0 ? g.vc * (1 + .45 * i.y) : g.vc + (g.vc - .82 * g.vs) * i.y; if (i.x || i.yaw) s.crs = s.yaw; course = s.crs ??= s.yaw; }
  else if (s.mode === 'land') {
    if (vt) { s.fw = 0; s.ax = s.az = 0; return; }
    if (!nav || s.fail) { s.crs ??= s.yaw; course = s.crs; vT = g.vs * 1.3; sink = s.y > 2.5 ? -.09 : -.02; }
    else if (s.ph !== 'fin') { if (s.ph !== 'ip') s.ph = 'ip'; const e = to(70, -330); alt = 25; vT = g.vs * 1.4; if (e < 30) { s.ph = 'fin'; say(s, 'ok', 'على خط المدرج، هبوط تدريجي'); } }
    else { course = Math.atan2(-s.x, 40); alt = Math.max(0, (-78 - s.z) * .12); vT = g.vs * 1.3; if (s.y < 2 && s.z > -130) sink = -.03; }
  }
  /* تعويض انحراف الريح الجانبية */
  const cw = wx * Math.cos(course) - wz * Math.sin(course), yd = nav && !roll ? course - Math.asin(clamp(cw / Math.max(s.va, 6), -.7, .7)) : course;
  let bd = clamp(wrap(yd - s.yaw) * 1.6, -.7, .7); if (s.mode === 'hover' && (i.x || i.yaw)) bd = clamp(-(i.x + i.yaw) * .75, -.75, .75); if (s.y < 3) bd = clamp(bd, -.12, .12);
  s.bank += (bd - s.bank) * Math.min(1, dt * 4);
  const va = Math.max(s.va, .1), q = .5 * RHO * va * va * g.S;
  /* الخانق */
  const cap = s.fail ? { T: 0, I: 0, Ib: 0, u: 0, rpm: 0, loss: 0 } : windThrottle(c.m, c.p, 1, Vb, va);
  if (roll) {
    if (root.World && root.World.water(s.x, s.z)) return crash(s, 'سقطت في نهر دجلة');
    if (s.mode !== 'takeoff') { s.va -= 3.2 * dt; if (s.va <= .3) { s.va = 0; s.vx = s.vz = s.vy = 0; s.mode = 'off'; s.done = 1; s.home = 0; s.ph = ''; s.fs = ''; s.bank = s.gam = 0; s.rpm = 0; say(s, 'ok', `هبوط سليم ${Math.abs(s.x) < 6 && s.z < 18 && s.z > -145 ? 'على المدرج' : 'خارج المدرج'} وتوقف على بعد ${f1(dist)} m من نقطة الإقلاع، المستهلك ${f0(s.mah)} mAh`); return; } if (elec(s, d, c, dt, atThrottle(c.m, c.p, 0, Vb), 0, 1)) return; }
    else { s.va += ((cap.T - q * g.cd0) / m - .04 * G) * dt; s.va = Math.max(0, s.va); s.stuck += dt; if (elec(s, d, c, dt, cap, cap.Ib)) return; if (-s.z > 130 || s.stuck > 25) { s.mode = 'off'; s.va = 0; s.vx = s.vz = 0; s.done = 1; say(s, 'bad', `لم تقلع: لم تبلغ سرعة الإقلاع ${f1(g.vs * 1.2)} m/s قبل نهاية المدرج`); return; } if (s.va > g.vs * 1.2) { s.y = .05; s.gam = .06; say(s, 'ok', `ارتفعت عن المدرج عند سرعة ${f1(s.va)} m/s`); } }
    s.yaw += clamp(wrap((s.mode === 'takeoff' ? Math.PI : 0) - s.yaw), -.5, .5) * dt; s.x += Math.sin(s.yaw) * s.va * dt; s.z += Math.cos(s.yaw) * s.va * dt; s.vx = Math.sin(s.yaw) * s.va; s.vz = Math.cos(s.yaw) * s.va; s.maxV = Math.max(s.maxV, s.va); return;
  }
  const L1 = m * G / Math.cos(s.bank), Dg = g.drag(Math.max(va, g.vs * .6), Math.min(L1, CLM * q)), gmax = clamp((cap.T - Dg) / W * .85, -.25, .3);
  let gd = sink ?? clamp((s.mode === 'takeoff' ? 1 : (alt - s.y) * .05), -.2, .3); gd = Math.min(gd, s.fail ? -.13 : gmax); if (va < g.vs * 1.12 && !(s.mode === 'land' && s.y < 4)) gd = Math.min(gd, -.1);
  if (s.mode === 'hover' && i.y < -.5) gd = clamp((alt - s.y) * .05, -.2, .2);
  let need = W * Math.cos(s.gam) + m * va * 2.5 * (gd - s.gam), CL = need / Math.cos(s.bank) / q, lift = 0;
  if (vt && (va < g.vs * 1.15 || CL > CLM * .85)) { const wL = Math.min(CL, CLM * .85) * q; lift = Math.max(0, need / Math.cos(s.bank) - wL); CL = Math.min(CL, CLM * .85); }
  if (CL > CLM) { CL = CLM; if (va < g.vs * 1.03 / Math.sqrt(Math.cos(s.bank))) s.st = (s.st || 0) + dt; if (s.st > .5 && !s.stl) { s.stl = 1; say(s, 'warn', `انهيار الرفع (Stall): السرعة ${f1(va)} m/s أقل من سرعة الانهيار ${f1(g.vs / Math.sqrt(Math.cos(s.bank)))} m/s`); } if (s.stl) CL *= .55; } else { s.st = 0; if (va > g.vs * 1.15) s.stl = 0; }
  CL = Math.max(CL, -.6); const L = CL * q;
  s.gam = clamp(s.gam + ((L + lift) * Math.cos(s.bank) - W * Math.cos(s.gam)) / (m * Math.max(va, 5)) * dt, -.9, .6);
  s.yaw = wrap(s.yaw + (L + lift) * Math.sin(s.bank) / (m * Math.max(va, 5)) * dt);
  const D = q * g.cd0 + g.k * L * L / Math.max(q, .5), Tr = clamp(D + W * Math.sin(s.gam) + m * 1.2 * (vT - va), 0, cap.T), op = s.fail ? cap : Tr >= cap.T ? cap : windThrust(c.m, c.p, Tr, Vb, va);
  s.va = Math.max(1, s.va + ((s.fail ? 0 : op.T) - D - W * Math.sin(s.gam)) / m * dt);
  let Ib = op.Ib, hot = op; if (lift > 0) { const l = atThrust(c.m, c.p, lift / 4, Vb); Ib += 4 * Math.min(l.u, 1) * l.I; if (l.I > op.I) hot = l; }
  if (vt && !s.tr && lift <= 0) { s.tr = 1; say(s, 'ok', 'اكتمل الانتقال: الجناح يحمل الوزن وتوقفت محركات الرفع'); }
  s.lift = lift > 0 ? 1 : 0; if (elec(s, d, c, dt, hot, Ib, s.fail)) return;
  const cg = Math.cos(s.gam); s.vx = Math.sin(s.yaw) * va * cg + wx; s.vz = Math.cos(s.yaw) * va * cg + wz; s.vy = va * Math.sin(s.gam);
  s.x += s.vx * dt; s.z += s.vz * dt; s.y += s.vy * dt; s.maxAlt = Math.max(s.maxAlt, s.y); s.maxD = Math.max(s.maxD, dist); s.maxV = Math.max(s.maxV, Math.hypot(s.vx, s.vz));
  if (hitB(s, d)) return;
  if (s.y <= 0) { s.y = 0; if (s.vy < -2.2 || Math.abs(s.bank) > .5) return crash(s, s.stl ? 'ارتطام بالأرض بعد انهيار الرفع' : 'ارتطام قوي بالأرض'); if (s.mode !== 'land') return crash(s, 'لامست الأرض دون أمر هبوط'); say(s, 'ok', 'لامست العجلات الأرض'); }
}
function step(s, d, c, dt, inp) {
  if (s.mode !== 'crash') acquire(s, d, c, dt);
  if (s.mode === 'crash') { s.vy -= G * dt; s.y = Math.max(0, s.y + s.vy * dt); if (s.y > 0) { s.x += s.vx * dt; s.z += s.vz * dt; } return; }
  if (s.mode === 'off') { s.V = voc(d.chem, s.soc) * d.cells; s.I = 0; s.u = 0; s.rpm = 0; s.Tm += (AMB - s.Tm) * dt / 60; s.Te += (AMB - s.Te) * dt / 30; return; }
  s.t += dt;
  const nav = navOk(s, d, c), m = c.g / 1000, dist = Math.hypot(s.x, s.z);
  const [wx, wy, wz] = gustAt(s, d, dt); s.wx = wx; s.wz = wz; s.wy = wy;
  /* خطأ موقع متجول من مستقبل GPS */
  const eg = nav ? Math.min(12, c.gps.sigma * .6) : 0, px = s.x + eg * Math.sin(s.t * .31 + 1), pz = s.z + eg * Math.sin(s.t * .23 + 4), me = (d.mag || 0) * (d.aMast ? .25 : 1) * Math.PI / 180;
  if (me > .85 && nav && s.y > 2 && !s.mw) { s.mw = 1; say(s, 'warn', `خطأ البوصلة ${f0(me * 57.3)}°: الطائرة تدور حول هدفها`); }
  s.margin = s.cut ? -20 : link(d, Math.hypot(dist, s.y) || 1).margin;
  if (!nav && (s.mode === 'mission' || s.mode === 'rth') && s.gcut) { say(s, 'warn', d.type === 'wing' || s.fw ? 'توقفت الملاحة الآلية: طيران مستوٍ بالاتجاه الحالي' : 'توقفت الملاحة الآلية: تثبيت الارتفاع فقط، والطائرة تنجرف مع الريح'); s.mode = 'hover'; s.crs = s.yaw; s.hold = s.y; if (s.fw) { s.fw = 0; s.ax = s.az = 0; } }
  /* فقد الإشارة */
  if (s.margin < 0) { s.lost += dt; if (s.lost > 1 && !s.fs && s.mode !== 'armed') { s.fs = 'link'; say(s, 'warn', 'فقد الإشارة: تفعيل وضع الأمان Failsafe'); if (nav) { if (s.mode !== 'rth') command(s, d, c, 'rth'); } else if (s.mode !== 'land') command(s, d, c, 'land'); } }
  else { s.lost = 0; if (s.fs === 'link') s.fs = ''; }
  const cell = s.V / d.cells, liion = d.chem === 'liion', lowC = liion ? 3.0 : 3.45;
  if (s.t > 1 && s.y > .3) {
    if (!s.b1 && (s.soc < .22 || cell < lowC)) { s.b1 = 1; say(s, 'warn', `البطارية منخفضة (${f2(cell)} V للخلية)`); if (s.mode !== 'land') { if (nav) { if (s.mode !== 'rth') command(s, d, c, 'rth'); } else command(s, d, c, 'land'); } }
    if (!s.b2 && s.soc < .08 && s.mode !== 'land') { s.b2 = 1; say(s, 'warn', 'البطارية حرجة: هبوط فوري'); s.mode = 'land'; }
  }
  if (d.type === 'wing' || s.fw) return stepWing(s, d, c, dt, inp, nav, wx, wz);
  if (d.type === 'vtol' && s.mode === 'mission' || d.type === 'vtol' && s.mode === 'rth' && s.ph === 'back' && dist > 90 && s.y > 15) { s.fw = 1; s.tr = 0; s.va = Math.max(1, s.vx * Math.sin(s.yaw) + s.vz * Math.cos(s.yaw)); s.gam = s.bank = 0; s.crs = s.yaw; say(s, 'ok', 'بدأ الانتقال إلى الطيران بالجناح'); return; }
  const HT = d.type === 'vtol' && s.next === 'mission' ? 40 : 10;
  /* السرعة المطلوبة حسب الوضع */
  let tx = 0, tz = 0, ty = 0; const go = (x, z, v) => { const ex = x - px, ez = z - pz, e = Math.hypot(ex, ez), k = Math.min(v, e * .8) / Math.max(e, .01); tx = ex * k; tz = ez * k; if (e > 3) s.yaw += clamp(wrap(Math.atan2(ex, ez) - s.yaw), -1.8 * dt, 1.8 * dt); return e; };
  let idle = false;
  switch (s.mode) {
    case 'armed': idle = true; break;
    case 'takeoff': ty = clamp((HT - s.y) * 1.2, .3, HT > 10 ? 4 : 3); if (s.y < .1) s.stuck += dt;
      if (s.stuck > 5) { s.mode = 'off'; say(s, 'bad', `لم تقلع: الدفع الكلي ${f0(c.full.T * c.n / G * 1000)} g أقل من المطلوب لوزن ${f0(c.g)} g`); return; }
      if (s.y > HT - .4) { s.mode = s.next; say(s, 'ok', s.next === 'mission' ? 'بدأت المهمة الآلية' : 'وصلت 10 m، تحويق'); } break;
    case 'hover': { const i = s.margin < 0 ? { yaw: 0, up: 0, x: 0, y: 0 } : inp; s.yaw -= i.yaw * 1.8 * dt; const S = Math.sin(s.yaw), C = Math.cos(s.yaw); tx = (S * i.y - C * i.x) * 12; tz = (C * i.y + S * i.x) * 12; ty = i.up * 4; if (!nav || i.x || i.y) s.hp = null; else { s.hp ??= [s.x, s.z]; const hx = s.hp[0] - px, hz = s.hp[1] - pz, e = Math.hypot(hx, hz), k = Math.min(1, 8 / Math.max(e * .9, .01)) * .9; tx = hx * k; tz = hz * k; } if (s.y < .05 && i.up <= 0 && s.vy <= 0) idle = true; break; }
    case 'mission': { const Q = PLAN ? PLAN.w : WPS, w = Q[s.wp], dy = w[1] - s.y, e0 = Math.hypot(w[0] - s.x, w[2] - s.z), sp = PLAN ? Math.min(w[4], Math.max(1, e0 / Math.max(.2, Math.abs(dy) / (dy > 0 ? 2.6 : 1.8)))) : 10, e = go(w[0], w[2], sp); ty = PLAN ? clamp(dy / Math.max(.6, e0 / Math.max(1, sp)) , -2, 3) : clamp(dy, -2, 3);
      if (PLAN && (dist > PLAN.r || s.y > PLAN.top)) { say(s, 'warn', `تجاوزت الطائرة السياج الجغرافي (${dist > PLAN.r ? `${f0(PLAN.r)} m أفقيًا` : `${f0(PLAN.top)} m ارتفاعًا`})، عودة آلية`); command(s, d, c, 'rth'); break; }
      if (e < 2.5 && Math.abs(dy) < 2 && (s.wt = (s.wt || 0) + dt) >= (PLAN ? w[3] : 0)) { s.wt = 0; s.wp++; say(s, 'ok', `نقطة المسار ${s.wp} من ${Q.length}`); if (s.wp >= Q.length) command(s, d, c, 'rth'); } break; }
    case 'rth': if (s.ph === 'climb') { ty = clamp((d.rth - s.y) * 1.2 + .3, 0, 3.5); if (s.y >= d.rth - .5 || dist < 5 || s.y > d.rth) { s.ph = 'back'; s.ra = s.y; say(s, 'ok', 'بلغت ارتفاع العودة، تتجه إلى نقطة الإقلاع'); } }
      else { const e = go(s.hx || 0, s.hz || 0, 11); ty = clamp(s.ra - s.y, -2, 2); if (e < 1) { s.mode = 'land'; s.home = 1; say(s, 'ok', 'فوق نقطة الإقلاع، بدء الهبوط'); } } break;
    case 'land': if (s.home && nav) go(s.hx || 0, s.hz || 0, 3); ty = s.y > 6 ? -2.5 : s.y > 2 ? -1.2 : -.5; break;
  }
  /* خطأ البوصلة يدير أمر الحركة بزاوية الخطأ */
  if (me && nav && s.mode !== 'takeoff') { const S = Math.sin(me), C = Math.cos(me), a = tx, b = tz; tx = a * C + b * S; tz = b * C - a * S; }
  /* حساس التدفق البصري يثبّت الطائرة قرب الأرض دون GPS */
  const flow = !nav && d.aFlow && s.y < 12 && (d.vis ?? 5000) > 100 && !(root.World && root.World.water(s.x, s.z)), pos = nav || flow; s.flow = flow;
  /* القوى */
  const rx = s.vx - wx, rz = s.vz - wz, vr = Math.hypot(rx, rz), kd = dragA(d, m, vr, (s.rpm || c.hov.rpm) / 9.55 * c.p.D / 2) * m / Math.max(vr, .01), fx = -kd * rx, fz = -kd * rz;
  const n = c.n, V0 = voc(d.chem, s.soc) * d.cells;
  let T = 0, axd = 0, azd = 0, ay = 0, op;
  if (idle) op = atThrottle(c.m, c.p, .06, V0);
  else {
    const ground = s.y < .02;
    axd = 1.6 * (tx - s.vx) - (pos ? fx / m : 0); azd = 1.6 * (tz - s.vz) - (pos ? fz / m : 0);
    if (!pos && s.mode === 'land' || !pos && !inp.x && !inp.y) { axd = 0; azd = 0; }
    if (ground) { axd = 0; azd = 0; }
    const h = Math.hypot(axd, azd), lim = TILT; if (h > lim) { axd *= lim / h; azd *= lim / h; }
    if (pos && dragA(d, m, Math.hypot(wx, wz), (s.rpm || c.hov.rpm) / 9.55 * c.p.D / 2) > lim && s.y > 2) { s.blow = (s.blow || 0) + dt; if (s.blow > 1.5 && !s.bw) { s.bw = 1; say(s, 'bad', `الريح أقوى من قدرة الطائرة: الميل بلغ حده 35° وهي تنجرف`); } } else { s.blow = Math.max(0, (s.blow || 0) - dt); if (s.bw && !s.blow) { s.bw = 0; say(s, 'ok', 'هدأت الهبّة واستعادت الطائرة ثباتها'); } }
    s.ax += (axd - s.ax) * Math.min(1, dt * 7); s.az += (azd - s.az) * Math.min(1, dt * 7);
    ay = clamp(3 * (ty - s.vy), -5, 6) + G;
    const Tav = atThrottle(c.m, c.p, 1, s.V || V0).T * (s.fail ? n - 2 : n);
    if (ay * m > Tav) ay = Tav / m;
    const hm = Math.sqrt(Math.max(0, (Tav / m) ** 2 - ay * ay)), hn = Math.hypot(s.ax, s.az), k = hn > hm ? hm / hn : 1;
    s.ax *= k; s.az *= k; T = m * Math.hypot(s.ax, ay, s.az);
    op = inWind(c.m, c.p, T / (s.fail ? n - 1 : n), s.V || V0, vr); op.u = Math.min(op.u, 1); op.loss *= 1 + .15 * Math.min(4, vibe(d, op.rpm)); s.tilt = Math.atan(Math.hypot(s.ax, s.az) / ay) * 57.3; s.vibr = vibe(d, op.rpm);
    if (s.vibr > 2.2 && s.y > 1) { s.vt = (s.vt || 0) + dt; if (s.vt > 2.5) return crash(s, 'الاهتزاز من الشفرة التالفة أربك الجايروسكوب وفقد المتحكم التوازن'); }
    op.Ib = op.u * op.I;
  }
  if (elec(s, d, c, dt, op, n * op.Ib, idle)) return;
  if (idle) { s.vx = s.vz = s.vy = 0; s.ax = s.az = 0; s.y = 0; return; }
  /* الحركة */
  s.vx += (s.ax + fx / m) * dt; s.vz += (s.az + fz / m) * dt; s.vy += (ay - G + (s.y > .3 ? .35 * wy : 0)) * dt;
  if (s.y < .02 && s.vy <= 0) { s.vx = s.vz = 0; }
  s.x += s.vx * dt; s.z += s.vz * dt; s.y += s.vy * dt;
  s.maxAlt = Math.max(s.maxAlt, s.y); s.maxD = Math.max(s.maxD, dist); s.maxV = Math.max(s.maxV, Math.hypot(s.vx, s.vz));
  if (hitB(s, d)) return;
  if (dist > (d.vis ?? 5000) && !s.vw && s.y > 1) { s.vw = 1; say(s, 'warn', `الطائرة أبعد من مدى الرؤية ${f0(d.vis)} m، ولم يعد الطيار يراها`); }
  if (dist > 700) return crash(s, s.bw ? 'حملتها الريح خارج منطقة الطيران' : 'خرجت من منطقة الطيران');
  if (s.y <= 0) {
    const v = s.vy, hv = Math.hypot(s.vx, s.vz); s.y = 0; s.vy = 0;
    if (root.World && root.World.water(s.x, s.z)) return crash(s, 'سقطت في نهر دجلة');
    if (hv > 4.5) return crash(s, `انقلبت لأنها لامست الأرض وهي تنزلق مع الريح بسرعة ${f1(hv)} m/s`);
    if (v < -3) return crash(s, 'ارتطام قوي بالأرض');
    if (s.mode === 'land') { s.mode = 'off'; s.vx = s.vz = 0; s.ax = s.az = 0; s.home = 0; s.fs = ''; s.done = 1; say(s, 'ok', `هبوط سليم على بعد ${f2(Math.hypot(s.x, s.z))} m من نقطة الإقلاع، المستهلك ${f0(s.mah)} mAh`); }
  }
}
root.Engine = { WPW, GMOD, navOk, wingGeo, windThrottle, windThrust, G, TYPES, MATS, CHEM, RADIO, ENV, FC, VTX, GPSC, ESCP, AWG, CONN, WPS, setPlan, get plan() { return PLAN; }, hold, windMax, vibe, inWind, dragA, gustAt, TILT, get RHO() { return RHO; }, get AMB() { return AMB; }, clamp, parseMotor, motor, prop, battery, atThrottle, atThrust, voc, calc, wire, pid, link, gpsInfo, newFlight, command, step, f0, f1, f2 };
})(typeof window !== 'undefined' ? window : globalThis);
