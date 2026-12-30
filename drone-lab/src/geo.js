/* الموقع الحقيقي من مستقبل الجهاز. الإحداثيات تبقى على الجهاز ولا تُرسل إلى أي جهة */
window.Geo = (() => {
let id = null, pts = [], t0 = 0;
const $ = s => document.querySelector(s), R = 111320;
const off = (p, o) => [(p.lon - o.lon) * R * Math.cos(o.lat * Math.PI / 180), (p.lat - o.lat) * R];
const home = () => { const h = App.store.get('home', null); return h && isFinite(h.lat) && isFinite(h.lon) ? { ...h, real: 1 } : { lat: World.O.lat, lon: World.O.lon, real: 0 }; };
const html = () => `<section class="band" id="geo"><h2>قراءة GPS الحقيقي من جهازك</h2><p style="margin-top:10px">شغّل المستقبل وضع الهاتف ثابتًا تحت السماء دقيقة، ثم قارن التشتت الحقيقي بتشتت المحاكي أعلاه. الإحداثيات تبقى على جهازك.</p><div class="row" style="margin-top:14px"><button class="btn go" id="gOn">تشغيل GPS</button><button class="btn" id="gHome" disabled>اعتماد الموقع نقطة إقلاع في المحاكي</button><button class="btn" id="gClr">حذف الموقع المحفوظ</button></div><p class="cap" id="gMsg" role="status"></p><div id="gOut"></div></section>`;
function show() {
  const n = pts.length; if (!n || !$('#gOut')) return; const p = pts[n - 1], m = { lat: pts.reduce((a, q) => a + q.lat, 0) / n, lon: pts.reduce((a, q) => a + q.lon, 0) / n }, o = pts.map(q => off(q, m)), sg = Math.sqrt(o.reduce((a, q) => a + q[0] ** 2 + q[1] ** 2, 0) / n / 2), mx = Math.max(5, ...o.map(q => Math.hypot(...q))), k = 95 / mx, nice = mx > 20 ? 10 * Math.round(mx / 20) : mx > 8 ? 5 : 2;
  $('#gOut').innerHTML = Sims.kp([[p.lat.toFixed(6), '°', 'خط العرض'], [p.lon.toFixed(6), '°', 'خط الطول'], [p.acc.toFixed(1), 'm', 'الدقة التي يعلنها الجهاز'], [p.alt == null ? '—' : p.alt.toFixed(0), 'm', 'الارتفاع'], [p.v == null ? '—' : p.v.toFixed(1), 'm/s', 'السرعة'], [sg.toFixed(2), 'm', 'التشتت المقاس (1σ)'], [n, '', 'عدد القراءات'], [(p.t / 1000).toFixed(0), 's', 'مدة القياس']]) + `<div class="viz" style="max-width:420px"><svg viewBox="-110 -110 220 220" direction="ltr" role="img" aria-label="تشتت قراءات الموقع الحقيقي">${[1, 2].map(i => `<circle r="${nice * i * k}" fill="none" stroke="#fff" stroke-opacity=".35"/><text x="3" y="${-nice * i * k + 13}" font-size="11" fill="#cfd8da">${nice * i} m</text>`).join('')}<path d="M-7 0H7M0-7V7" stroke="#5cc3ee" stroke-width="2.5"/>${o.map(q => `<circle cx="${(q[0] * k).toFixed(1)}" cy="${(-q[1] * k).toFixed(1)}" r="3" fill="#ff7a45" fill-opacity=".8"/>`).join('')}</svg></div><p class="cap">الشمال إلى الأعلى. المستقبل الداخلي للهاتف ينعّم القراءات، فقد يبدو التشتت أقل من الخطأ الحقيقي.</p>`;
}
function stop() { if (id != null) navigator.geolocation.clearWatch(id); id = null; }
function bind() {
  const msg = x => { const m = $('#gMsg'); if (m) m.textContent = x; }, h = home(); if (h.real) msg('توجد نقطة إقلاع محفوظة من موقعك على هذا الجهاز.');
  $('#gOn').onclick = () => {
    if (id != null) { stop(); $('#gOn').textContent = 'تشغيل GPS'; return msg('توقف القياس.'); }
    if (!navigator.geolocation) return msg('هذا المتصفح لا يدعم تحديد الموقع.');
    pts = []; t0 = Date.now(); msg('بانتظار إذن الموقع والتثبيت الأول…'); $('#gOn').textContent = 'إيقاف GPS';
    id = navigator.geolocation.watchPosition(g => { const q = g.coords; pts.push({ lat: q.latitude, lon: q.longitude, acc: q.accuracy, alt: q.altitude, v: q.speed, t: Date.now() - t0 }); if (pts.length > 300) pts.shift(); if ($('#gHome')) $('#gHome').disabled = false; msg(q.accuracy > 50 ? 'الدقة ضعيفة. اخرج إلى مكان مكشوف وفعّل الموقع الدقيق.' : 'القياس يعمل.'); show(); },
      e => { stop(); if ($('#gOn')) $('#gOn').textContent = 'تشغيل GPS'; msg(e.code === 1 ? 'المتصفح منع الوصول إلى الموقع. اسمح به من إعدادات الموقع. داخل نافذة Claude هذه الميزة محجوبة دائمًا، وتعمل من رابط الموقع المستقل.' : e.code === 3 ? 'انتهى الوقت دون تثبيت. اخرج إلى مكان مكشوف وأعد المحاولة.' : 'تعذر تحديد الموقع. تأكد من تشغيل خدمة الموقع في الجهاز.'); }, { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 });
  };
  $('#gHome').onclick = () => { const p = pts[pts.length - 1]; if (!p) return; App.store.set('home', { lat: p.lat, lon: p.lon }); msg('اعتُمد موقعك نقطة إقلاع في المحاكي، على هذا الجهاز فقط.'); };
  $('#gClr').onclick = () => { App.store.set('home', null); msg('حُذف الموقع المحفوظ، وعاد المحاكي إلى حديقة القشلة في بغداد.'); };
}
/* إحداثيات الطائرة في المحاكي: الموقع الحقيقي لحديقة القشلة في بغداد، أو نقطة إقلاع المستخدم المحفوظة */
const at = (x, z) => { const h = home(), [e, n] = World.toEN(x, z); return { lat: h.lat + n / R, lon: h.lon + e / (R * Math.cos(h.lat * Math.PI / 180)), real: h.real }; };
/* خريطة الملاحة: طبقة ثابتة للمدينة تُعاد فقط عند تغير المقياس، وطبقة متحركة للطائرة */
function map(el, s, trail) {
  const want = Math.max(130, Math.hypot(s.x, s.z) * 1.12, ...trail.map(p => Math.hypot(p[0], p[1]))), far = [130, 190, 270, 380, 540, 800].find(v => v >= want) || 800, k = 145 / far, X = x => (x * k).toFixed(1), Y = z => (z * k).toFixed(1), stp = far > 500 ? 200 : far > 250 ? 100 : 50, key = far + ':' + Math.min(26, Math.floor(s.y));
  if (!el.querySelector('.dy')) el.innerHTML = `<svg viewBox="-155 -155 310 310" direction="ltr" role="img" aria-label="خريطة موقع الطائرة ونقطة الإقلاع فوق بغداد القديمة"><g class="bg"></g><g class="dy"></g></svg>`;
  const bg = el.querySelector('.bg'); if (bg.dataset.k !== key) { bg.dataset.k = key; let g = World.svg(k, s.y); for (let r = stp; r < far; r += stp) g += `<circle r="${r * k}" fill="none" stroke="#fff" stroke-opacity=".3"/><text x="4" y="${-r * k + 13}" font-size="11" fill="#fff">${r} m</text>`; bg.innerHTML = g + `<g transform="translate(-134 -134) rotate(${World.north.toFixed(1)})"><circle r="15" fill="#15191b" fill-opacity=".75"/><path d="M0-12 5 3 0 0-5 3Z" fill="#ff7a45"/><text y="12" text-anchor="middle" font-size="9" font-weight="700" fill="#fff">N</text></g>`; }
  let g = ''; if (trail.length > 1) g += `<polyline points="${trail.map(p => X(p[0]) + ',' + Y(p[1])).join(' ')}" fill="none" stroke="#ffb38f" stroke-width="2.5"/>`;
  if (Engine.plan) { const w = Engine.plan.w; g += `<circle r="${Engine.plan.r * k}" fill="none" stroke="#ffd166" stroke-dasharray="7 5"/><polyline points="${w.map(p => X(p[0]) + ',' + Y(p[2])).join(' ')}" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.6"/>` + w.map((p, i) => `<circle cx="${X(p[0])}" cy="${Y(p[2])}" r="4" fill="${s.mode === 'mission' && i === s.wp ? '#ff5a1f' : '#15191b'}" stroke="#fff"/>`).join(''); }
  if (s.mode === 'rth') g += `<line x1="${X(s.x)}" y1="${Y(s.z)}" x2="0" y2="0" stroke="#6fd69a" stroke-width="2.5" stroke-dasharray="6 5"/>`;
  el.querySelector('.dy').innerHTML = g + `<circle r="6" fill="#ff5a1f" stroke="#fff" stroke-width="2"/><g transform="translate(${X(s.x)} ${Y(s.z)}) rotate(${(180 - s.yaw * 180 / Math.PI).toFixed(0)})"><path d="M0-12 8 9 0 4-8 9Z" fill="#5cc3ee" stroke="#fff" stroke-width="1.6"/></g>`;
}
return { html, bind, stop, at, map, home };
})();
