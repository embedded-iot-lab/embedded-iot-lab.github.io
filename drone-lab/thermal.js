/* محاكي تشخيص أعطال الألواح الشمسية بالصور الحرارية: نموذج حراري (فايمان) ونموذج كهربائي (ثنائي واحد) لكل خلية */
window.Thermal = (() => {
const { f0, f1, f2, clamp } = Engine, $ = s => document.querySelector(s);
const ACT = { none: 'لا إجراء', clean: 'تنظيف أو إزالة مصدر الظل', test: 'قياس كهربائي ثم إصلاح أو استبدال', stop: 'عزل السلسلة فورًا ثم الإصلاح', redo: 'إعادة الفحص في ظروف صالحة' };
/* النوع: الاسم، المجموعة، النمط، السبب، الإجراء، كيف تميّزه */
const T = {
  ok: ['لوح سليم', 'لا عطل', 'حرارة متجانسة، والحواف أبرد قليلًا من الوسط', 'تشغيل طبيعي', 'none', 'لا فرق يُذكر عن الألواح المجاورة، ومنحنى I-V مطابق للمتوقع.'],
  cell: ['خلية ساخنة مفردة', 'خلية', 'مربع واحد ساخن بحدود الخلية', 'تشقق أو لحام ضعيف أو خلية غير متوافقة', 'test', 'الشكل مربع ومحصور داخل خلية واحدة، والصورة المرئية لا تُظهر أوساخًا.'],
  soil: ['اتساخ موضعي أو فضلات طيور', 'خارجي', 'بقعة ساخنة فوق خلية أو خليتين', 'مادة تحجب الضوء فتعمل الخلية حملًا', 'clean', 'البقعة نفسها ظاهرة في الصورة المرئية، لذلك تُنظَّف قبل الحكم على اللوح.'],
  shade: ['تظليل جزئي', 'خارجي', 'منطقة أبرد بحد مائل يقطع الخلايا', 'شجرة أو عمود أو صف ألواح مجاور', 'clean', 'المنطقة أبرد لا أسخن، والظل واضح في الصورة المرئية.'],
  sub: ['مجموعة خلايا معزولة بصمام التجاوز', 'مجموعة خلايا', 'ثلث اللوح أدفأ بانتظام بضع درجات', 'انقطاع داخلي في المجموعة، أو صمام عامل بصورة دائمة', 'test', 'الثلث كله متجانس. يفقد اللوح ثلث جهده، فينزاح منحنى I-V إلى اليسار.'],
  diode: ['صمام تجاوز مقصور', 'مجموعة خلايا', 'خلايا متفرقة ساخنة داخل ثلث واحد', 'تلف الصمام بقي موصلًا، وكثيرًا ما يسببه البرق', 'test', 'الثلث نفسه، لكن حرارته مرقّعة وغير متجانسة بخلاف المجموعة المعزولة.'],
  pid: ['التدهور بفعل الجهد PID', 'خلية', 'خلايا دافئة عند الحواف السفلية، في ألواح متتابعة تخفّ بالتدريج', 'فرق جهد بين الخلايا والإطار المؤرض', 'test', 'يتكرر في أكثر من لوح بدءًا من طرف السلسلة. منحنى I-V يفقد استدارته ويهبط عامل الملء.'],
  open: ['لوح مفصول كهربائيًا', 'لوح', 'اللوح كله أدفأ من جيرانه بضع درجات', 'موصل مفصول أو لحام مقطوع', 'test', 'لوح واحد فقط، والسلسلة ما زالت تمرر تيارًا.'],
  string: ['سلسلة مفصولة', 'سلسلة', 'صف كامل من الألواح أدفأ بانتظام', 'فاصل محترق أو كابل مقطوع أو عطل في صندوق التجميع', 'test', 'الصف كله بالدرجة نفسها، وتيار السلسلة صفر، مع أن كل لوح سليم وحده.'],
  patch: ['لوح مقصور أو معكوس التوصيل', 'لوح', 'خلايا ساخنة متفرقة على اللوح كله', 'توصيل خاطئ أو تلف كل صمامات التجاوز', 'test', 'الترقيع يشمل الأثلاث الثلاثة، لا ثلثًا واحدًا.'],
  jbox: ['سخونة صندوق التوصيل', 'توصيل', 'بقعة دافئة عند منتصف الحافة العليا', 'وصلة ضعيفة ترفع المقاومة وقد تسبب حريقًا', 'stop', 'موضعها ثابت خلف صندوق التوصيل، ولا تتبع حدود الخلايا.'],
  glint: ['انعكاس الشمس', 'لا عطل', 'بقعة ساخنة بيضوية لا تتبع حدود الخلايا', 'زاوية التصوير، وليست حرارة حقيقية', 'none', 'تتحرك البقعة عند تغيير زاوية التصوير، أما العطل الحقيقي فيبقى في مكانه.'],
  bad: ['ظروف القياس غير صالحة', 'لا حكم', 'فروق حرارية ضعيفة أو مشوشة', 'إشعاع دون 600 W/m² أو ريح فوق 28 km/h', 'redo', 'راجع شروط القياس قبل النظر إلى الصورة. الصورة النظيفة هنا لا تعني سلامة اللوح.'] };
const FK = Object.keys(T).filter(k => k !== 'bad'), Q = 8, MW = 6 * Q, MH = 10 * Q, GAP = 4, NX = 4, NY = 2, W = NX * MW + (NX + 1) * GAP, H = NY * MH + (NY + 1) * GAP;
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const gsd = alt => 7.68 * alt * 100 / (19 * 640), U = wk => 25 + 6.84 * wk / 3.6;
const orig = m => [GAP + (m % NX) * (MW + GAP), GAP + (m / NX | 0) * (MH + GAP)];

/* بناء الحالة: حرارة إضافية لكل خلية، وأشكال مرئية، وحالة كهربائية لكل لوح */
function make(c) {
  const r = rng(c.seed), n = NX * NY, m = Math.floor(r() * n), mod = Array.from({ length: n }, () => ({ q: new Float32Array(60), sub: ['on', 'on', 'on'], il: [1, 1, 1], sh: 50 })), o = { m, mod, vis: [], cut: null }, M = mod[m];
  const rc = () => 6 * (1 + Math.floor(r() * 8)) + Math.floor(r() * 6), thirds = (x, fn) => { for (let i = 0; i < 60; i++) if ((i % 6 >> 1) === x) M.q[i] = fn(); }, pat = () => r() < .4 ? .8 + r() * 1.5 : .1 + r() * .35, s = Math.floor(r() * 3);
  if (c.f === 'cell') { const i = rc(); M.q[i] = .8 + r() * 1.2; M.il[i % 6 >> 1] = .78 + r() * .12; o.crack = r() < .5 ? i : -1; }
  if (c.f === 'soil') { const i = rc(); o.blob = { x: (i % 6 + .3 + r() * .4) * Q, y: ((i / 6 | 0) + .3 + r() * .4) * Q, r: 3 + r() * 2.2, k: Array.from({ length: 9 }, () => .7 + r() * .6) }; o.blobQ = 1 + r(); M.il[i % 6 >> 1] = .55 + r() * .2; }
  if (c.f === 'shade') { o.cut = { a: .5 + r() * .5, b: MH * (.5 + r() * .2) }; M.il = [.25, .25, .25 + r() * .1]; }
  if (c.f === 'sub') { thirds(s, () => .2); M.sub[s] = 'open'; }
  if (c.f === 'diode') { thirds(s, pat); M.sub[s] = 'short'; }
  if (c.f === 'patch') { for (let i = 0; i < 60; i++) M.q[i] = pat(); M.sub = ['short', 'short', 'short']; }
  if (c.f === 'open') { M.q.fill(.2); M.sub = ['open', 'open', 'open']; }
  if (c.f === 'string') { o.row = m / NX | 0; for (let i = 0; i < NX; i++) mod[o.row * NX + i].q.fill(.2); }
  if (c.f === 'pid') { const row = m / NX | 0; o.m = row * NX; for (let k = 0; k < 3; k++) { const z = mod[row * NX + k], g = 1 - k * .3; for (let i = 0; i < 60; i++) { const x = i % 6, y = i / 6 | 0; if (y === 9 || (y > 6 && (x === 0 || x === 5)) || (y === 8 && r() < .5)) z.q[i] = g * (.09 + r() * .14); } z.sh = [.45, .8, 1.6][k]; } }
  if (c.f === 'jbox') o.jq = .7 + r() * .6;
  if (c.f === 'glint') o.gl = { x: MW * (.3 + r() * .3), y: MH * (.35 + r() * .25) };
  o.temp = field(c, o, r); return o;
}
const gpos = (c, o) => { const [x, y] = orig(o.m); return [x + o.gl.x + c.ang * 1.6, y + o.gl.y - c.ang * .7]; };
/* مجال الحرارة بالدرجة المئوية */
function field(c, o, r) {
  const u = U(c.wk), t = new Float32Array(W * H).fill(c.Ta + 3 + c.G * .012);
  for (let m = 0; m < NX * NY; m++) {
    const [ox, oy] = orig(m), z = o.mod[m], off = (r() - .5) * .8;
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      const e = Math.min(x, y, MW - 1 - x, MH - 1 - y), sh = o.cut && m === o.m && y > o.cut.b - x * o.cut.a; let q = .7 + z.q[(y / Q | 0) * 6 + (x / Q | 0)];
      if (sh) q = .22; if (o.blob && m === o.m) { const d = Math.hypot(x - o.blob.x, y - o.blob.y) / o.blob.r; if (d < 1.6) q += o.blobQ * clamp(1.6 - d, 0, 1); }
      let dt = q * c.G / u; if (o.jq && m === o.m) dt += o.jq * c.G / u * Math.exp(-(((x - MW / 2) / 5.5) ** 2 + ((y - 6) / 4) ** 2));
      t[(oy + y) * W + ox + x] = c.Ta + dt + off - (e < 3 ? (3 - e) * .5 : 0) - (y / MH - .5) * -.8;
    }
  }
  for (let p = 0; p < 2; p++) { const s = t.slice(); for (let m = 0; m < NX * NY; m++) { const [ox, oy] = orig(m); for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const i = (oy + y) * W + ox + x, a = x ? s[i - 1] : s[i], b = x < MW - 1 ? s[i + 1] : s[i], d = y ? s[i - W] : s[i], e = y < MH - 1 ? s[i + W] : s[i]; t[i] = s[i] * .4 + (a + b + d + e) * .15; } } }
  return t;
}
/* ما تراه الكاميرا: متوسط المساحة داخل كل بكسل مع ضجيج الحساس */
function shoot(c, o) {
  const k = Math.min(Q, 15.6 / gsd(c.alt)), w = Math.max(8, Math.round(W * k / Q)), h = Math.max(8, Math.round(H * k / Q)), s = new Float32Array(w * h), n = new Uint16Array(w * h), r = rng(c.seed + 99), g = o.gl && gpos(c, o);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = Math.min(h - 1, y * h / H | 0) * w + Math.min(w - 1, x * w / W | 0); let v = o.temp[y * W + x]; if (g) v += 24 * c.G / 900 * Math.exp(-(((x - g[0]) / 9) ** 2 + ((y - g[1]) / 5.5) ** 2)); s[i] += v; n[i]++; }
  for (let i = 0; i < s.length; i++) s[i] /= Math.max(1, n[i]);
  /* تشتت العدسة: يصل إلى كل بكسل جزء من حرارة جيرانه، فتُقرأ البقعة الصغيرة البعيدة أبرد من حقيقتها */
  const o2 = new Float32Array(w * h), K = [.25, .5, .25]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) v += K[a + 1] * K[b + 1] * s[clamp(y + a, 0, h - 1) * w + clamp(x + b, 0, w - 1)]; o2[y * w + x] = v + (r() + r() + r() - 1.5) * .22 * (c.wk > 28 ? 5 : 1); }
  return { w, h, d: o2 };
}
const med = a => { const s = Float32Array.from(a).sort(); return s[s.length >> 1]; };
function read(im, m) { const [ox, oy] = orig(m), a = []; let mx = -99, at = 0; for (let y = 0; y < im.h; y++) for (let x = 0; x < im.w; x++) { const X = (x + .5) * W / im.w, Y = (y + .5) * H / im.h; if (X < ox + 1 || X > ox + MW - 1 || Y < oy + 1 || Y > oy + MH - 1) continue; const v = im.d[y * im.w + x]; a.push(v); if (v > mx) { mx = v; at = [X, Y]; } } return { med: med(a), max: mx, at }; }
const refT = im => Array.from({ length: NX * NY }, (_, m) => read(im, m).med).sort((a, b) => a - b)[2];

/* المنحنى الكهربائي: ثنائي واحد لكل خلية، وصمام تجاوز لكل 20 خلية */
const A = .0283, I0 = 1.8e-9, RS = .005;
function vcell(I, IL, Rsh) { let a = -14, b = .8; for (let i = 0; i < 34; i++) { const v = (a + b) / 2, d = v + I * RS; IL - I0 * (Math.exp(Math.min(40, d / A)) - 1) - d / Rsh > I ? a = v : b = v; } return (a + b) / 2; }
function iv(z, G) {
  const IL = 9.5 * G / 1000, pts = []; let pm = 0;
  for (let i = 0; i <= 90; i++) { const I = IL * i / 90, g = vcell(I, IL, z.sh); let V = 0; for (let s = 0; s < 3; s++) V += z.sub[s] === 'open' ? -.5 : z.sub[s] === 'short' ? 0 : Math.max(-.5, g * (z.il[s] < 1 ? 19 : 20) + (z.il[s] < 1 ? vcell(I, IL * z.il[s], z.sh) : 0)); if (V < 0) V = 0; pts.push([V, I]); pm = Math.max(pm, V * I); }
  return { pts, pm, voc: pts[0][0], isc: IL };
}
const HL = { sub: ['on', 'on', 'on'], il: [1, 1, 1], sh: 50 };

/* الحالة والواجهة */
const base = { f: 'cell', seed: 7, G: 850, wk: 10, Ta: 34, alt: 25, ang: 0 }, R = { G: ['الإشعاع الشمسي على سطح اللوح', 'W/m²', 200, 1100, 10], wk: ['سرعة الريح', 'km/h', 0, 50, 1], Ta: ['حرارة الجو', '°C', 0, 50, 1], alt: ['بعد الكاميرا عن اللوح', 'm', 10, 120, 1], ang: ['زاوية التصوير', '°', -15, 15, 1] };
let mode = 'learn', view = 'ir', C = base, O, IM, sel = 0, tap = null, ex = null;
const IRON = [[0, 0, 0], [40, 0, 110], [130, 0, 150], [205, 40, 95], [240, 110, 20], [255, 185, 20], [255, 245, 180], [255, 255, 255]], LUT = Array.from({ length: 256 }, (_, i) => { const p = i / 255 * 7, a = Math.min(6, p | 0), k = p - a; return IRON[a].map((v, j) => v + (IRON[a + 1][j] - v) * k); });
let span = [0, 1];
function build() { O = make(C); aim(); }
function aim() { IM = shoot(C, O); }
function drawIR(x, cw, ch) {
  const s = Float32Array.from(IM.d).sort(); let lo = s[s.length * .12 | 0], hi = s[s.length - 1]; if (hi - lo < 7) hi = lo + 7; lo -= (hi - lo) * .35; span = [lo, hi];
  const t = document.createElement('canvas'); t.width = IM.w; t.height = IM.h; const q = t.getContext('2d'), im = q.createImageData(IM.w, IM.h); for (let i = 0; i < IM.d.length; i++) { const v = LUT[clamp((IM.d[i] - lo) / (hi - lo) * 255 | 0, 0, 255)]; im.data[i * 4] = v[0]; im.data[i * 4 + 1] = v[1]; im.data[i * 4 + 2] = v[2]; im.data[i * 4 + 3] = 255; } q.putImageData(im, 0, 0);
  x.imageSmoothingEnabled = false; x.drawImage(t, 0, 0, cw, ch);
}
function drawVis(x, cw, ch) {
  const k = cw / W; x.fillStyle = '#a58c63'; x.fillRect(0, 0, cw, ch); x.save(); x.scale(k, k);
  for (let m = 0; m < NX * NY; m++) { const [ox, oy] = orig(m); x.save(); x.translate(ox, oy); x.beginPath(); x.rect(0, 0, MW, MH); x.clip(); x.fillStyle = '#c8d2da'; x.fillRect(0, 0, MW, MH); for (let i = 0; i < 60; i++) { x.fillStyle = '#17325c'; x.fillRect((i % 6) * Q + .4, (i / 6 | 0) * Q + .4, Q - .8, Q - .8); } x.strokeStyle = '#6d86a8'; x.lineWidth = .2; for (let i = 0; i < 6; i++) for (const d of [2.6, 5.4]) { x.beginPath(); x.moveTo(i * Q + d, 0); x.lineTo(i * Q + d, MH); x.stroke(); }
    if (m === O.m) {
      if (O.crack >= 0) { const a = (O.crack % 6) * Q, b = (O.crack / 6 | 0) * Q; x.strokeStyle = '#dfe7ee'; x.lineWidth = .35; x.beginPath(); x.moveTo(a + 1, b + 1); x.lineTo(a + 3.5, b + 3.8); x.lineTo(a + 3, b + 5.2); x.lineTo(a + 7, b + 7.2); x.moveTo(a + 3.5, b + 3.8); x.lineTo(a + 6.6, b + 2); x.stroke(); }
      if (O.blob) { const B = O.blob; x.fillStyle = '#efeadb'; x.beginPath(); B.k.forEach((g, i) => { const a = i / 9 * 6.283; x[i ? 'lineTo' : 'moveTo'](B.x + Math.cos(a) * B.r * g, B.y + Math.sin(a) * B.r * g); }); x.closePath(); x.fill(); x.fillStyle = '#7d7358'; x.beginPath(); x.arc(B.x, B.y, B.r * .35, 0, 7); x.fill(); }
      if (O.cut) { x.fillStyle = '#05080dc0'; x.beginPath(); x.moveTo(0, O.cut.b); x.lineTo(MW, O.cut.b - MW * O.cut.a); x.lineTo(MW, MH); x.lineTo(0, MH); x.fill(); }
    } x.restore(); }
  if (O.gl) { const [a, b] = gpos(C, O), g = x.createRadialGradient(a, b, 0, a, b, 12); g.addColorStop(0, '#ffffffee'); g.addColorStop(.35, '#ffffff80'); g.addColorStop(1, '#ffffff00'); x.fillStyle = g; x.fillRect(a - 12, b - 12, 24, 24); }
  x.restore();
}
function ivSvg() {
  const z = O.mod[sel], a = iv(z, C.G), h = iv(HL, C.G), X = v => 46 + v / 42 * 420, Y = i => 250 - i / (h.isc * 1.15) * 215, P = q => q.pts.map(p => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join(' ');
  return `<svg viewBox="0 0 490 300" direction="ltr" role="img" aria-label="منحنى التيار والجهد للوح ${sel + 1}"><path d="M46 30V250H470" stroke="#8b979b" fill="none"/>${[0, 10, 20, 30, 40].map(v => `<text x="${X(v)}" y="268" fill="#cfd8da" font-size="13" text-anchor="middle">${v}</text><path d="M${X(v)} 30V250" stroke="#ffffff18"/>`).join('')}${[2, 4, 6, 8, 10].filter(i => i < h.isc * 1.12).map(i => `<text x="38" y="${Y(i) + 4}" fill="#cfd8da" font-size="13" text-anchor="end">${i}</text><path d="M46 ${Y(i)}H470" stroke="#ffffff18"/>`).join('')}<text x="470" y="290" fill="#cfd8da" font-size="13" text-anchor="end">V</text><text x="46" y="20" fill="#cfd8da" font-size="13" text-anchor="middle">A</text><polyline points="${P(h)}" fill="none" stroke="#7fcdf0" stroke-width="2" stroke-dasharray="6 5"/><polyline points="${P(a)}" fill="none" stroke="#ff7a45" stroke-width="3.5"/></svg><div class="row" style="font-size:14px;gap:20px"><span><b style="color:#ff7a45">━</b> اللوح ${sel + 1}</span><span><b style="color:#7fcdf0">╌</b> المتوقع من لوح سليم</span></div>`;
}
function draw() {
  const cv = $('#tCv'), isIV = view === 'iv'; if (!cv) return; $('#tCvBox').hidden = isIV; $('#tIV').hidden = !isIV; document.querySelectorAll('[data-tv]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tv === view));
  const [ox, oy] = orig(sel), k = cv.width / W;
  if (isIV) $('#tIV').innerHTML = ivSvg(); else { const x = cv.getContext('2d'); view === 'ir' ? drawIR(x, cv.width, cv.height) : drawVis(x, cv.width, cv.height); x.strokeStyle = '#5ce1ff'; x.lineWidth = 3; x.strokeRect(ox * k - 2, oy * k - 2, MW * k + 4, MH * k + 4); x.font = '600 22px "IBM Plex Sans Arabic",sans-serif'; x.textAlign = 'left'; for (let m = 0; m < NX * NY; m++) { const [a, b] = orig(m); x.fillStyle = '#000a'; x.fillRect(a * k, b * k, 26, 28); x.fillStyle = '#fff'; x.fillText(m + 1, a * k + 6, b * k + 22); }
    if (tap) { x.strokeStyle = '#fff'; x.lineWidth = 2.5; x.beginPath(); x.arc(tap[0] * k, tap[1] * k, 11, 0, 7); x.moveTo(tap[0] * k - 18, tap[1] * k); x.lineTo(tap[0] * k + 18, tap[1] * k); x.moveTo(tap[0] * k, tap[1] * k - 18); x.lineTo(tap[0] * k, tap[1] * k + 18); x.stroke(); } }
  $('#tBar').hidden = view !== 'ir'; $('#tLo').textContent = f0(span[0]) + ' °C'; $('#tHi').textContent = f0(span[1]) + ' °C';
  const q = read(IM, sel), rf = refT(IM), z = O.mod[sel], a = iv(z, C.G), h = iv(HL, C.G), pt = tap ? IM.d[clamp(tap[1] * IM.h / H | 0, 0, IM.h - 1) * IM.w + clamp(tap[0] * IM.w / W | 0, 0, IM.w - 1)] : null, dead = O.row === (sel / NX | 0), dT = q.max - rf, g = gsd(C.alt);
  $('#tKp').innerHTML = Sims.kp([[f1(q.max), '°C', `أعلى حرارة في اللوح ${sel + 1}`], [f1(q.med), '°C', 'الحرارة الوسيطة لهذا اللوح'], [f1(rf), '°C', 'مرجع الألواح السليمة'], [f1(dT), 'K', 'الفرق عن المرجع ΔT'], [f1(dT * 1000 / C.G), 'K', 'ΔT محوّل إلى 1000 W/m²'], [pt == null ? '—' : f1(pt), pt == null ? '' : '°C', 'حرارة النقطة الملموسة'], [dead ? 0 : f1(h.pts.reduce((m, p) => p[0] * p[1] > m[0] * m[1] ? p : m)[1]), 'A', 'تيار السلسلة'], [f0(Math.max(0, 1 - a.pm / h.pm) * 100), '%', 'فقد قدرة اللوح منفردًا']]).replace(/^<div class="kp">|<\/div>$/g, '');
  const w = []; if (C.G < 600) w.push('الإشعاع دون الحد الأدنى 600 W/m²'); if (C.wk > 28) w.push('الريح فوق الحد 28 km/h'); if (g > 3) w.push(`الدقة ${f1(g)} cm/px أسوأ من الحد 3 cm/px`);
  $('#tCond').innerHTML = mode === 'learn' && w.length ? `<div class="big warn" style="margin-top:12px">${w.join('، ')}.</div>` : ''; $('#tGsd').textContent = `الدقة ${f2(g)} cm/px، أي ${f1(15.6 / g)} بكسل على ضلع الخلية. مدى الألوان يتكيف مع كل صورة.`;
}
const rngFld = k => { const f = R[k]; return `<div class="fld"><span><label for="t-${k}">${f[0]}</label><small><bdi><span id="t-${k}-o">${C[k]}</span> ${f[1]}</bdi></small></span><input type="range" id="t-${k}" data-t="${k}" min="${f[2]}" max="${f[3]}" step="${f[4]}" value="${C[k]}"></div>`; };
const modSel = () => `<div class="fld"><span><label for="t-mod">اللوح المفحوص</label></span><select id="t-mod">${Array.from({ length: NX * NY }, (_, i) => `<option value="${i}" ${i === sel ? 'selected' : ''}>اللوح ${i + 1}</option>`).join('')}</select></div>`;
function info(k) { const t = T[k]; return `<h3>${t[0]}</h3><p style="margin-top:6px"><b>النمط:</b> ${t[2]}.</p><p><b>السبب:</b> ${t[3]}.</p><p><b>الإجراء:</b> ${ACT[t[4]]}.</p><p><b>كيف تميّزه:</b> ${t[5]}</p>`; }
function side() {
  if (mode === 'learn') { $('#tSide').innerHTML = `<div class="fld"><span><label for="t-f">نوع العطل</label></span><select id="t-f">${FK.map(k => `<option value="${k}" ${k === C.f ? 'selected' : ''}>${T[k][0]}</option>`).join('')}</select></div><button class="btn" id="tNew" style="width:100%;margin-bottom:14px">توليد مثال آخر</button>${modSel()}${Object.keys(R).map(rngFld).join('')}`; $('#tInfo').innerHTML = `<div style="border-top:3px solid var(--ink);padding-top:12px;margin-top:18px">${info(C.f)}</div>`; return; }
  if (!ex) { const b = App.store.get('thermalBest', null); $('#tSide').innerHTML = `<p>عشر حالات عشوائية. افحص الصورة الحرارية والمرئية ومنحنى I-V، ثم حدد العطل والإجراء. لكل حالة 10 درجات: 7 للتشخيص و3 للإجراء.</p>${b != null ? `<p style="margin-top:8px">أفضل نتيجة على هذا الجهاز: <b>${b} من 100</b></p>` : ''}<button class="btn go" id="tGo" style="width:100%;margin-top:14px">بدء الاختبار</button>`; $('#tInfo').innerHTML = ''; return; }
  if (ex.i >= 10) { const s = ex.rows.reduce((a, r) => a + r[5], 0); $('#tSide').innerHTML = `<div class="big ${s >= 80 ? 'ok' : s >= 50 ? 'warn' : 'bad'}" role="status">النتيجة ${s} من 100</div><p style="margin-top:12px">${s >= 80 ? 'تشخيص جيد. ارفع بعد الكاميرا في وضع التدريب لترى كيف تُقرأ الخلية الساخنة أبرد من حقيقتها.' : 'راجع الحالات الخاطئة في الجدول، ثم جرّب نوعها في وضع التدريب.'}</p><button class="btn go" id="tGo" style="width:100%;margin-top:14px">اختبار جديد</button>`; $('#tInfo').innerHTML = `<h3 style="margin-top:24px">تفصيل الحالات</h3>` + App.table([{ l: 'العطل الصحيح' }, { l: 'تشخيصك' }, { l: 'الإجراء الصحيح' }, { l: 'إجراؤك' }, { l: 'التشخيص' }, { l: 'الدرجة', r: [['كاملة 10', v => v === 10], ['جزئية', v => v > 0 && v < 10], ['صفر', v => v === 0]] }], ex.rows); return; }
  const d = ex.done; $('#tSide').innerHTML = `<p><b>الحالة ${ex.i + 1} من 10</b></p><div class="bar" style="margin-block:6px 14px"><i style="width:${ex.i * 10}%"></i></div><ul class="ver" style="margin-bottom:14px"><li><em>الإشعاع</em><span>${C.G} W/m²</span></li><li><em>الريح</em><span>${C.wk} km/h</span></li><li><em>الجو</em><span>${C.Ta} °C</span></li></ul>${modSel()}${rngFld('alt')}${rngFld('ang')}`;
  $('#tInfo').innerHTML = d ? `<div style="border-top:3px solid var(--ink);padding-top:12px;margin-top:18px"><div class="big ${d.t ? 'ok' : 'bad'}" role="status">${d.t ? 'التشخيص صحيح' : 'التشخيص غير صحيح'}، و${d.a ? 'الإجراء صحيح' : 'الإجراء غير صحيح'}. الدرجة ${d.s} من 10</div><p class="cap" style="margin-bottom:12px">${C.f === 'ok' ? 'كل الألواح سليمة.' : C.real ? '' : O.row != null ? `العطل في الصف ${O.row ? 'السفلي' : 'العلوي'} كله.` : `العطل في اللوح ${O.m + 1}.`}</p>${info(C.real ? 'bad' : C.f)}<button class="btn go" id="tNext" style="margin-top:14px">${ex.i === 9 ? 'عرض النتيجة' : 'الحالة التالية'}</button></div>`
    : `<fieldset class="ans"><legend>ما العطل في هذه المنظومة؟</legend>${Object.keys(T).map((k, i) => `<label><input type="radio" name="tA" value="${k}"><i>${i + 1}</i><span>${T[k][0]}</span></label>`).join('')}</fieldset><div class="fld" style="margin-top:14px;max-width:460px"><span><label for="t-act">الإجراء المناسب</label></span><select id="t-act"><option value="">اختر الإجراء</option>${Object.entries(ACT).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></div><button class="btn go" id="tOk">تأكيد التشخيص</button><p class="cap bad" id="tErr" role="alert"></p>`;
}
function exam(seed = Math.random() * 1e9 | 0) {
  const r = rng(seed), mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }, pick = mix(FK.filter(k => k !== 'ok' && k !== 'glint')).slice(0, 7), I = (a, b) => Math.round(a + r() * (b - a));
  const cs = [...pick, 'ok', 'glint'].map(f => ({ f, seed: I(1, 1e9), G: I(70, 100) * 10, wk: I(3, 18), Ta: I(20, 42), alt: 25, ang: 0 })), low = r() < .5;
  cs.push({ f: ['cell', 'sub', 'ok'][I(0, 2)], real: 1, seed: I(1, 1e9), G: low ? I(25, 45) * 10 : I(70, 95) * 10, wk: low ? I(5, 18) : I(33, 46), Ta: I(15, 35), alt: 25, ang: 0 }); return mix(cs);
}
function next(i) { ex.i = i; ex.done = null; tap = null; sel = 0; view = 'ir'; if (i < 10) { C = { ...ex.cs[i] }; build(); } else App.store.set('thermalBest', Math.max(App.store.get('thermalBest', 0), ex.rows.reduce((a, r) => a + r[5], 0))); $('#tStage').hidden = i >= 10; side(); if (i < 10) draw(); }
function setMode(m) { mode = m; ex = null; tap = null; document.querySelectorAll('[data-tm]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tm === m)); if (m === 'learn') { C = { ...base, f: C.f || 'cell' }; delete C.real; build(); sel = O.m; } $('#tStage').hidden = m !== 'learn'; side(); if (m === 'learn') draw(); }

const DS = [['No-Anomaly', 'لوح سليم', 10000, 'لا عطل'], ['Cell', 'خلية ساخنة مفردة', 1877, 'خلية'], ['Vegetation', 'نباتات تحجب اللوح', 1639, 'خارجي'], ['Diode', 'صمام تجاوز عامل، ثلث اللوح', 1499, 'مجموعة خلايا'], ['Cell-Multi', 'خلايا ساخنة متعددة', 1288, 'خلية'], ['Shadowing', 'تظليل', 1056, 'خارجي'], ['Cracking', 'تشقق السطح', 941, 'خلية'], ['Offline-Module', 'لوح مفصول', 828, 'لوح'], ['Hot-Spot', 'بقعة ساخنة في لوح رقيق', 251, 'خلية'], ['Hot-Spot-Multi', 'بقع ساخنة في لوح رقيق', 247, 'خلية'], ['Soiling', 'اتساخ', 205, 'خارجي'], ['Diode-Multi', 'صمامات متعددة، ثلثا اللوح', 175, 'مجموعة خلايا']];
const TH = [['لماذا تسخن الخلية المعيبة؟', 'خلايا المجموعة موصولة على التوالي ويمر فيها التيار نفسه. إذا عجزت خلية عن إنتاج هذا التيار انعكس جهدها، فتبدد قدرة الخلايا الأخرى حرارةً بدل أن تنتج.'], ['دور صمام التجاوز', 'لكل 20 خلية تقريبًا صمام يمرر التيار حولها عند انعكاس جهدها. يحدّ من السخونة، لكن اللوح يفقد ثلث جهده ما دام الصمام عاملًا.'], ['لماذا يسخن اللوح المفصول؟', 'اللوح العامل يحوّل نحو 20% من الإشعاع إلى كهرباء تخرج منه. عند الفصل يبقى هذا الجزء داخله حرارةً، فترتفع حرارته بضع درجات بانتظام.'], ['المسافة تخفي العطل', 'كل بكسل يخلط حرارة ما يقع داخله وجزءًا من جيرانه. حين تغطي الخلية بكسلين أو ثلاثة تُقرأ أبرد من حقيقتها، ولهذا تطلب المواصفة 5×5 بكسلات على الخلية. جرّب رفع بعد الكاميرا في وضع التدريب.'], ['التحقق قبل الحكم', 'قارن الصورة الحرارية بالمرئية أولًا لاستبعاد الاتساخ والظل، ثم غيّر الزاوية لاستبعاد الانعكاس، ثم قِس منحنى I-V. الصورة الحرارية وحدها قرينة وليست حكمًا.']];
const EQ = [['T = Ta + G · (α − η) / (U0 + U1 · v)', 'حرارة الخلية بنموذج فايمان: α الامتصاص 0.9، وη الكفاءة 0.2، وU0 = 25 وU1 = 6.84. عند الفصل تصبح η صفرًا.'], ['ΔT(1000) = ΔT · 1000 / G', 'تحويل خطي مبسط لمقارنة صور أُخذت بإشعاع مختلف.'], ['I = IL − I0 · (e^((V + I·Rs)/a) − 1) − (V + I·Rs) / Rsh', 'معادلة الثنائي الواحد لكل خلية. يخفض PID المقاومة المتوازية Rsh، ويخفض الظل التيار IL.']];
const lnk = (u, l) => `<a href="${u}" target="_blank" rel="noopener">${l}</a>`;
const html = () => App.band('<h1>محاكي تشخيص أعطال الألواح الشمسية بالصور الحرارية</h1><p style="margin-top:12px">افحص منظومة من ثمانية ألواح كما تراها كاميرا الطائرة، وحدد نوع العطل والإجراء، ثم راجع التصحيح.</p>', 'sky')
  + `<section class="band soft" id="simbox">${App.X}<div class="row" style="justify-content:space-between"><h2>الجزء العملي: الفحص</h2>${App.FSB}</div><div class="row" style="margin-top:14px"><button class="btn" data-tm="learn">وضع التدريب</button><button class="btn" data-tm="exam">وضع الاختبار</button></div><div class="sim"><div id="tSide"></div><div><div id="tStage"><div class="row"><button class="btn" data-tv="ir">الصورة الحرارية</button><button class="btn" data-tv="vis">الصورة المرئية</button><button class="btn" data-tv="iv">منحنى I-V</button></div><div class="viz" style="margin-top:12px"><div id="tCvBox"><canvas id="tCv" width="${W * 5}" height="${H * 5}" style="display:block;width:100%;height:auto;border-radius:6px;cursor:crosshair" role="img" aria-label="صورة منظومة الألواح. المس أي نقطة لقياس حرارتها."></canvas><div id="tBar" class="row" style="direction:ltr;margin-top:10px;flex-wrap:nowrap;font-size:14px"><bdi id="tLo" style="white-space:nowrap"></bdi><i style="flex:1;height:12px;border-radius:6px;background:linear-gradient(90deg,${IRON.map(c => `rgb(${c})`).join()})"></i><bdi id="tHi" style="white-space:nowrap"></bdi></div></div><div id="tIV" hidden></div></div><p class="cap" id="tGsd"></p><div id="tCond"></div><div class="kp" id="tKp"></div></div><div id="tInfo"></div></div></div></section>`
  + App.band(`<h2>الشرح النظري</h2><div class="theory">${TH.map(t => `<div><h3>${t[0]}</h3><p>${t[1]}</p></div>`).join('')}</div>${EQ.map(e => `<div class="eq"><bdi>${e[0]}</bdi><p>${e[1]}</p></div>`).join('')}`)
  + App.band(`<h2>دليل الأنماط الحرارية</h2>${App.table([{ l: 'العطل', nf: 1 }, { l: 'المستوى' }, { l: 'النمط الحراري', nf: 1 }, { l: 'السبب المرجح', nf: 1 }, { l: 'الإجراء' }], Object.values(T).map(t => [t[0], t[1], t[2], t[3], ACT[t[4]]]))}<p class="cap">الأنماط والأسباب مبنية على ${lnk('https://support.sitemark.com/en/articles/4643878-thermal-anomaly-types', 'دليل Sitemark')}، وربطها بالإجراء اختيار تعليمي. شروط القياس من ${lnk('https://mapperx.com/en/iec-62446-3/', 'شرح IEC TS 62446-3')}، ولا تفرض المواصفة حد حرارة واحدًا لكل المحطات.</p>`, 'soft')
  + App.band(`<h2>مجموعة بيانات للتعلم العميق</h2><p style="margin-top:10px">مجموعة InfraredSolarModules العامة: 20,000 صورة حرارية حقيقية بحجم 24×40 بكسل في 12 فئة.</p>${App.table([{ l: 'الفئة', nf: 1 }, { l: 'المعنى', nf: 1 }, { l: 'عدد الصور', r: [['أقل من 500', v => v < 500], ['500 إلى 1,500', v => v >= 500 && v <= 1500], ['أكثر من 1,500', v => v > 1500]] }, { l: 'المستوى' }], DS)}<p style="margin-top:14px">التوزيع غير متوازن: لكل صورة من Diode-Multi توجد 57 صورة سليمة. نموذج يجيب «سليم» دائمًا يبلغ دقة 50%، لذلك اعرض F1 لكل فئة ولا تكتفِ بالدقة الكلية.</p><p class="cap">المصدر: ${lnk('https://github.com/RaptorMaps/InfraredSolarModules', 'RaptorMaps')}. صفحتها لا تذكر رخصة استعمال، فتحقق منها قبل النشر.</p>`)
  + App.band(`<h2>حدود هذا المحاكي</h2><p style="margin-top:10px">الصور مولّدة من معادلات مبسطة للوح من 60 خلية كاملة وثلاثة صمامات، ولا تصلح بديلًا عن صور حقيقية لتدريب نموذج. الألواح نصفية الخلايا أنماطها مختلفة. للمقارنة، قاست ${lnk('https://www.epj-pv.org/articles/epjpv/full_html/2025/01/pv20250040/T2.html', 'دراسة EPJ Photovoltaics 2025')} فرقًا بين 45 و48 درجة لصمام مقصور، ونحو درجتين فقط لحالات PID. متوسط المحاكي للصمام المقصور 41 درجة ولحالات PID 5 درجات، عند 850 W/m² وريح 10 km/h.</p>`, 'soft');
function start() {
  mode = 'learn'; view = 'ir'; C = { ...base }; setMode('learn'); const box = $('#simbox');
  box.addEventListener('input', e => { const k = e.target.dataset.t; if (!k) return; C[k] = +e.target.value; $(`#t-${k}-o`).textContent = C[k]; k === 'alt' || k === 'ang' ? aim() : build(); draw(); });
  box.addEventListener('change', e => { if (e.target.id === 't-f') { C.f = e.target.value; C.seed = Math.random() * 1e9 | 0; C.ang = 0; build(); sel = O.m; tap = null; side(); draw(); $('#t-f').focus({ preventScroll: true }); } if (e.target.id === 't-mod') { sel = +e.target.value; tap = null; draw(); } });
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; if (b.dataset.tv) { view = b.dataset.tv; draw(); } if (b.dataset.tm) setMode(b.dataset.tm);
    if (b.id === 'tNew') { C.seed = Math.random() * 1e9 | 0; build(); sel = O.m; tap = null; side(); draw(); } if (b.id === 'tGo') { ex = { cs: exam(), rows: [] }; next(0); } if (b.id === 'tNext') { next(ex.i + 1); box.scrollIntoView(); }
    if (b.id === 'tOk') { const a = $('[name=tA]:checked')?.value, act = $('#t-act').value; if (!a || !act) { $('#tErr').textContent = a ? 'اختر الإجراء أولًا.' : 'اختر نوع العطل أولًا.'; return; } const k = C.real ? 'bad' : C.f, t = a === k, u = act === T[k][4], s = (t ? 7 : 0) + (u ? 3 : 0); ex.done = { t, a: u, s }; ex.rows.push([T[k][0], T[a][0], ACT[T[k][4]], ACT[act], t ? 'صحيح' : 'خاطئ', s]); if (!C.real && k !== 'ok') { sel = O.m; tap = null; } side(); draw(); $('#tNext').focus({ preventScroll: true }); }
  });
  $('#tCv').addEventListener('click', e => { const r = e.target.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H; tap = [x, y]; const a = clamp((x - GAP / 2) / (MW + GAP) | 0, 0, NX - 1), b = clamp((y - GAP / 2) / (MH + GAP) | 0, 0, NY - 1); sel = b * NX + a; $('#t-mod').value = sel; draw(); });
}
return { html, start, T, FK, make, shoot, read, refT, iv, HL, exam, base, gsd };
})();
