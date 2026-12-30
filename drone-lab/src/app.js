/* الحالة المشتركة والحقول والصفحات والتنقل */
const App = (() => {
const E = Engine, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('uav:' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('uav:' + k, JSON.stringify(v)); } catch {} } };
const op = o => Object.entries(o).map(([k, v]) => [k, v.l || v]);
const N = (g, l, u, min, max, step, list) => ({ g, l, u, t: 'n', min, max, step, list }), R = (g, l, u, min, max, step) => ({ g, l, u, t: 'r', min, max, step }), O = (g, l, o) => ({ g, l, t: 's', o });
const FL = {
  type: O('frame', 'نوع الطائرة', Object.keys(C.types).map(k => [k, C.types[k].n])), wb: N('frame', 'مقاس الهيكل القطري', 'mm', 80, 1600, 5, [145, 225, 250, 320, 450, 500, 550, 700, 1000]), mat: O('frame', 'مادة الهيكل', op(E.MATS)), armW: N('frame', 'عرض الذراع', 'mm', 4, 60, 1, [9, 12, 14, 16, 22, 25]), armT: N('frame', 'سماكة الذراع', 'mm', 1, 40, .5, [3, 4, 5, 6, 12, 16]), payload: N('frame', 'وزن الكاميرا أو الحمولة', 'g', 0, 10000, 10, [0, 50, 150, 500, 1000, 2000]),
  span: N('frame', 'باع الجناح (Span)', 'mm', 500, 5000, 10, [1000, 1200, 1400, 1800, 2200, 3000]), chord: N('frame', 'وتر الجناح (Chord)', 'mm', 80, 800, 5, [150, 180, 200, 240, 300]),
  mcode: { g: 'motor', l: 'رقم المحرك', u: 'مثل 2207', t: 'c', list: C.motorsT.map(m => m[0]) }, kv: N('motor', 'ثابت السرعة KV', 'RPM/V', 80, 15000, 10, [380, 580, 920, 1300, 1750, 1950, 2400, 3800, 8000]),
  pd: N('prop', 'قطر المروحة', 'بوصة', 1.2, 30, .1, [2.5, 3, 5.1, 6, 7, 8, 10, 13, 15, 18]), pp: N('prop', 'خطوة المروحة', 'بوصة', .8, 15, .1, [2.5, 3.5, 4, 4.3, 4.5, 5.5, 6.1]), pb: O('prop', 'عدد الشفرات', [[2, 'شفرتان'], [3, 'ثلاث شفرات'], [4, 'أربع شفرات'], [5, 'خمس شفرات']]),
  escA: N('esc', 'التيار المقنن لمنظم السرعة', 'A', 5, 200, 1, [12, 20, 30, 40, 45, 55, 60, 80]), escP: O('esc', 'بروتوكول الإشارة', op(E.ESCP)),
  cells: O('battery', 'عدد الخلايا', [1, 2, 3, 4, 5, 6, 8, 10, 12].map(n => [n, n + 'S'])), mah: N('battery', 'السعة', 'mAh', 150, 40000, 50, [450, 650, 850, 1300, 1550, 2200, 3300, 5000, 10000, 16000]), c: N('battery', 'معدل التفريغ C', 'C', 3, 200, 5, [10, 25, 30, 45, 75, 100, 120]), chem: O('battery', 'نوع الخلايا', op(E.CHEM)),
  awg: O('wiring', 'مقياس السلك الرئيسي', Object.keys(E.AWG).map(a => [a, a + ' AWG'])), wlen: N('wiring', 'طول السلك', 'cm', 2, 100, 1, [8, 12, 18, 25]), conn: O('wiring', 'الموصل', op(E.CONN)),
  fc: O('fc', 'متحكم الطيران', op(E.FC)), usb: O('fc', 'نوع منفذ USB', [['c', 'USB-C'], ['micro', 'Micro-USB'], ['mini', 'Mini-USB']]), cable: O('fc', 'كابل USB', [['data', 'كابل بيانات'], ['charge', 'كابل شحن فقط']]), usbOn: { g: 'fc', l: 'كابل USB موصول بالحاسوب الآن', t: 'b' }, P: R('fc', 'P التناسبي', '', 5, 200, 1), I: R('fc', 'I التكاملي', '', 0, 200, 1), D: R('fc', 'D التفاضلي', '', 0, 120, 1),
  gps: O('gps', 'منظومات الأقمار', op(E.GPSC)), gmod: O('gps', 'فئة مستقبل GPS', op(E.GMOD)), gpsReq: { g: 'gps', l: 'اشتراط تثبيت GPS قبل التسليح', t: 'b' }, sky: R('gps', 'السماء المحجوبة بالمباني', '%', 0, 95, 5), rth: R('gps', 'ارتفاع العودة إلى نقطة الإقلاع', 'm', 10, 120, 1),
  tx: O('radio', 'المرسل (Transmitter)', op(E.RADIO)), rx: O('radio', 'المستقبل (Receiver)', op(E.RADIO)), txmw: N('radio', 'قدرة المرسل', 'mW', 10, 2000, 5, [25, 50, 100, 250, 500, 1000]), env: O('radio', 'البيئة', op(E.ENV)), dist: N('radio', 'المسافة المختبرة', 'm', 10, 100000, 10, [100, 500, 1000, 3000, 10000]),
  vtx: O('video', 'نظام الكاميرا والبث', op(E.VTX)), vfly: R('video', 'سرعة الطيران', 'm/s', 2, 45, 1), thr: R('test', 'الخانق', '%', 0, 100, 1), wind: R('test', 'سرعة الريح', 'm/s', 0, 25, 1),
  gust: R('test', 'شدة الهبّات', '%', 0, 80, 5), wdir: O('test', 'الريح قادمة من', [[315, 'الشمال الغربي (السائدة في بغداد)'], [0, 'الشمال'], [45, 'الشمال الشرقي'], [90, 'الشرق'], [135, 'الجنوب الشرقي'], [180, 'الجنوب'], [225, 'الجنوب الغربي'], [270, 'الغرب']]), atmp: R('test', 'حرارة الجو', '°C', -5, 55, 1),
  rfi: R('test', 'ضوضاء الموجات اللاسلكية', 'dB', 0, 50, 1), gpsi: R('test', 'التشويش على إشارة GPS', '%', 0, 95, 5), mag: R('test', 'خطأ البوصلة من المجال المغناطيسي', '°', 0, 120, 5), vis: O('test', 'مدى الرؤية', [[5000, 'جو صافٍ، 5 km'], [1000, 'غبار خفيف، 1 km'], [200, 'عاصفة ترابية، 200 m'], [50, 'ضباب كثيف، 50 m']]), dmg: R('test', 'تلف شفرات المراوح', '%', 0, 30, 1),
  aFlow: { g: 'test', l: 'حساس تدفق بصري يثبّت الموضع دون GPS', t: 'b' }, aMast: { g: 'test', l: 'البوصلة وGPS على سارية مرتفعة', t: 'b' }, aDiv: { g: 'test', l: 'مستقبل بهوائيين متنوعين (Diversity)', t: 'b' }, aRpm: { g: 'test', l: 'مرشح سرعة الدوران (RPM Filter)', t: 'b' } };
const NUMK = new Set(['pb', 'cells', 'usbOn', 'gpsReq', 'wdir', 'vis']);
/* قراءة التصميم المحفوظ مع التحقق من كل قيمة */
function clean(o) {
  const d = { ...Presets.base };
  for (const k in FL) { const f = FL[k], v = o?.[k]; if (v == null) continue; if (f.t === 'n' || f.t === 'r') { if (isFinite(v)) d[k] = E.clamp(+v, f.min, f.max); } else if (f.t === 's') { const m = f.o.find(q => String(q[0]) === String(v)); if (m) d[k] = m[0]; } else if (f.t === 'b') d[k] = v ? 1 : 0; else if (E.parseMotor(v)) d[k] = String(v).trim(); }
  return d;
}
let D = clean(window.claude?.hot?.data?.D || store.get('design', null)), listeners = [];
try { window.claude?.hot?.snapshot(() => ({ D })); } catch {}
/* حقول الأذرع تخص متعددة المراوح، وحقول الجناح تخص الثابتة والهجينة */
const hid = k => { const w = D.type === 'wing', v = D.type === 'vtol'; return (k === 'span' || k === 'chord') ? !(w || v) : ['wb', 'mat', 'armW', 'armT'].includes(k) && w; };
function field(k) {
  if (hid(k)) return '';
  const f = FL[k], id = 'f-' + k, v = D[k], lab = `<span><label for="${id}">${f.l}</label><small>${f.t === 'r' ? `<bdi id="${id}-o">${v}</bdi> ` : ''}${f.u || ''}</small></span>`;
  if (f.t === 'b') return `<label class="chk"><input type="checkbox" id="${id}" data-k="${k}" ${v ? 'checked' : ''}><span>${f.l}</span></label>`;
  if (f.t === 's') return `<div class="fld">${lab}<select id="${id}" data-k="${k}">${f.o.map(o => `<option value="${o[0]}" ${String(o[0]) === String(v) ? 'selected' : ''}>${o[1]}</option>`).join('')}</select></div>`;
  if (f.t === 'r') return `<div class="fld">${lab}<input type="range" id="${id}" data-k="${k}" min="${f.min}" max="${f.max}" step="${f.step}" value="${v}"></div>`;
  return `<div class="fld">${lab}<div class="stp"><button type="button" data-st="-1" aria-label="إنقاص ${f.l}">−</button><input id="${id}" data-k="${k}" ${f.t === 'n' ? `type="number" inputmode="decimal" min="${f.min}" max="${f.max}" step="any"` : 'type="text" inputmode="decimal" maxlength="6"'} value="${esc(v)}" list="${id}-l" autocomplete="off"><datalist id="${id}-l">${f.list.map(x => `<option value="${x}">`).join('')}</datalist><button type="button" data-st="1" aria-label="زيادة ${f.l}">+</button></div></div>`;
}
document.addEventListener('input', e => {
  const k = e.target.dataset?.k; if (!k) return; const f = FL[k]; let v = e.target.value;
  if (f.t === 'b') v = e.target.checked ? 1 : 0;
  else if (f.t === 'n' || f.t === 'r') { if (v === '' || !isFinite(v) || +v < f.min || +v > f.max) { inv[k] = v === '' ? 'أدخل رقمًا' : `خارج المدى المسموح من ${f.min} إلى ${f.max}`; mark(); return; } v = +v; }
  else if (f.t === 'c' && !E.parseMotor(v)) { inv[k] = /^\s*\d\d00/.test(v) ? 'رقم غير صالح: آخر رقمين ارتفاع العضو الثابت، ولا يكون صفرًا' : 'رقم غير صالح: أول رقمين القطر من 08 إلى 90، وآخر رقمين الارتفاع من 02 إلى 50'; mark(); return; } else if (NUMK.has(k)) v = +v;
  const was = D.type; delete inv[k]; recent = [k, ...recent.filter(x => x !== k)]; D[k] = v; const o = $(`#f-${k}-o`); if (o) o.textContent = v; store.set('design', D);
  if (k === 'type') { const W = t => t === 'wing' ? 1 : t === 'vtol' ? 2 : 0; if (W(was) !== W(v)) load(own[v]); const op = $$('details.g').map(x => x.open), y = scrollY; show(1); $$('details.g').forEach((x, i) => { x.open = op[i]; }); scrollTo(0, y); $('#f-type')?.focus({ preventScroll: true }); return; }
  listeners.forEach(fn => fn(k)); mark();
});
/* تلوين القيم: أخضر مناسب، أصفر مقبول بتحفظ، أحمر خطأ. القيمة المرفوضة تبقى ظاهرة ولا تُستعمل في الحساب */
let inv = {}, recent = [], G = { out: {}, W: D }, mt = 0;
const FREE = new Set(['type', 'wind', 'thr', 'vfly', 'dist', 'P', 'I', 'D', 'sky', 'env', 'txmw', 'rth', 'gpsReq', 'gust', 'wdir', 'atmp', 'rfi', 'gpsi', 'mag', 'vis', 'dmg', 'aFlow', 'aMast', 'aDiv', 'aRpm']), SIGN = { ok: '✓', warn: '!', bad: '✕' };
const label = (k, v) => { const f = FL[k]; return f.t === 's' ? f.o.find(o => String(o[0]) === String(v))?.[1] ?? v : f.t === 'b' ? (v ? 'مفعّل' : 'غير مفعّل') : v; };
function grade() { G = Grade.run(D, FL, recent, hid); for (const k in inv) G.out[k] = { lv: 'bad', why: inv[k], fix: D[k] }; return G; }
function hint(k, r) {
  if (r) return `<span class="${r.lv}">${SIGN[r.lv]} ${r.why}.</span>${r.fix !== undefined ? ` <button type="button" class="fix" data-fix="${k}">${FL[k].t === 'b' ? 'غيّره إلى: ' : 'استعمل '}${label(k, r.fix)}</button>` : ''}`;
  if (FREE.has(k) || !Grade.linked.has(k) || !'nc'.includes(FL[k].t)) return '';
  const q = Grade.range(G.W, k, FL); if (q.list) { const i = q.list.filter(x => x !== String(D[k])).slice(0, 4); return `<span class="ok">✓ مناسب.</span>${i.length ? ' يناسب أيضًا: ' + i.join('، ') : ''}`; }
  return `<span class="ok">✓ مناسب.</span> ${q.lo != null && q.hi != null ? `المدى المناسب ${q.lo} إلى ${q.hi}` : q.hi != null ? `المناسب حتى ${q.hi}` : q.lo != null ? `المناسب من ${q.lo} فأكثر` : ''}`;
}
function paint() {
  grade(); const o = G.out;
  $$('[data-k]', $('#app')).forEach(el => {
    const k = el.dataset.k, box = el.closest('.fld,.chk'); if (!box) return; const r = o[k], open = !el.closest('details:not([open])');
    box.dataset.lv = r ? r.lv : FREE.has(k) ? '' : 'ok'; r?.lv === 'bad' ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid');
    if (!open && !r) return; let h = $(`#f-${k}-h`); if (!h) { h = document.createElement('p'); h.className = 'hint'; h.id = `f-${k}-h`; box.after(h); el.setAttribute('aria-describedby', h.id); } const t = hint(k, r); if (h.dataset.t !== t) { h.dataset.t = t; h.innerHTML = t; }
  });
  $$('details.g').forEach(g => { if (!$('[data-k]', g)) return; const l = $$('[data-k]', g).map(x => o[x.dataset.k]?.lv), b = l.filter(x => x === 'bad').length, w = l.filter(x => x === 'warn').length, m = $('summary', g); m.dataset.lv = b ? 'bad' : w ? 'warn' : 'ok'; let e = $('em', m); if (!e) { e = document.createElement('em'); m.append(e); } e.textContent = b ? `✕ ${b}` : w ? `! ${w}` : '✓'; e.setAttribute('aria-label', b ? `قيم خاطئة: ${b}` : w ? `تنبيهات: ${w}` : 'كل القيم مناسبة'); });
  const S = $('#gsum'); if (S) { const l = Object.entries(o).filter(x => FL[x[0]]).sort((a, b) => (a[1].lv === 'bad' ? 0 : 1) - (b[1].lv === 'bad' ? 0 : 1)), b = l.filter(x => x[1].lv === 'bad').length;
    S.innerHTML = l.length ? `<h2 class="${b ? 'bad' : 'warn'}">${b ? (b === 1 ? 'قيمة واحدة خاطئة' : `قيم خاطئة: ${b}`) : (l.length === 1 ? 'تنبيه واحد' : `تنبيهات: ${l.length}`)}</h2><ol>${l.map(([k, r]) => `<li><b>${FL[k].l}: <span class="${r.lv}">${esc(inv[k] ? $('#f-' + k)?.value || 'فارغ' : label(k, D[k]))}</span></b> ${hint(k, r)}</li>`).join('')}</ol>${l.filter(x => x[1].fix !== undefined).length > 1 ? '<button type="button" class="btn go" data-fix="*">تصحيح كل القيم</button>' : ''}` : '<p class="ok"><b>✓ كل القيم مناسبة، والطائرة جاهزة للإقلاع.</b></p>'; }
}
function mark(now) { clearTimeout(mt); if (now) paint(); else mt = setTimeout(paint, 90); }
function put(k, v) { const el = $('#f-' + k); if (el) { if (FL[k].t === 'b') el.checked = !!v; else el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); } else { delete inv[k]; D[k] = v; store.set('design', D); listeners.forEach(fn => fn(k)); mark(); } }
/* فتح المجموعات التي فيها خطأ */
function reveal() { mark(1); $$('details.g').forEach(g => { if ($('[data-lv=bad]', g)) g.open = true; }); return Object.entries(G.out).filter(x => x[1].lv === 'bad' && x[1].fix !== undefined).map(([k, r]) => `${FL[k].l} ${label(k, r.fix)}`); }
document.addEventListener('click', e => { const b = e.target.closest('[data-fix]'); if (!b) return; const k = b.dataset.fix; if (k !== '*') return put(k, G.out[k].fix); const l = Object.entries(G.out).filter(x => x[1].fix !== undefined); l.forEach(([q, r]) => put(q, r.fix)); });
document.addEventListener('toggle', e => { if (e.target.matches?.('details.g') && e.target.open) mark(); }, true);
/* زيادة وإنقاص، مع التكرار عند استمرار الضغط */
let hold = 0; const nudge = (b, n) => { const el = $('[data-k]', b.parentNode), k = el.dataset.k, f = FL[k], dir = +b.dataset.st; if (f.t === 'c') { const l = [...f.list].sort((x, y) => x - y), v = +D[k], q = dir > 0 ? l.find(x => +x > v) : l.reverse().find(x => +x < v); if (q) put(k, q); return; } const st = f.step * (n > 25 ? 10 : n > 10 ? 5 : 1); put(k, E.clamp(+(Math.round((D[k] + dir * st) / f.step) * f.step).toFixed(2), f.min, f.max)); };
const unhold = () => { clearTimeout(hold); hold = 0; };
document.addEventListener('pointerdown', e => { const b = e.target.closest('[data-st]'); if (!b || e.button) return; let n = 0; const t = () => { nudge(b, n++); hold = setTimeout(t, n === 1 ? 420 : FL[$('[data-k]', b.parentNode).dataset.k].t === 'c' ? 350 : 90); }; t(); });
['pointerup', 'pointercancel', 'blur'].forEach(x => addEventListener(x, unhold)); document.addEventListener('pointerout', e => { if (e.target.closest('[data-st]')) unhold(); });
document.addEventListener('click', e => { const b = e.target.closest('[data-st]'); if (b && e.detail === 0) nudge(b, 0); });
/* جدول: تسلسل على اليمين وتصفية لكل عمود */
let tid = 0;
function table(cols, rows, cap = 0) {
  const id = 't' + tid++;
  setTimeout(() => {
    const box = $('#' + id); if (!box) return; const sel = $$('select', box), q = $('input', box);
    const run = () => { const r = rows.filter(r => sel.every(s => { if (s.value === '') return true; const c = cols[s.dataset.i]; return c.r ? c.r[s.value][1](r[s.dataset.i]) : String(r[s.dataset.i]) === s.value; }) && r.filter((_, i) => !cols[i].h).join(' ').toLowerCase().includes(q.value.trim().toLowerCase())); const more = $('.more', box), cut = cap && !box.dataset.all && r.length > cap; if (more) { more.hidden = !cut; more.textContent = `اعرض كل السطور (${r.length})`; } $('tbody', box).innerHTML = (cut ? r.slice(0, cap) : r).map((r, i) => `<tr><td data-l="ت">${i + 1}</td>${r.map((v, j) => `<td data-l="${cols[j].l}">${cols[j].a ? `<a href="${esc(v)}" target="_blank" rel="noopener">${esc(v.replace(/^https?:\/\/(www\.)?/, '').split('/')[0])}</a>` : cols[j].h ? `<span class="acts">${v}</span>` : esc(v)}${cols[j].u ? ' ' + cols[j].u : ''}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${cols.length + 1}">لا توجد نتائج. غيّر التصفية.</td></tr>`; $('.cnt', box).textContent = `المعروض ${cut ? cap : r.length} من ${rows.length}`; };
    sel.forEach(s => s.onchange = run); q.oninput = run; if (cap) { $('.more', box).onclick = () => { box.dataset.all = 1; run(); }; } $('.rst', box).onclick = () => { sel.forEach(s => s.value = ''); q.value = ''; run(); }; run();
  });
  return `<div id="${id}"><div class="flt"><label>بحث<input type="search" id="${id}-q"></label>${cols.map((c, i) => c.nf ? '' : `<label>${c.l}<select id="${id}-${i}" data-i="${i}"><option value="">الكل</option>${c.r ? c.r.map((r, j) => `<option value="${j}">${r[0]}</option>`).join('') : [...new Set(rows.map(r => r[i]))].map(v => `<option>${esc(v)}</option>`).join('')}</select></label>`).join('')}</div><div class="row"><span class="cnt cap" style="margin:0"></span><button class="btn rst">إزالة التصفية</button></div><table class="stack"><thead><tr><th>ت</th>${cols.map(c => `<th>${c.l}</th>`).join('')}</tr></thead><tbody></tbody></table>${cap ? '<button class="btn more" style="margin-top:12px" hidden></button>' : ''}</div>`;
}
const band = (h, c = '') => `<section class="band ${c}">${h}</section>`;
const FSB = '<button class="btn" data-fs>ملء الشاشة</button>', X = '<button class="x" data-x aria-label="إغلاق ملء الشاشة">✕</button>';
const partIds = Object.keys(C.parts), pIcon = {
  frame: () => Draw.icon('quad'), motor: () => `<circle r="42" fill="#3c464b"/><circle r="30" fill="#c87f3a"/><g stroke="#23292c" stroke-width="5">${[0, 30, 60, 90, 120, 150].map(a => `<path d="M0-30V30" transform="rotate(${a})"/>`).join('')}</g><circle r="13" fill="#aeb8bb"/>`, prop: () => `<g fill="#ff7a45">${[0, 120, 240].map(a => `<path d="M0 0C14-16 40-13 52 0 34 5 14 5 0 0" transform="rotate(${a})"/>`).join('')}</g><circle r="7" fill="#3c464b"/>`, esc: () => '<rect x="-44" y="-26" width="88" height="52" rx="6" fill="#0b5c47"/><g fill="#15191b"><path d="M-32-14h16v28h-16zM-8-14H8v28H-8zM16-14h16v28H16z"/></g><g stroke="#ff7a45" stroke-width="5"><path d="M-24-26v-16M0-26v-16M24-26v-16"/></g>', battery: () => '<rect x="-46" y="-24" width="82" height="48" rx="7" fill="#e0b13a"/><path d="M-14-24v48" stroke="#15191b" stroke-width="12"/><path d="M36-8h18M36 8h18" stroke="#c0392b" stroke-width="6"/>', wiring: () => '<path d="M-52 14C-20-34 10 40 50-12" stroke="#c0392b" stroke-width="10" fill="none"/><path d="M-52 32C-20-16 10 58 50 6" stroke="#3c464b" stroke-width="10" fill="none"/>', fc: () => '<rect x="-38" y="-38" width="76" height="76" rx="7" fill="#0b5c47"/><rect x="-16" y="-16" width="32" height="32" fill="#15191b"/><path d="M-12-46h24v12h-24z" fill="#aeb8bb"/><g fill="#e0b13a"><circle cx="-29" cy="-29" r="5"/><circle cx="29" cy="-29" r="5"/><circle cx="-29" cy="29" r="5"/><circle cx="29" cy="29" r="5"/></g>', gps: () => '<circle r="40" fill="#3c464b"/><rect x="-20" y="-20" width="40" height="40" rx="4" fill="#d9c9a3"/><circle r="5" fill="#15191b"/><path d="M0-34l7 9h-14z" fill="#ff7a45"/>', radio: () => '<rect x="-42" y="-18" width="84" height="56" rx="13" fill="#3c464b"/><path d="M22-18V-50" stroke="#3c464b" stroke-width="7"/><circle cx="-20" cy="6" r="11" fill="#ff7a45"/><circle cx="20" cy="6" r="11" fill="#ff7a45"/><path d="M-10 26h20" stroke="#5cc3ee" stroke-width="6"/>', video: () => '<rect x="-34" y="-34" width="68" height="68" rx="9" fill="#3c464b"/><circle r="24" fill="#15191b"/><circle r="14" fill="#075a80"/><circle cx="-6" cy="-6" r="5" fill="#fff"/>' };
const ic = k => { const s = pIcon[k](); return s.startsWith('<svg') ? s : `<svg viewBox="-60 -60 120 120" aria-hidden="true">${s}</svg>`; };

const MENU = [
  { l: 'أنواع الطائرات', s: [['types-compare', 'مقارنة الأنواع'], ...Object.entries(C.types).map(([k, t]) => ['types-' + k, t.n]), ['build-fpv', 'طائرة FPV السريعة']] },
  { l: 'الأجزاء والمكونات', s: partIds.map(k => ['part-' + k, C.parts[k].n]) },
  { l: 'بناء الطائرة', s: [['build-steps', 'خطوات البناء حسب النوع'], ['build-fpv', 'بناء طائرة FPV السريعة'], ['build-wiring', 'مخطط التوصيل الكهربائي'], ['build-preflight', 'قائمة فحص ما قبل الطيران']] },
  { l: 'المحاكيات', s: [['sim-main', 'محاكي الطيران الرئيسي'], ['sim-fpv', 'محاكي FPV: التدريب والسباقات'], ['sim-plan', 'مخطط المهمة الجوية'], ...(window.RACE_DB ? [['sim-race', 'السباق الجماعي المباشر']] : []), ['sim-track', 'محرر مضامير السباق'], ['sim-env', 'محاكي المؤثرات البيئية والتشويش'], ['sim-code', 'محاكي كود متحكم الطيران'], ['sim-noise', 'محاكي ضوضاء الجايروسكوب والمرشحات'], ['sim-solder', 'محاكي اللحام وتوصيل الأسلاك'], ['sim-setup', 'محاكي إعداد متحكم الطيران'], ['sim-bench', 'محاكي ورشة الفحص والإصلاح'], ['sim-parts', 'محاكيات الأجزاء'], ['sim-survey', 'محاكي تخطيط المسح والفحص'], ['sim-thermal', 'محاكي تشخيص الألواح الشمسية'], ['sim-lines', 'محاكي تشخيص خطوط نقل الطاقة']] },
  { l: 'الدليل', s: [['guide-path', 'مسار التعلم والتقييم'], ['guide-class', 'لوحة متابعة الصف للمدرس'], ['guide-log', 'سجل الطيران والصيانة'], ['guide-uses', 'التطبيقات الهندسية'], ['guide-tech', 'أحدث التقنيات'], ['guide-firms', 'الشركات المصنّعة'], ['guide-motors', 'دليل اختيار المحركات'], ['guide-faults', 'تشخيص الأعطال'], ['guide-terms', 'المصطلحات الهندسية'], ['guide-safety', 'السلامة والقوانين'], ['guide-about', 'طريقة الحساب وحدودها'], ['guide-app', 'التطبيق والإصدار']] }];

const P = {
  home() {
    return band(`<div><h1>ابنِ طائرتك المسيّرة واختبرها قبل شراء أي قطعة</h1><p>تعرّف على كل جزء نظريًا، ثم أدخل أرقامه في محاكيه لترى إن كان مناسبًا. بعدها طيّر التصميم كاملًا: إقلاع وتحويق وهبوط وعودة إلى نقطة الإقلاع.</p><div class="row"><a class="btn go" href="#sim-main">افتح محاكي الطيران</a><a class="btn" href="#guide-path">ابدأ مسار التعلم</a></div></div>${Draw.hero()}`, 'sky hero')
      + band(`<h2>اختر نوع الطائرة</h2><div class="list">${Object.entries(C.types).map(([k, t]) => `<a href="#types-${k}">${Draw.icon(k)}<span><b>${t.n}</b><span>${t.k}</span></span></a>`).join('')}</div>`)
      + band(`<h2>درّب نفسك واختبر الظروف الصعبة</h2><div class="path"><div><h3><a href="#sim-fpv">محاكي FPV</a></h3><p>عشرة دروس وأربعة سباقات بعين الكاميرا فوق بغداد القديمة، من حديقة القشلة إلى جسر الشهداء.</p></div><div><h3><a href="#sim-env">المؤثرات والتشويش</a></h3><p>أثر الريح والحرارة والتشويش على كل جزء من تصميمك، وكيف تتجاوزه.</p></div><div><h3><a href="#sim-plan">مخطط المهمة الجوية</a></h3><p>ارسم مسار الرحلة على الخريطة، وافحصه مقابل المباني والبطارية، ثم طيّره.</p></div><div><h3><a href="#sim-code">كود متحكم الطيران</a></h3><p>اكتب الكود، اختبره على فيزياء الطائرة، ثم طِر به.</p></div></div>`, 'soft')
      + band(`<h2>الأجزاء العشرة، ولكل جزء محاكٍ</h2><div class="list">${partIds.map(k => `<a href="#part-${k}">${ic(k)}<span><b>${C.parts[k].n}</b><span>${C.parts[k].k}</span></span></a>`).join('')}</div>`, 'soft')
      + band(`<h2>تصميم واحد في كل الموقع</h2><p style="margin-top:10px">أي رقم تغيّره في محاكي جزء ينتقل إلى بقية المحاكيات وإلى مخطط التوصيل وخطوات البناء، ويُحفظ على جهازك.</p><div class="row" style="margin-top:18px"><a class="btn go" href="#sim-main">اختبر تصميمك الحالي</a><a class="btn" href="#sim-parts">كل محاكيات الأجزاء</a></div>`);
  },
  'types-compare': () => band('<h1>مقارنة أنواع الطائرات المسيّرة</h1><p style="margin-top:12px">الأرقام نموذجية لطائرات مدنية صغيرة ومتوسطة. صفِّ الجدول حسب حاجتك.</p>', 'sky') + band(table([{ l: 'النوع', nf: 1 }, { l: 'المحركات', r: [['1 إلى 2', v => v < 3], ['3 إلى 4', v => v > 2 && v < 5], ['5 إلى 6', v => v > 4 && v < 7], ['7 فأكثر', v => v > 6]] }, { l: 'صعوبة البناء' }, { l: 'عند توقف محرك' }, { l: 'زمن الطيران', u: 'دقيقة تقريبًا', r: [['حتى 20', v => v <= 20], ['21 إلى 30', v => v > 20 && v <= 30], ['أكثر من 30', v => v > 30]] }, { l: 'الحمولة', u: 'kg تقريبًا', r: [['حتى 1 kg', v => v <= 1], ['1 إلى 3 kg', v => v > 1 && v <= 3], ['أكثر من 3 kg', v => v > 3]] }, { l: 'الاستعمال' }], C.typeRows)),
  'build-steps': () => band(`<h1>خطوات البناء حسب النوع</h1><p style="margin-top:12px">القيم مأخوذة من تصميمك الحالي. اختر النوع أو حمّل تصميمًا جاهزًا، وعلّم كل بند بعد إنجازه.</p>`, 'sky') + band(`<div class="row"><div class="fld" style="flex:1 1 240px">${presetSel()}</div><div style="flex:1 1 240px">${field('type')}</div></div><div id="st"></div>`),
  'build-wiring': () => band(`<h1>مخطط التوصيل الكهربائي</h1><p style="margin-top:12px">يتغير المخطط مع تصميمك. البرتقالي خط القدرة، والأزرق خطوط الإشارة، والأصفر توصيل البرمجة المؤقت.</p><div class="row"><a class="btn go" href="#sim-solder">تدرّب على التوصيل واللحام</a></div>`, 'sky') + band(`<div class="sim"><div>${['type', 'cells', 'conn', 'awg', 'fc', 'usb', 'gps', 'vtx'].map(field).join('')}</div><div><div class="viz" id="wd"></div><p class="cap">خط الأرض (GND) مشترك بين كل القطع ولم يُرسم منفصلًا لتبسيط المخطط. افصل USB قبل الطيران.</p></div></div>`),
  'build-preflight': () => band('<h1>قائمة فحص ما قبل الطيران</h1><p style="margin-top:12px">مرّ عليها قبل كل رحلة وليس أول رحلة فقط.</p>', 'sky') + band(`<div class="path">${C.pre.map((g, i) => `<div><h2>${g[0]}</h2>${g[1].map((x, j) => chk(`pre-${i}-${j}`, x)).join('')}</div>`).join('')}</div><div class="row" style="margin-top:18px"><button class="btn" id="clr">ابدأ فحصًا جديدًا</button><a class="btn" href="#guide-log">سجّل الرحلة بعد الهبوط</a></div>`),
  'sim-parts': () => band('<h1>محاكيات الأجزاء</h1><p style="margin-top:12px">كل محاكٍ يختبر جزءًا واحدًا ضمن تصميمك الحالي.</p>', 'sky') + band(`<div class="list" style="margin:0">${partIds.map(k => `<a href="#part-${k}" data-j="simbox">${ic(k)}<span><b>${C.parts[k].n}</b><span>${C.parts[k].s}</span></span></a>`).join('')}</div>`),
  'guide-motors': () => band('<h1>دليل اختيار المحركات</h1><p style="margin-top:12px">المقاسات الشائعة وما يناسبها. اختبر أي رقم منها في منصة المحرك.</p>', 'sky') + band(table([{ l: 'رقم المحرك', nf: 1 }, { l: 'مدى KV', nf: 1 }, { l: 'الخلايا' }, { l: 'المروحة (بوصة)', nf: 1 }, { l: 'الاستعمال' }, { l: 'الكتلة', u: 'g تقريبًا', r: [['حتى 20 g', v => v <= 20], ['21 إلى 60 g', v => v > 20 && v <= 60], ['أكثر من 60 g', v => v > 60]] }], C.motorsT) + '<div class="row" style="margin-top:18px"><a class="btn go" href="#part-motor">اختبر محركًا</a></div>'),
  'guide-tech': () => band(`<h1>أحدث التقنيات</h1><p style="margin-top:12px">ما تغيّر في مكونات الطائرات المدنية، مع زر لتجربة أثره في المحاكي. راجعتُ المصادر في ${M.DATE}، والأرقام المعلنة مصدرها الشركات أو المواقع المذكورة.</p>`, 'sky').replace('راجعتُ المصادر', 'روجعت المصادر') + band(`<ol class="steps" style="margin:0">${M.tech.map((t, i) => `<li><div><h2>${t.n}</h2><p class="cap" style="margin:2px 0 8px">${t.a} · ${t.s}</p><p>${t.t}</p><p style="margin-top:8px"><b>الفائدة العملية:</b> ${t.e}</p><div class="row" style="margin-top:12px"><button class="btn go" data-try="${i}">${t.d.set || t.d.preset ? 'جرّبها في المحاكي' : 'افتح الجزء المرتبط'}</button><span class="cap" style="margin:0">المصادر: ${t.u.map(u => `<a href="${u[1]}" target="_blank" rel="noopener">${u[0]}</a>`).join('، ')}</span></div></div></li>`).join('')}</ol>`),
  'guide-firms': () => band('<h1>الشركات المصنّعة</h1><p style="margin-top:12px">شركات ومشاريع لها منتجات مدنية أو تعليمية. بعضها يعمل أيضًا في مجالات أخرى. ذكرها ليس توصية بالشراء، وقد تخضع منتجاتها لقيود استيراد في بلدك.</p>', 'sky') + band(table([{ l: 'الاسم', nf: 1 }, { l: 'البلد' }, { l: 'المجال' }, { l: 'الاستعمال' }, { l: 'الموقع الرسمي', nf: 1, a: 1 }], M.firms)),
  'guide-faults': () => band('<h1>تشخيص الأعطال</h1><p style="margin-top:12px">ابدأ بالعَرَض، ثم صفِّ حسب الجزء أو الخطورة. انزع المراوح قبل أي فحص والبطارية موصولة.</p><div class="row"><a class="btn go" href="#sim-bench">تدرّب في ورشة الفحص</a></div>', 'sky') + band(table([{ l: 'الجزء' }, { l: 'العَرَض', nf: 1 }, { l: 'السبب المرجح', nf: 1 }, { l: 'الفحص أو الحل', nf: 1 }, { l: 'الخطورة' }], M.faults.map(f => [C.parts[f[0]].n, ...f.slice(1)]))),
  'guide-app': () => AppInfo.html(),
  'sim-fpv': () => FPV.html(),
  'build-fpv': () => FPV.build(),
  'sim-env': () => Env.html(),
  'sim-plan': () => Plan.html(),
  'sim-noise': () => Noise.html(),
  'sim-track': () => Tracks.html(),
  'sim-race': () => Net.html(),
  'sim-bench': () => Bench.html(),
  'sim-setup': () => Setup.html(),
  'sim-solder': () => Solder.html(),
  'guide-path': () => Learn.html(),
  'guide-class': () => Teach.html(),
  'sim-code': () => Code.html(),
  'sim-survey': () => Survey.html(),
  'sim-thermal': () => Thermal.html(),
  'sim-lines': () => Lines.html(),
  'guide-uses': () => Survey.uses(),
  'guide-terms': () => band('<h1>المصطلحات الهندسية</h1>', 'sky') + band(table([{ l: 'المصطلح', nf: 1 }, { l: 'بالعربية', nf: 1 }, { l: 'المعنى', nf: 1 }, { l: 'المجال' }], C.gloss)),
  'guide-log': () => Log.html(),
  'guide-safety': () => band('<h1>السلامة والقوانين</h1><p style="margin-top:12px">اقرأها قبل شراء القطع.</p>', 'sky') + band(`<h2>${M.law.t}</h2>${M.law.p.map(p => `<p style="margin-top:10px">${p}</p>`).join('')}<p class="cap">المصادر، بتاريخ ${M.DATE}: ${M.law.u.map(u => `<a href="${u[1]}" target="_blank" rel="noopener">${u[0]}</a>`).join('، ')}. هذه معلومات عامة وليست استشارة قانونية.</p>`, 'soft') + band(`<div class="theory" style="margin:0">${C.safety.map(s => `<div><h3>${s[0]}</h3><p>${s[1]}</p></div>`).join('')}</div>`),
  'guide-about': () => band('<h1>طريقة الحساب وحدودها</h1>', 'sky') + band(`<div class="theory" style="margin:0">${[['ما يُحسب', 'نقطة عمل المحرك مع المروحة من معادلة الجهد والعزم، وهبوط جهد البطارية، والحرارة المستقرة، ثم معادلات حركة الطائرة 60 مرة في الثانية مع الريح والسحب الهوائي. للجناح يُضاف الرفع والمقاومة المستحثة وانهيار الرفع.'], ['مصدر المعاملات', 'مقاومة المحرك وكتلته وحده الحراري تُقدَّر من حجم العضو الثابت وKV. معاملات الدفع للمروحة تُقدَّر من نسبة الخطوة إلى القطر وعدد الشفرات. ثم عُويرت على جداول اختبار منشورة لمحركات بين 2207 و4014، كما في الجدول أدناه.'], ['مقدار الخطأ', 'عند الخانق الكامل يقع الدفع ضمن 10% تقريبًا من المحركات المقاسة هنا. لمحرك آخر توقّع فرقًا حتى 20%، وعند الخانق الجزئي قد يزيد الفرق لأن المنظمات تختلف في استجابتها. قبل الشراء قارن بجدول الدفع المنشور للمحرك نفسه.'], ['ما لا يغطيه الآن', 'ديناميكا الجناح مبسطة: معامل رفع أقصى ثابت 1.2 ومقاومة طفيلية تقديرية، ولا تشمل حركة أسطح التحكم ولا اتزان مركز الثقل. وفي الهجينة يُفترض أن محرك الدفع الأمامي من نوع محركات الرفع نفسه. تعويض الدوران في الثنائية والخماسية يُفترض أنه يعمل ولا يُحاكى تفصيليًا.'], ['الريح والمؤثرات', 'الريح الجانبية تقلل القدرة المستحثة في المروحة أولًا، ثم يغلب سحب الهيكل والشفرات فيرتفع التيار. أقصى ميل 35°، وبعده تنجرف الطائرة. الهبّات عشوائية متصلة، وتضعف الريح ويزيد اضطرابها بين المباني. أثر التشويش وخطأ البوصلة وتلف الشفرات معادلات مبسطة تبيّن الاتجاه والمقدار التقريبي، ولم تُقس على طائرة حقيقية.'], ['محاكي FPV والكود', 'جسم صلب بست درجات حرية يُحسب 500 مرة في الثانية، مع تأخر المحركات وهبوط الجهد. يشمل الحلقة الدوامية عند الهبوط العمودي السريع بنموذج مبسط (نقص دفع حتى الثلث مع اهتزاز عشوائي)، ولا يشمل تشوه الهيكل. الصندوق الأسود يقدّر استجابة الخطوة من أوامر الرحلة وقياسها بالمربعات الصغرى، فتكون أدق كلما زادت الانعطافات. معدلات الدوران التي تعتاد عليها هنا تحتاج ضبطًا جديدًا في طائرتك الحقيقية.'], ['منطقة الطيران', 'مخطط المباني والنهر والشوارع مأخوذ من خرائط OpenStreetMap لمنطقة القشلة في بغداد (© OpenStreetMap contributors، رخصة ODbL). ارتفاع برج الساعة 23 m موثق، وبقية الارتفاعات والواجهات تقديرية. هذا نموذج للتدريب، ولا يعني أن الطيران هناك مسموح.'], ['حفظ البيانات', 'تصميمك وعلامات الإنجاز محفوظة في متصفحك على هذا الجهاز فقط، ولا تُرسل إلى أي خادم.']].map(s => `<div><h3>${s[0]}</h3><p>${s[1]}</p></div>`).join('')}</div>`) + band(`<h2>معايرة المحاكي على قياسات منشورة</h2><p style="margin-top:10px">مقارنة عند الخانق الكامل بالجهد نفسه. القياسات من المصانع أو المتاجر المذكورة. وقد استُعملت نفسها في ضبط المعاملات، فهي تبيّن جودة المطابقة لا اختبارًا مستقلًا.</p>${Survey.bench()}`, 'soft') };
for (const [k, t] of Object.entries(C.types)) P['types-' + k] = () => band(`<div class="ph"><div><h1>${t.n}</h1><span class="en">${t.en}</span><p>${t.k}</p><div class="row"><button class="btn go" data-fly="${k}">جرّبه في محاكي الطيران</button><button class="btn" data-frame="${k}">${t.w ? 'اختبر الجناح' : 'اختبر الهيكل'}</button><button class="btn" data-build="${k}">خطوات البناء</button></div></div>${Draw.icon(k).replaceAll('#3c464b', '#e8ecec').replaceAll('#23292c', '#e8ecec')}</div>`, 'sky') + band(`<div class="theory" style="margin:0">${t.t.map(x => `<div><h3>${x[0]}</h3><p>${x[1]}</p></div>`).join('')}<div><h3>موازنة العزم والتوجيه</h3><p>${t.bal}</p></div></div>${(t.eq || []).map(e => `<div class="eq"><bdi>${e[0]}</bdi><p>${e[1]}</p></div>`).join('')}${t.w ? `<h2 style="margin-top:36px">الأجزاء الظاهرة من الأعلى</h2><div class="viz" style="max-width:620px;margin-top:14px"><svg viewBox="-170 -130 340 270">${Draw.plane(Presets.make(k), 1)}</svg></div><p class="cap">${t.cap}</p>` : `<h2 style="margin-top:36px">ترتيب المحركات واتجاه دورانها</h2><div class="viz" style="max-width:520px;margin-top:14px"><svg viewBox="-170 -170 340 340">${Draw.drone(k, { R: 105, pr: { bi: 60, penta: 50, tri: 52, quad: 56, hexa: 46, octo: 36 }[k], light: 1, num: 1 })}</svg></div><p class="cap">${k === 'quad' ? 'الترقيم حسب Betaflight. المتحكمات الأخرى قد ترقّم المحركات بترتيب مختلف.' : 'الترقيم توضيحي. راجع ترتيب المحركات في برنامج متحكمك.' + (t.odd ? ' ' + t.odd : '')} السهم يبين اتجاه الدوران، والجزء البرتقالي في الوسط هو المقدمة.</p>`}`);
for (const [k, p] of Object.entries(C.parts)) P['part-' + k] = () => { const i = partIds.indexOf(k), nx = partIds[(i + 1) % partIds.length]; return band(`<div class="ph"><div><h1>${p.n}</h1><span class="en">${p.en}</span><p>${p.k}</p><div class="row"><button class="btn" data-j="theory">الجزء النظري</button><button class="btn go" data-j="simbox">الجزء العملي: المحاكي</button></div></div>${ic(k).replaceAll('#3c464b', '#cfd8da')}</div>`, 'sky')
  + band(`<h2>الشرح النظري</h2><div class="theory">${p.t.map(x => `<div><h3>${x[0]}</h3><p>${x[1]}</p></div>`).join('')}</div>${p.eq.map(e => `<div class="eq"><bdi>${e[0]}</bdi><p>${e[1]}</p></div>`).join('')}<h2 style="margin-top:36px">تفاصيل متقدمة</h2><div class="theory">${M.adv[k].map(x => `<div><h3>${x[0]}</h3><p>${x[1]}</p></div>`).join('')}</div>`).replace('<section', '<section id="theory"')
  + `<section class="band soft" id="simbox">${X}<div class="row" style="justify-content:space-between"><h2>${p.s}</h2>${FSB}</div><div class="sim"><div><div class="fld">${presetSel()}</div>${p.f.map(field).join('')}</div><div id="out"></div></div><div class="row" style="margin-top:24px"><a class="btn go" href="#sim-main">جرّب التصميم في محاكي الطيران</a><a class="btn" href="#part-${nx}">الجزء التالي: ${C.parts[nx].n}</a></div></section>` + (k === 'gps' ? Geo.html() : '') + band(`<h2>أعطال شائعة في هذا الجزء</h2><div class="theory">${M.faults.filter(f => f[0] === k).map(f => `<div><h3>${f[1]}</h3><p>${f[2]}. ${f[3]}.</p></div>`).join('')}</div><div class="row" style="margin-top:20px"><a class="btn" href="#guide-faults">كل الأعطال</a><a class="btn" href="#sim-bench">تدرّب على اكتشاف الأعطال</a></div>`); };
function presetSel() { return `<span><label for="preset">تصميم جاهز</label></span><select id="preset"><option value="">تصميمي الحالي</option>${Object.entries(Presets.list).map(([k, p]) => `<option value="${k}">${p.l}</option>`).join('')}</select>`; }
const done = store.get('done', {});
function chk(id, t) { return `<label class="chk"><input type="checkbox" id="c-${id}" data-c="${id}" ${done[id] ? 'checked' : ''}><span>${t}</span></label>`; }
function buildSteps() {
  const c = E.calc(D), S = C.steps(D, c, E), all = S.flatMap((s, i) => s[1].map((_, j) => `${D.type}-${i}-${j}`)), bad = c.checks.filter(k => k.lv === 'bad');
  $('#st').innerHTML = `${bad.length ? `<div class="big bad">في تصميمك ${bad.length === 1 ? 'خطأ واحد' : bad.length + ' أخطاء'} تمنع الطيران السليم: ${bad.map(b => b.t).join('، ')}. صحّحها قبل الشراء.</div>` : '<div class="big ok">تصميمك خالٍ من الأخطاء المانعة، ويمكنك البدء.</div>'}<p style="margin-top:14px">المنجز <b id="pc"></b></p><div class="bar"><i id="pb"></i></div><ol class="steps">${S.map((s, i) => `<li><div><h3>${s[0]}</h3>${s[1].map((x, j) => chk(`${D.type}-${i}-${j}`, x)).join('')}${s[2] ? `<p class="note">${C.warns[s[2]]}</p>` : ''}</div></li>`).join('')}</ol>`;
  prog = () => { const n = all.filter(a => done[a]).length; if ($('#pc')) { $('#pc').textContent = `${n} من ${all.length}`; $('#pb').style.width = n / all.length * 100 + '%'; } }; prog();
}
let prog = () => {}, page = '';
document.addEventListener('change', e => {
  const t = e.target; if (t.dataset.c) { done[t.dataset.c] = t.checked ? 1 : 0; store.set('done', done); prog(); }
  if (t.id === 'preset' && t.value) { load(t.value); const v = t.value; show(1); $('#preset').value = v; $('#preset').focus({ preventScroll: true }); }
});
function load(k) { recent = []; inv = {}; Object.assign(D, clean(Presets.make(k))); store.set('design', D); }
const own = { bi: 'bi', penta: 'penta', wing: 'wing', vtol: 'vtol', tri: 'tri', quad: 'free', hexa: 'hexa', octo: 'octo' };
/* أقسام البرنامج التي تحتاجها كل صفحة. في نسخة الموقع يولّد build.py عناوينها في CHUNK، وبدونه تكون كل الملفات محمّلة مسبقًا */
const FLY = ['world', 'geo', 'fly'], AIR = [...FLY, 'air'], NEED = { 'sim-main': FLY, 'sim-plan': FLY, 'sim-env': FLY, 'sim-fpv': AIR, 'build-fpv': AIR, 'sim-track': AIR, 'sim-code': AIR, 'sim-noise': AIR, 'sim-race': AIR, 'part-gps': ['world', 'geo'], 'sim-survey': ['survey'], 'guide-uses': ['survey'], 'guide-about': ['survey'], 'sim-thermal': ['thermal'], 'sim-lines': ['lines'], 'guide-log': ['log'], 'sim-solder': ['solder'], 'sim-bench': ['bench'], 'sim-setup': ['bench'], 'guide-path': ['learn'], 'guide-class': ['solder', 'learn'] };
const got = {}, part = g => got[g] ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = window.CHUNK[g]; s.async = false; s.onload = () => { got[g].ok = 1; ok(); }; s.onerror = () => { delete got[g]; s.remove(); no(); }; document.body.append(s); });
const lack = p => window.CHUNK ? (NEED[p] || []).filter(g => !got[g]?.ok) : [];
function fetchPage(p) {
  const l = MENU.flatMap(m => m.s).find(s => s[0] === p)?.[1] || '', here = () => page === p && $('#wait'); $('#app').innerHTML = band(`<h1>${l}</h1><p id="wait" role="status" style="margin-top:12px">جارٍ تحميل هذه الصفحة…</p>`, 'sky');
  Promise.all(lack(p).map(part)).then(() => { if (!here()) return; const f = document.activeElement === $('#app h1'); show(); arrive(f); dispatchEvent(new Event('uav-page')); }, () => { if (!here()) return; $('#wait').innerHTML = 'تعذّر تحميل هذه الصفحة. تحقق من اتصالك بالإنترنت، ثم أعد المحاولة. <button class="btn" style="margin-inline-start:8px">أعد المحاولة</button>'; $('#wait button').onclick = () => { show(); arrive(1); }; });
}
const once = { once: true }, jump = () => addEventListener('hashchange', () => setTimeout(() => { const g = () => $('#simbox')?.scrollIntoView(); $('#wait') ? addEventListener('uav-page', () => setTimeout(g), once) : g(); }), once);
/* الصفحات المزارة تُسجَّل لمسار التعلم حتى قبل تحميل قسمه */
const seen = p => { if (window.Learn) return Learn.seen(p); const s = store.get('learn', null) || {}, v = s.v && typeof s.v === 'object' ? s.v : {}; if (!v[p]) { v[p] = Date.now(); store.set('learn', { ...s, v }); } };
function show(keep) {
  inv = {}; const h = location.hash.slice(1); page = P[h] || h === 'sim-main' ? h : 'home'; listeners = []; prog = () => {}; for (const m of ['Flight', 'Geo', 'Survey', 'FPV', 'Code', 'Log', 'Tracks', 'Noise', 'Bench', 'Solder', 'Teach']) window[m]?.stop(); document.body.style.overflow = '';
  const late = lack(page).length; if (late) fetchPage(page); else $('#app').innerHTML = page === 'sim-main' ? Flight.html() : P[page]();
  $$('#nav a').forEach(a => a.getAttribute('href') === '#' + page ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); $$('#nav>div').forEach(x => { x.classList.remove('open'); const b = $('button', x); b.setAttribute('aria-expanded', 'false'); b.classList.toggle('on', !!$('[aria-current]', x)); }); $('#hd').classList.remove('menu'); $('#burger').setAttribute('aria-expanded', 'false');
  if (late) { scrollTo(0, 0); return; }
  if (page.startsWith('part-')) { const k = page.slice(5), run = () => { $('#out').innerHTML = Sims.S[k](D, E.calc(D)); }; listeners.push(run); run(); if (k === 'gps') Geo.bind(); }
  if (page === 'guide-app') AppInfo.bind();
  if (page === 'guide-log') Log.start();
  if (page === 'sim-fpv') FPV.start();
  if (page === 'build-fpv') FPV.bstart();
  if (page === 'sim-env') Env.start();
  if (page === 'sim-plan') Plan.start();
  if (page === 'sim-noise') Noise.start();
  if (page === 'sim-track') Tracks.start();
  if (page === 'sim-race') Net.start();
  if (page === 'sim-bench') Bench.start();
  if (page === 'sim-setup') Setup.start();
  if (page === 'sim-solder') Solder.start();
  if (page === 'guide-path') Learn.start();
  if (page === 'guide-class') Teach.start();
  seen(page);
  if (page === 'sim-fpv') Net.paint();
  if (page === 'sim-code') Code.start();
  if (page === 'sim-survey') Survey.start();
  if (page === 'sim-thermal') Thermal.start();
  if (page === 'sim-lines') Lines.start();
  if (page === 'build-steps') { listeners.push(buildSteps); buildSteps(); }
  if (page === 'build-wiring') { const r = () => { $('#wd').innerHTML = Draw.wiring(D, E.TYPES[D.type].n, E); }; listeners.push(r); r(); }
  if (page === 'build-preflight') $('#clr').onclick = () => { for (const k in done) if (k.startsWith('pre-')) delete done[k]; store.set('done', done); show(1); };
  if (page === 'sim-main') Flight.start();
  mark(1); if (!keep) scrollTo(0, 0);
}
/* تسلسل العناوين لقارئ الشاشة: لا يقفز مستوى عنوان أكثر من درجة واحدة */
function levels() { let p = 0; $$('#app h1,#app h2,#app h3').forEach(h => { if (h.closest('[hidden]')) return; const t = +h.tagName[1], l = Math.min(t, p + 1); p = l; if (l !== t) h.setAttribute('aria-level', l); else h.removeAttribute('aria-level'); }); }
/* عند الانتقال إلى صفحة ينتقل التركيز إلى عنوانها ويتغير عنوان التبويب */
const TT = document.title; function arrive(f) { const h = $('#app h1'); if (!h) return; document.title = page === 'home' ? TT : h.textContent.trim() + ' | ' + TT; if (f) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
/* عزل اتجاه الأرقام مع وحداتها داخل النص العربي، مثل 166 A و52°C */
const LAT = /[-−]?[A-Za-z0-9][A-Za-z0-9.,×=%°µΩ+\/ –-]*[A-Za-z0-9%°Ω²³]/g;
function isolate(root) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
  while (n = w.nextNode()) { const v = n.nodeValue; if (/\d/.test(v) && !v.includes('\u2066')) n.nodeValue = v.replace(LAT, m => /\d/.test(m) && /[^\d.,]/.test(m) ? '\u2066' + m + '\u2069' : m); }
}
const isoObs = new MutationObserver(l => { for (const m of l) for (const n of m.addedNodes) n.nodeType === 1 ? (isolate(n), n.matches('h1,h2,h3') || n.querySelector('h1,h2,h3') ? levels() : 0) : isolate(m.target); }); isoObs.observe($('#app'), { childList: true, subtree: true });
/* القائمة */
$('#nav').innerHTML = `<a href="#home">الرئيسية</a>` + MENU.map((m, i) => `<div><button aria-expanded="false" aria-controls="m${i}">${m.l}</button><div class="sub" id="m${i}">${m.s.map((s, j) => `<a href="#${s[0]}"><i>${j + 1}</i>${s[1]}</a>`).join('')}</div></div>`).join('');
document.addEventListener('click', e => {
  const t = e.target.closest('button,a'); const inNav = e.target.closest('#nav>div');
  shut(inNav);
  if (!t) return;
  if (inNav && t.matches('#nav>div>button')) t.setAttribute('aria-expanded', inNav.classList.toggle('open'));
  if (t.id === 'skip') arrive(1);
  if (t.id === 'burger') t.setAttribute('aria-expanded', $('#hd').classList.toggle('menu'));
  if (t.dataset.j && t.tagName === 'BUTTON') $('#' + t.dataset.j).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  if (t.dataset.j && t.tagName === 'A') jump();
  if (t.dataset.build || t.dataset.fly || t.dataset.frame) { const k = t.dataset.build || t.dataset.fly || t.dataset.frame; if (D.type !== k) load(own[k]); if (t.dataset.frame) jump(); location.hash = t.dataset.build ? 'build-steps' : t.dataset.frame ? 'part-frame' : 'sim-main'; }
  if (t.dataset.try) { const q = M.tech[t.dataset.try].d; if (q.preset) load(q.preset); if (q.set) { Object.assign(D, clean({ ...D, ...q.set })); store.set('design', D); } const go = q.go || 'sim-main'; if (go !== 'sim-main') jump(); location.hash = go; }
  if (t.dataset.fs != null) { (t.closest('#simbox') || $('#flight')).classList.add('fs'); document.body.style.overflow = 'hidden'; dispatchEvent(new Event('resize')); $('.fs>.x').focus(); }
  if (t.dataset.x != null) closeFs();
});
function closeFs() { const f = $('.fs'); if (!f) return; f.classList.remove('fs'); $('[data-fs]', f)?.focus({ preventScroll: true }); document.body.style.overflow = ''; dispatchEvent(new Event('resize')); }
addEventListener('keydown', e => { if (e.key !== 'Escape') return; closeFs(); const o = $('#nav>.open'); if (o) { const b = $('button', o); shut(); b.focus(); } else if ($('#hd').classList.contains('menu')) { $('#hd').classList.remove('menu'); $('#burger').setAttribute('aria-expanded', 'false'); $('#burger').focus(); } });
const shut = k => $$('#nav>div').forEach(x => { if (x !== k) { x.classList.remove('open'); $('button', x).setAttribute('aria-expanded', 'false'); } });
$('#nav').addEventListener('focusout', e => { if (e.relatedTarget && !e.relatedTarget.closest('#nav>.open')) shut(); });
addEventListener('hashchange', () => { show(); arrive(1); });
addEventListener('DOMContentLoaded', () => { show(); arrive(); });
return { show, reveal, put, get inv() { return inv; }, table, get D() { return D; }, field, FL, $, $$, esc, on: f => listeners.push(f), presetSel, FSB, X, band, store };
})();
