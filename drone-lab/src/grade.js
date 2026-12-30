/* تقييم قيم التصميم: أي حقل سبب الخطأ، وما أقرب قيمة تصلحه، وما المدى المناسب */
(function (root) {
const E = root.Engine, RK = { ok: 0, warn: 1, bad: 2 };
/* الحقول التي تؤثر في كل فحص، والأول هو السبب المفترض عند غياب تعديل حديث */
const LINK = { stall: ['chord', 'span', 'pp', 'kv', 'pd', 'payload', 'mcode'], load: ['span', 'chord', 'payload', 'mah'], ar: ['span', 'chord'], wind: ['wind'], gale: ['wind', 'gust'], rf: ['rfi', 'aDiv', 'tx', 'rx', 'txmw', 'env'], vib: ['dmg'], mag: ['mag', 'aMast'], twr: ['pd', 'mcode', 'kv', 'cells', 'payload', 'mah', 'pp', 'wb', 'armT', 'armW'], heat: ['pd', 'mcode', 'kv', 'pp', 'cells', 'pb'], esc: ['escA', 'pd', 'kv', 'pp', 'cells', 'pb', 'mcode'], batt: ['c', 'mah', 'pd', 'kv', 'pp', 'pb', 'mcode', 'cells'], gap: ['pd', 'wb'], mach: ['kv', 'pd', 'cells'], arm: ['armT', 'armW', 'mat', 'wb', 'pd'], bind: ['rx', 'tx'], uart: ['fc', 'vtx', 'gps'], nav: ['gps', 'fc', 'gmod', 'gpsi', 'sky', 'gpsReq'], cpu: ['fc'], wire: ['awg', 'conn', 'pd', 'payload'], usb: ['usbOn'], rth: ['rth'] };
const lv = d => { const o = {}; for (const k of E.calc(d).checks) o[k.id] = Math.max(o[k.id] || 0, RK[k.lv]); return o; };
const noWorse = (a, b) => Object.keys(a).every(k => a[k] <= (b[k] || 0));
const snap = (f, v, dir) => { const n = v / f.step, r = dir < 0 ? Math.floor(n + 1e-6) : Math.ceil(n - 1e-6); return E.clamp(+(r * f.step).toFixed(2), f.min, f.max); };
/* أقرب قيمة للحقل k تحقق الشرط ok */
function nearest(W, k, f, ok) {
  const v0 = W[k], t = v => ok({ ...W, [k]: v });
  if (f.t === 's') { const o = f.o.map(x => x[0]), i = o.findIndex(x => String(x) === String(v0)); return o.map((v, j) => [v, Math.abs(j - i)]).sort((a, b) => a[1] - b[1]).slice(1).map(x => x[0]).find(t); }
  if (f.t === 'b') return t(v0 ? 0 : 1) ? (v0 ? 0 : 1) : undefined;
  if (f.t === 'c') { const vol = c => { const p = E.parseMotor(c); return p ? p.D * p.D * p.H : 1; }, a = vol(v0); return f.list.filter(x => x !== v0).sort((x, y) => Math.abs(Math.log(vol(x) / a)) - Math.abs(Math.log(vol(y) / a))).find(t); }
  const res = [];
  for (const dir of [-1, 1]) {
    const end = dir < 0 ? f.min : f.max; if (v0 === end) continue; let bad = v0, good;
    for (let i = 1; i <= 24; i++) { const v = f.min > 0 ? v0 * Math.pow(end / v0, i / 24) : v0 + (end - v0) * i / 24; if (t(v)) { good = v; break; } bad = v; }
    if (good == null) continue; for (let i = 0; i < 9; i++) { const m = (good + bad) / 2; t(m) ? good = m : bad = m; }
    const s = snap(f, good, dir); if (t(s)) res.push(s);
  }
  return res.sort((a, b) => Math.abs(Math.log((a || .1) / (v0 || .1))) - Math.abs(Math.log((b || .1) / (v0 || .1))))[0];
}
/* إصلاح متتابع: الأخطاء أولًا ثم التنبيهات. ما يُصلحه تغيير واحد لا يُنسب إلى حقل آخر */
function run(D, FL, recent = [], hid = () => false) {
  let W = { ...D }; const out = {}, skip = new Set();
  for (const L of [2, 1]) for (let n = 0; n < 10; n++) {
    const cur = lv(W), chk = E.calc(W).checks.find(k => RK[k.lv] === L && !skip.has(k.id + L)); if (!chk) break;
    const all = (LINK[chk.id] || []).filter(k => FL[k] && !hid(k)), ks = [...recent.filter(k => all.includes(k)), ...all.filter(k => !recent.includes(k))]; let hit = null;
    for (const goal of L === 2 ? [0, 1] : [0]) { for (const k of ks) { const v = nearest(W, k, FL[k], d => { const q = lv(d); return (q[chk.id] || 0) <= goal && noWorse(q, { ...cur, [chk.id]: goal }); }); if (v !== undefined) { hit = [k, v]; break; } } if (hit) break; }
    const k = hit ? hit[0] : ks[0]; if (!k) { skip.add(chk.id + L); continue; }
    const p = out[k]; out[k] = { lv: p?.lv === 'bad' || L === 2 ? 'bad' : 'warn', why: p ? p.why.includes(chk.t) ? p.why : p.why + '، ' + chk.t : chk.t, fix: hit ? hit[1] : p?.fix };
    if (hit) W = { ...W, [k]: hit[1] }; else skip.add(chk.id + L);
  }
  for (const k in out) if (out[k].fix !== undefined && String(W[k]) === String(D[k])) out[k].fix = undefined;
  return { out, W };
}
/* المدى المناسب للحقل مع بقاء بقية القيم كما هي بعد التصحيح */
function range(W, k, FL) {
  const f = FL[k], cur = lv(W), t = v => noWorse(lv({ ...W, [k]: v }), cur);
  if (f.t === 'c') return { list: f.list.filter(t) };
  const side = end => { if (t(end)) return null; let g = +W[k], b = end; for (let i = 0; i < 11; i++) { const m = (g + b) / 2; t(m) ? g = m : b = m; } return g; };
  const lo = side(f.min), hi = side(f.max); return { lo: lo == null ? null : snap(f, lo, 1), hi: hi == null ? null : snap(f, hi, -1) };
}
const linked = new Set(Object.values(LINK).flat());
root.Grade = { run, range, linked, LINK };
})(typeof window !== 'undefined' ? window : globalThis);
