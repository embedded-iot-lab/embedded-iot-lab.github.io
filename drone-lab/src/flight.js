/* المحاكي الرئيسي: مشهد ثلاثي الأبعاد وتحكم وقياسات. الفيزياء في engine.js */
window.Flight = (() => {
const E = Engine, { f0, f1, f2, clamp } = E, { $, $$, band } = App, THREE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
const GR = [['الهيكل والحمولة', ['span', 'chord', 'wb', 'mat', 'armW', 'armT', 'payload']], ['المحرك والمروحة', ['mcode', 'kv', 'pd', 'pp', 'pb']], ['البطارية ومنظم السرعة', ['cells', 'mah', 'c', 'chem', 'escA', 'escP', 'awg', 'conn']], ['متحكم الطيران ومنفذ USB', ['fc', 'usb', 'cable', 'usbOn']], ['وحدة GPS والملاحة', ['gps', 'gmod', 'sky', 'gpsReq']], ['المرسل والمستقبل', [ 'tx', 'rx', 'txmw', 'env']], ['الكاميرا والبث', ['vtx']]];
let s, c, raf = 0, T, sound = 1, speed = 1, cam = 0, ac, osc, gain, nlog = 0, last = 0, libP;
const inp = { x: 0, y: 0, yaw: 0, up: 0 }, keys = {};
const MODE = { off: 'المحركات متوقفة', armed: 'مسلّحة على الأرض', takeoff: 'إقلاع', hover: 'تحويق، تحكم يدوي', mission: 'مهمة آلية', rth: 'عودة إلى نقطة الإقلاع', land: 'هبوط', crash: 'تحطم' }, CAM = ['كاميرا متابعة', 'كاميرا من الأعلى', 'كاميرا الطيار الأرضي'];
const html = () => band('<h1>محاكي الطيران الرئيسي</h1><p style="margin-top:10px">أدخل كل أجزاء طائرتك، راجع نتيجة الفحص، ثم أقلع. الأخطاء هنا لها نتائج: محرك يحترق أو بطارية تنهار أو اصطدام بمبنى. منطقة الطيران نموذج لبغداد القديمة: القشلة وشارع المتنبي وجسر الشهداء والمدرسة المستنصرية.</p>', 'sky') + band(`
<div class="row" style="justify-content:space-between"><div class="fld" style="flex:1 1 260px;max-width:420px;margin:0">${App.presetSel()}</div><div style="flex:1 1 200px;max-width:320px" class="tyf">${App.field('type')}</div><div class="row"><button class="btn" id="snd" aria-pressed="true">الصوت</button>${App.FSB}</div></div>${Plan.note()}
<div class="main"><div><div id="flight">${App.X}<div id="view"><div class="hud"><div class="tl" id="h1"></div><div class="tr" id="h2"></div><div id="msg" role="status"></div><div class="stick" id="sL" data-l="الارتفاع والدوران"><i></i></div><div class="stick" id="sR" data-l="الحركة الأفقية"><i></i></div></div></div>
<div class="cmd">${[['mission', 'رحلة آلية كاملة', 'go'], ['takeoff', 'إقلاع'], ['hover', App.D.type === 'wing' ? 'تحكم يدوي' : 'تحويق'], ['land', 'هبوط'], ['rth', 'عودة إلى نقطة الإقلاع'], ['cut', 'قطع إشارة المرسل'], ['gps', 'قطع إشارة GPS'], ['fail', 'إيقاف محرك', 'danger'], ['reset', 'رحلة جديدة'], ['speed', 'السرعة ×1'], ['cam', CAM[0]]].map(b => `<button class="btn ${b[2] || ''}" data-cmd="${b[0]}">${b[1]}</button>`).join('')}</div></div>${Quality.html()}
<div id="gsum" role="status"></div><h2 style="margin-top:24px">خريطة الملاحة GPS</h2><div class="nav2"><div class="viz" id="map"></div><div class="kp" id="nav3" style="margin:0"></div></div><p class="cap" id="hm"></p><h2 style="margin-top:24px">القياسات</h2><div class="kp" id="tel"></div><p class="cap">لوحة المفاتيح: W وS للارتفاع، A وD للدوران، والأسهم للحركة الأفقية. حجم الطائرة مكبّر للعرض.${App.D.type === 'wing' ? ' في الجناح الثابت: اسحب العصا اليمنى إلى الأسفل لإبطاء الطائرة ومشاهدة انهيار الرفع.' : App.D.type === 'vtol' ? ' الرحلة الآلية تنتقل إلى الطيران بالجناح، والتحكم اليدوي يكون بمحركات الرفع.' : ''}</p>
<h2 style="margin-top:28px">سجل الرحلة</h2><ol id="log"></ol></div>
<div><h2>قطع الطائرة</h2><div style="margin-top:10px">${GR.map((g, i) => `<details class="g" ${i === 1 ? 'open' : ''}><summary>${g[0]}</summary>${g[1].map(App.field).join('')}</details>`).join('')}<div style="border-top:1px solid var(--line);padding-top:14px">${App.field('rth')}${App.field('wind')}${App.field('gust')}</div><details class="g"><summary>المؤثرات والتشويش</summary>${['wdir', 'atmp', 'rfi', 'gpsi', 'mag', 'vis', 'dmg'].map(App.field).join('')}</details><details class="g"><summary>وسائل تجاوز المؤثرات</summary>${['aFlow', 'aMast', 'aDiv', 'aRpm'].map(App.field).join('')}</details><p class="cap"><a href="#sim-env">أثر كل مؤثر على كل جزء بالأرقام</a></p></div></div></div>`)
 + band('<h2>نتيجة فحص التصميم</h2><div id="chk"></div>', 'soft');
/* المشهد */
function lib() { return libP ||= window.THREE ? Promise.resolve() : new Promise((r, j) => { const e = document.createElement('script'); e.src = THREE_URL; e.onload = r; e.onerror = () => { const v = document.createElement('script'); v.src = 'vendor/three.min.js'; v.onload = r; v.onerror = () => { libP = null; j(); }; document.head.append(v); }; document.head.append(e); }); }
function scene() {
  const H = THREE, v = $('#view'), r = new H.WebGLRenderer({ antialias: true, powerPreference: 'low-power' }); r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.shadowMap.enabled = true; r.shadowMap.type = H.PCFSoftShadowMap; v.prepend(r.domElement);
  const sc = new H.Scene(), sky = 0x9fd0e6; sc.background = new H.Color(sky); sc.fog = new H.Fog(sky, 180, 780);
  sc.add(new H.HemisphereLight(0xdff2ff, 0xb59a6a, .62)); const sun = new H.DirectionalLight(0xfff1d6, .62); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, far: 240 }); sc.add(sun, sun.target);
  const M = (col, o) => new H.MeshLambertMaterial({ color: col, ...o }), add = (g, m, x, y, z, sh = 1) => { const q = new H.Mesh(g, m); q.position.set(x, y, z); q.castShadow = !!sh; q.receiveShadow = true; sc.add(q); return q; };
  World.build(H, sc, { shadow: 1 });
  if (App.D.type === 'wing') { const strip = (w, d, x, z, col, y) => { const q = add(new H.PlaneGeometry(w, d), M(col), x, y, z, 0); q.rotation.x = -Math.PI / 2; }; strip(9, 146, 0, -58, 0x8b8f86, .1); for (let i = 0; i < 11; i++) strip(.5, 6, 0, 4 - i * 12.5, 0xffffff, .13); }
  const pad = document.createElement('canvas'); pad.width = pad.height = 256; const x = pad.getContext('2d'); x.fillStyle = '#ff5a1f'; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 12; x.beginPath(); x.arc(128, 128, 106, 0, 7); x.stroke(); x.fillStyle = '#fff'; x.fillRect(76, 66, 24, 124); x.fillRect(156, 66, 24, 124); x.fillRect(90, 116, 76, 24);
  const pd = add(new H.CircleGeometry(3.4, 48), new H.MeshLambertMaterial({ map: new H.CanvasTexture(pad), transparent: true }), 0, .16, 0, 0); pd.rotation.x = -Math.PI / 2; pd.rotation.z = Math.PI;
  /* خطوط تتحرك مع الريح فتُظهر اتجاهها وسرعتها */
  const wi = new H.InstancedMesh(new H.BoxGeometry(.05, .05, 1), new H.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55, depthWrite: false }), 46), wp = Array.from({ length: 46 }, () => [(Math.random() - .5) * 60, Math.random() * 18 - 4, (Math.random() - .5) * 60]); wi.frustumCulled = false; sc.add(wi);
  const cm = new H.PerspectiveCamera(56, 1, .4, 1300); cm.position.set(-5, 4, -9);
  const trail = new H.Line(new H.BufferGeometry(), new H.LineBasicMaterial({ color: 0xff5a1f })); trail.frustumCulled = false; sc.add(trail);
  T = { r, sc, cm, wi, wp, sun, trail, tp: [], ro: new ResizeObserver(size) }; T.ro.observe(v); model(); size(); Quality.init(r, size, sun);
}
/* الضباب والغبار حسب مدى الرؤية */
function haze(sc) { const v = +App.D.vis, c = v >= 5000 ? 0x9fd0e6 : v === 50 ? 0xc9cfd1 : v === 200 ? 0xc99a5b : 0xd9c39a; sc.background.set(c); sc.fog.color.set(c); sc.fog.near = v >= 5000 ? 180 : v * .1; sc.fog.far = v >= 5000 ? 780 : v; }
function windDraw(dt) {
  const w = T.wi, a = [s.wx || 0, s.wz || 0], v = Math.hypot(...a), H = THREE, m = new H.Matrix4(), q = new H.Quaternion().setFromAxisAngle(new H.Vector3(0, 1, 0), Math.atan2(a[0], a[1])), L = clamp(v * .28, .1, 5); w.visible = v > .8;
  T.wp.forEach((p, i) => { p[0] += a[0] * dt; p[2] += a[1] * dt; for (const k of [0, 2]) { const o = (k ? s.z : s.x); if (p[k] - o > 32) p[k] -= 64; else if (p[k] - o < -32) p[k] += 64; } m.compose(new H.Vector3(p[0], Math.max(.6, s.y + p[1]), p[2]), q, new H.Vector3(1, 1, L)); w.setMatrixAt(i, m); }); w.instanceMatrix.needsUpdate = true;
}
function size() { if (!T) return; const v = $('#view'); if (!v) return; T.r.setSize(v.clientWidth, v.clientHeight, false); T.cm.aspect = v.clientWidth / v.clientHeight; T.cm.fov = T.cm.aspect < 1 ? 68 : 56; T.cm.updateProjectionMatrix(); }
function model() {
  if (!T) return; const H = THREE, d = App.D, g = new H.Group(); if (T.g) T.sc.remove(T.g);
  if (d.type === 'wing') { plane3(g, d); T.sc.add(g); T.g = g; return; }
  const vt = d.type === 'vtol', R = 1.35, k = vt ? 4.4 / d.span : R / (d.wb / 2), M = (col, o) => new H.MeshPhongMaterial({ color: col, shininess: 40, ...o }), carb = M(0x23292c), add = (geo, m, x, y, z, p = g) => { const q = new H.Mesh(geo, m); q.position.set(x, y, z); q.castShadow = true; p.add(q); return q; };
  add(new H.BoxGeometry(.72, .1, 1.05), carb, 0, .5, 0); add(new H.BoxGeometry(.6, .06, .9), carb, 0, .78, 0); add(new H.BoxGeometry(.42, .16, .42), M(0x0b6e53), 0, .62, 0); add(new H.BoxGeometry(.4, .26, .8), M(0xe0b13a), 0, .95, -.05); add(new H.BoxGeometry(.44, .28, .12), carb, 0, .95, -.05);
  if (d.vtx !== 'none') { add(new H.BoxGeometry(.3, .3, .26), M(0xff5a1f), 0, .62, .6); add(new H.CylinderGeometry(.1, .1, .1, 20), M(0x0c1a22), 0, .62, .75).rotation.x = Math.PI / 2; }
  if (d.gps !== 'none') { add(new H.CylinderGeometry(.02, .02, .4, 6), carb, 0, 1, -.52); add(new H.CylinderGeometry(.16, .16, .07, 20), M(0xf1f1ee), 0, 1.22, -.52); }
  add(new H.CylinderGeometry(.015, .015, .7, 5), carb, .2, .9, -.55).rotation.x = -.6; if (+d.payload) add(new H.BoxGeometry(.4, .24, .4), M(0x8c989c), 0, .32, 0);
  if (vt) { while (g.children.length) g.remove(g.children[0]); plane3(g, d); }
  const pr = clamp(d.pd * 25.4 / 2 * k, .2, 1.6), props = vt ? T.props : [], Q = vt ? d.wb * k * .36 / .7071 : R;
  Draw.ANG[vt ? 'quad' : d.type].forEach((a, i) => { const [x, y] = Draw.pos(a, Q), z = -y, aw = clamp(d.armW * k * 1.3, .1, .3), ar = add(new H.BoxGeometry(aw, .1, R), carb, x / 2, .5, z / 2); ar.rotation.y = Math.atan2(x, z); if (vt) { ar.position.set(x, .62, z / 2); ar.rotation.y = 0; ar.scale.set(1, 1, Math.abs(z) / R); } const cw = Draw.NUM[vt ? 'quad' : d.type]?.[a]?.[1] ?? +(i % 2 === 0); add(new H.CylinderGeometry(.15, .15, .2, 20), M(0x9aa5a8), x, .64, z); add(new H.CylinderGeometry(.03, .05, .5, 6), carb, x, .25, z);
    const p = new H.Group(); p.position.set(x, .78, z); const col = c?.gap < 0 ? 0xd01818 : cw ? 0xff6a2f : 0x35aee0; for (let b = 0; b < d.pb; b++) { const q = new H.Mesh(new H.BoxGeometry(pr, .02, pr * .16), M(col)); q.geometry.translate(pr / 2, 0, 0); q.rotation.y = b * 2 * Math.PI / d.pb; q.rotation.x = .12; p.add(q); } const dc = new H.Mesh(new H.CircleGeometry(pr, 40), new H.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, side: H.DoubleSide, depthWrite: false })); dc.rotation.x = -Math.PI / 2; p.add(dc); g.add(p); props.push({ p, dc, dir: cw ? -1 : 1 }); });
  g.rotation.order = 'YXZ'; T.sc.add(g); T.g = g; T.props = props;
}
/* بدن وجناح: الذيل خلفًا ومحور Z إلى الأمام */
function plane3(g, d) {
  const H = THREE, vt = d.type === 'vtol', k = 4.4 / d.span, b = 4.4, h = clamp(d.chord * k, .35, 1.4), L = Math.max(2.4, h * 3.6), M = col => new H.MeshPhongMaterial({ color: col, shininess: 35 }), wh = M(0xf2efe6), or = M(0xff6a2f), dk = M(0x23292c), add = (geo, m, x, y, z, rx = 0) => { const q = new H.Mesh(geo, m); q.position.set(x, y, z); q.rotation.x = rx; q.castShadow = true; g.add(q); return q; }, X = Math.PI / 2;
  add(new H.CylinderGeometry(.24, .1, L * .75, 18), wh, 0, .6, -L * .16, X); add(new H.SphereGeometry(.24, 18, 12), wh, 0, .6, L * .215).scale.z = 1.9; add(new H.BoxGeometry(.26, .16, .5), dk, 0, .8, L * .1);
  const pan = (w, c, x, y, z, m, t = .07) => { const q = add(new H.CylinderGeometry(c / 2, c / 2, w, 20), m, x, y, z); q.rotation.z = X; q.scale.x = t / c; return q; };
  pan(b, h, 0, .78, .1, or); pan(.5, h * 1.02, -b / 2 + .25, .785, .1, wh, .075); pan(.5, h * 1.02, b / 2 - .25, .785, .1, wh, .075); pan(1.5, h * .55, 0, .66, -L * .5, or, .05);
  const f = add(new H.CylinderGeometry(h * .32, h * .32, .7, 20), wh, 0, 1, -L * .5); f.scale.x = .12;
  if (d.vtx !== 'none') add(new H.SphereGeometry(.11, 14, 10), dk, 0, .36, L * .16);
  if (!vt) for (const [x, z] of [[-.4, .3], [.4, .3], [0, -L * .45]]) { const r = z > 0 ? .15 : .08; add(new H.CylinderGeometry(r, r, .07, 18), dk, x, r, z).rotation.z = X; add(new H.CylinderGeometry(.02, .02, .45, 6), dk, x * .75, z > 0 ? .36 : .3, z).rotation.z = x * .9; }
  else for (const x of [-.35, .35]) add(new H.BoxGeometry(.05, .05, 1.3), dk, x, .12, 0), add(new H.BoxGeometry(.04, .4, .04), dk, x, .32, 0);
  const pr = clamp(d.pd * 25.4 / 2 * k, .25, 1.1), p = new H.Group(); p.position.set(0, .6, vt ? -L * .56 : L * .43);
  if (vt) { add(new H.CylinderGeometry(.09, .09, .22, 14), dk, 0, .6, -L * .53, X); }
  for (let i = 0; i < d.pb; i++) { const q = new H.Mesh(new H.BoxGeometry(pr, .1, .025), dk); q.geometry.translate(pr / 2, 0, 0); q.rotation.z = i * 2 * Math.PI / d.pb; p.add(q); } const dc = new H.Mesh(new H.CircleGeometry(pr, 36), new H.MeshBasicMaterial({ color: 0x35aee0, transparent: true, opacity: 0, side: H.DoubleSide, depthWrite: false })); p.add(dc); g.add(p); T.props = [{ p, dc, dir: 1, push: 1 }]; g.rotation.order = 'YXZ';
}
function draw(dt) {
  if (!T) return; const g = T.g, sp = s.rpm > 0;
  g.position.set(s.x, s.y, s.z); const S = Math.sin(s.yaw), C = Math.cos(s.yaw), fw = s.ax * S + s.az * C, rt = s.ax * C - s.az * S;
  const W = App.D.type === 'wing' || s.fw;
  if (s.mode === 'crash') { g.rotation.z += (2.4 - g.rotation.z) * Math.min(1, dt * 3); g.position.y = s.y + .35; } else if (W) g.rotation.set(-(s.gam || 0) - (s.y > 0 ? .05 + (s.stl ? .2 : 0) : 0), s.yaw, -(s.bank || 0)); else g.rotation.set(Math.atan2(fw, 9.81), s.yaw, -Math.atan2(rt, 9.81));
  T.props.forEach((q, i) => { const run = sp && (App.D.type === 'vtol' ? q.push ? !!s.fw : !s.fw || !!s.lift : !(s.fail && i === 0)); if (run) q.p.rotation[q.push ? 'z' : 'y'] += q.dir * Math.min(1.1, s.rpm * dt * .02); q.dc.material.opacity += ((run ? .28 : 0) - q.dc.material.opacity) * .1; });
  const sm = 1 - Math.exp(-dt * 3.2), H = THREE, tgt = new H.Vector3(s.x, s.y + .8, s.z), a = T.cm.aspect < 1 ? 1.25 : 1, pos = cam === 0 ? new H.Vector3(s.x - S * 8 * a, s.y + 3.4 * a, s.z - C * 8 * a) : cam === 1 ? new H.Vector3(s.x - .1, s.y + 42, s.z - 12) : new H.Vector3(-3, 1.8, -10);
  T.cm.position.lerp(pos, cam === 2 ? 1 : sm); T.look = (T.look || tgt.clone()).lerp(tgt, cam === 2 ? sm * 3 > 1 ? 1 : sm * 3 : 1); T.cm.lookAt(T.look);
  T.sun.position.set(s.x - 45, 90, s.z - 35); T.sun.target.position.set(s.x, 0, s.z);
  if (s.y > .3 && s.mode !== 'crash') { const l = T.tp[T.tp.length - 1]; if (!l || l.distanceTo(tgt) > (W ? 2 : .8)) { T.tp.push(tgt.clone()); if (T.tp.length > 900) T.tp.shift(); T.trail.geometry.dispose(); T.trail.geometry = new H.BufferGeometry().setFromPoints(T.tp); } }
  windDraw(dt * speed); haze(T.sc);
  T.r.render(T.sc, T.cm);
}
/* الصوت */
function audio() { if (ac || !sound) return; try { ac = new (window.AudioContext || webkitAudioContext)(); osc = ac.createOscillator(); osc.type = 'sawtooth'; const lp = ac.createBiquadFilter(); lp.frequency.value = 900; gain = ac.createGain(); gain.gain.value = 0; osc.connect(lp).connect(gain).connect(ac.destination); osc.start(); } catch { ac = null; } }
function beep(f, t = .12) { if (!ac || !sound) return; const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.12, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + t); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + t); }
/* العرض الرقمي */
let hudT = 0, tr2 = [];
const modeName = () => App.D.type === 'wing' ? { ...MODE, armed: 'مسلّحة على المدرج', hover: 'طيران مستوٍ، تحكم يدوي', land: s.ph === 'ip' ? 'نمط الاقتراب' : 'هبوط' }[s.mode] : s.fw ? MODE[s.mode] + ' بالجناح' : MODE[s.mode];
function hud() {
  const d = App.D, dist = Math.hypot(s.x, s.z), left = d.mah * Math.max(0, s.soc - .2) / 1000 * 60 / Math.max(s.I, .1), cell = s.V / d.cells;
  $('#h1').innerHTML = `<b>${f1(s.y)} m</b> ALT<br><b>${f1(Math.hypot(s.vx, s.vz))} m/s</b> SPD<br><b>${f0(dist)} m</b> HOME`;
  $('#h2').innerHTML = `<b>${modeName()}</b><br>البطارية <b><bdi>${f0(s.soc * 100)}%</bdi></b><br>GPS <b>${d.gps === 'none' ? 'غير مركّب' : s.gcut ? 'مفقود' : s.fix ? `<bdi>${s.sat}</bdi> قمرًا` : `يبحث <bdi>${s.sat}</bdi>`}</b><br>الإشارة <b>${s.cut ? 'مقطوعة' : !c.link.bound ? 'لا اقتران' : `<bdi>${f0(E.link(d, Math.hypot(dist, s.y) || 1).margin)} dB</bdi>`}</b>`;
  $('#tel').innerHTML = Sims.kp([[f1(s.V), 'V', 'جهد البطارية'], [f2(cell), 'V', 'جهد الخلية'], [f1(s.I), 'A', 'التيار الكلي'], [f0(s.mah), 'mAh', 'المستهلك'], [f0(Math.pow(s.u, 1.25) * 100), '%', 'الخانق'], [f0(s.rpm), 'RPM', 'سرعة المحرك'], [f0(s.Tm), '°C', 'حرارة المحرك'], [f0(s.Te), '°C', 'حرارة منظم السرعة'], [s.I > 1 ? f1(left) : '—', 'min', 'الزمن المتبقي حتى 20%'], [f1(Math.hypot(s.wx || 0, s.wz || 0)), 'm/s', 'الريح عند الطائرة'], [f0(s.y > .1 ? s.tilt || 0 : 0), '°', 'ميل الطائرة لمقاومة الريح'], [f1(s.y > .1 ? s.vibr || 0 : 0), 'g', 'اهتزاز الهيكل'], [f0(s.maxAlt), 'm', 'أعلى ارتفاع']]).replace(/^<div class="kp">|<\/div>$/g, '');
  const L0 = tr2[tr2.length - 1]; if (s.y > .3 && (!L0 || Math.hypot(L0[0] - s.x, L0[1] - s.z) > 3)) { tr2.push([s.x, s.z]); if (tr2.length > 400) tr2.shift(); }
  const ll = Geo.at(s.x, s.z), ok = s.fix && !s.gcut; Geo.map($('#map'), s, tr2); $('#nav3').innerHTML = Sims.kp([[ok ? ll.lat.toFixed(6) : '—', '°', 'خط العرض'], [ok ? ll.lon.toFixed(6) : '—', '°', 'خط الطول'], [s.sat, '', 'الأقمار الملتقطة'], [ok ? f2(c.gps.hdop) : '—', '', 'HDOP'], [ok ? (c.gps.sigma < .3 ? f1(c.gps.sigma * 100) : f1(c.gps.sigma)) : '—', c.gps.sigma < .3 ? 'cm' : 'm', 'خطأ الموقع (1σ)'], [f0(dist), 'm', 'البعد عن نقطة الإقلاع']]).slice(16, -6);
  const hm = ll.real ? 'نقطة الإقلاع من موقعك الحقيقي المحفوظ على هذا الجهاز.' : 'نقطة الإقلاع في حديقة القشلة ببغداد. المباني الحمراء أعلى من الطائرة. بيانات الخريطة: © OpenStreetMap contributors (ODbL)، وارتفاعات المباني تقديرية ما عدا برج الساعة.'; if ($('#hm').textContent !== hm) $('#hm').textContent = hm;
  $('[data-cmd=gps]').setAttribute('aria-pressed', !!s.gcut); $('[data-cmd=gps]').textContent = s.gcut ? 'إعادة إشارة GPS' : 'قطع إشارة GPS';
  if (s.log.length !== nlog) { s.log.forEach(l => { if (/^رُفض/.test(l.x) && !l.k) { l.k = 1; const q = App.reveal(); if (q.length) l.x += `. التصحيح: ${q.join('، ')}`; } }); for (let i = Math.max(0, nlog); i < s.log.length; i++) beep({ ok: 880, warn: 520, bad: 200 }[s.log[i].lv], s.log[i].lv === 'bad' ? .5 : .12); nlog = s.log.length; $('#log').innerHTML = s.log.slice().reverse().map(l => `<li><bdi>${f1(l.t)} s</bdi><span class="${l.lv === 'ok' ? '' : l.lv}">${l.x}</span></li>`).join('') || '<li><span></span>لا توجد أحداث بعد</li>'; }
  const L = s.log[s.log.length - 1]; $('#msg').textContent = L ? L.x : 'اضغط «رحلة آلية كاملة» أو «إقلاع» للبدء'; $('[data-cmd=cut]').setAttribute('aria-pressed', !!s.cut); $('[data-cmd=cut]').textContent = s.cut ? 'إعادة إشارة المرسل' : 'قطع إشارة المرسل';
}
function loop(t) {
  raf = requestAnimationFrame(loop); const raw = (t - last) / 1000, dt = Math.min(.05, raw || .016); last = t; if (T) Quality.tick(raw);
  const K = (a, b) => (keys[a] ? 1 : 0) - (keys[b] ? 1 : 0), q = { up: inp.up || K('KeyW', 'KeyS'), yaw: inp.yaw || K('KeyD', 'KeyA'), x: inp.x || K('ArrowRight', 'ArrowLeft'), y: inp.y || K('ArrowUp', 'ArrowDown') };
  const n = Math.max(1, Math.ceil(dt * speed / .017)); for (let i = 0; i < n; i++) E.step(s, App.D, c, dt * speed / n, q);
  draw(dt); if (t - hudT > 120) { hudT = t; hud(); }
  if (ac) { gain.gain.setTargetAtTime(sound && s.rpm > 50 ? .035 + .03 * s.u : 0, ac.currentTime, .06); osc.frequency.setTargetAtTime(clamp(s.rpm / 60 * App.D.pb, 40, 900), ac.currentTime, .06); }
}
function stick(id, fx) {
  const el = $(id), k = $('i', el); let pid = null; const set = (x, y) => { k.style.transform = `translate(${x * 40}px,${y * 40}px)`; fx(x, -y); };
  const mv = e => { if (e.pointerId !== pid) return; const r = el.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 42, y = (e.clientY - r.top - r.height / 2) / 42; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } set(Math.abs(x) < .12 ? 0 : x, Math.abs(y) < .12 ? 0 : y); };
  el.onpointerdown = e => { e.preventDefault(); pid = e.pointerId; el.setPointerCapture(pid); mv(e); if (s.mode === 'mission' || s.mode === 'rth') E.command(s, App.D, c, 'hover'); }; el.onpointermove = mv; el.onpointerup = el.onpointercancel = () => { pid = null; set(0, 0); };
}
function fresh() { const g = s && s.fix && !s.gcut && s.cfg === JSON.stringify(c.gps) ? s : null; s = E.newFlight(); s.cfg = JSON.stringify(c.gps); tr2 = []; if (g) { s.fix = 1; s.gt = g.gt; s.sat = g.sat; s.hx = g.hx; s.hz = g.hz; } if (App.D.type === 'wing') s.yaw = Math.PI; nlog = -1; if (T) { T.tp = []; T.trail.geometry.dispose(); T.trail.geometry = new THREE.BufferGeometry(); T.g.rotation.set(0, 0, 0); T.look = null; } }
function check() { const o = { bad: 0, warn: 1, ok: 2 }, k = [...c.checks].sort((a, b) => o[a.lv] - o[b.lv]), g = c.w, nm = { frame: 'الهيكل', motors: 'المحركات', props: 'المراوح', esc: 'منظمات السرعة', battery: 'البطارية', avionics: 'الإلكترونيات والأسلاك', payload: 'الحمولة' };
  $('#chk').innerHTML = `<div class="kp">${Sims.kp([[f0(c.g), 'g', 'الوزن الكلي عند الإقلاع'], [f1(c.twr), ': 1', 'نسبة الدفع إلى الوزن'], [f1(c.min), 'min', Sims.TL(App.D) + ' المتوقع'], ...(c.wing ? [[f1(c.crI), 'A', 'تيار الطواف'], [f1(c.wing.vs), 'm/s', 'سرعة الانهيار'], [f1(c.wing.vc), 'm/s', 'سرعة الطواف']] : [[f1(c.Ih), 'A', 'تيار التحويق'], [f0(Math.pow(c.hov.u, 1.25) * 100), '%', 'خانق التحويق']])]).slice(16, -6)}</div>${Env.range(App.D, c)}<h3 style="margin-top:18px">توزيع الوزن</h3>${Object.entries(g).filter(x => x[1] >= 1).sort((a, b) => b[1] - a[1]).map(([q, v]) => `<div style="display:grid;grid-template-columns:minmax(110px,170px) 1fr;gap:12px;align-items:center;margin-top:6px"><span>${nm[q]}</span><div class="row" style="gap:8px;flex-wrap:nowrap"><div style="height:14px;border-radius:3px;background:var(--org);width:${v / Math.max(...Object.values(g)) * 75}%"></div><bdi style="white-space:nowrap">${f0(v)} g</bdi></div></div>`).join('')}${Sims.ver(k)}`; }
function start() {
  c = E.calc(App.D); fresh(); check(); speed = 1; cam = 0; Object.assign(inp, { x: 0, y: 0, yaw: 0, up: 0 });
  stick('#sL', (x, y) => { inp.yaw = x; inp.up = y; }); stick('#sR', (x, y) => { inp.x = x; inp.y = y; });
  App.on(k => { c = E.calc(App.D); check(); if (['rth', 'wind', 'gust', 'wdir', 'atmp', 'rfi', 'mag', 'vis', 'dmg', 'aFlow', 'aMast', 'aDiv', 'aRpm', 'env', 'txmw', 'gpsReq'].includes(k)) return; const was = s.mode !== 'off'; fresh(); if (was) s.log.push({ t: 0, lv: 'warn', x: 'تغيّر التصميم، بدأت رحلة جديدة' }); if (['type', 'wb', 'pd', 'pb', 'vtx', 'gps', 'payload', 'armW', 'span', 'chord'].includes(k)) model(); });
  $$('[data-cmd]').forEach(b => b.onclick = () => { audio(); ac?.resume(); const k = b.dataset.cmd; if (k === 'reset') return fresh(); if (k === 'speed') { speed = { 1: 4, 4: 15, 15: 1 }[speed]; b.textContent = 'السرعة ×' + speed; return; } if (k === 'cam') { cam = (cam + 1) % 3; b.textContent = CAM[cam]; if (T) T.look = null; return; } if (['takeoff', 'mission'].includes(k) && (s.mode === 'crash' || s.done)) fresh(); const iv = Object.keys(App.inv); if (iv.length && ['takeoff', 'mission'].includes(k) && s.mode === 'off') { s.log.push({ t: s.t || 0, lv: 'bad', x: `رُفض التسليح: ${App.FL[iv[0]].l}، ${App.inv[iv[0]]}` }); return; } E.command(s, App.D, c, k); });
  $('#snd').setAttribute('aria-pressed', !!sound); $('#snd').onclick = e => { sound = sound ? 0 : 1; e.currentTarget.setAttribute('aria-pressed', !!sound); audio(); };
  if ($('#plx')) $('#plx').onclick = () => { Plan.off(); $('#pln').remove(); fresh(); };
  last = performance.now(); raf = requestAnimationFrame(loop);
  lib().then(() => { if ($('#view') && !T) scene(); }).catch(() => { const v = $('#view'); if (v) v.insertAdjacentHTML('afterbegin', `<p style="position:absolute;inset:35% 24px auto;text-align:center;color:#15191b;font-weight:600;margin:auto">${window.THREE ? 'هذا المتصفح لا يدعم الرسم ثلاثي الأبعاد (WebGL) أو أنه معطّل. القياسات والخريطة والأوامر تعمل.' : 'تعذّر تحميل المشهد ثلاثي الأبعاد. القياسات والأوامر تعمل، وأعد فتح الصفحة عند توفر الاتصال.'}</p>`); });
}
function stop() { Quality.drop(); cancelAnimationFrame(raf); raf = 0; if (gain) gain.gain.value = 0; if (T) { T.ro.disconnect(); T.sc.traverse(o => { o.geometry?.dispose(); }); T.r.dispose(); T.r.forceContextLoss(); T = null; } }
const typing = e => /INPUT|SELECT|TEXTAREA/.test(e.target.tagName);
addEventListener('keydown', e => { if (!raf || typing(e) || e.ctrlKey || e.metaKey) return; keys[e.code] = 1; if (e.code.startsWith('Arrow') && s.y > .1) e.preventDefault(); }); addEventListener('keyup', e => { delete keys[e.code]; }); addEventListener('blur', () => { for (const k in keys) delete keys[k]; });
return { html, start, stop, lib, haze, get s() { return s; } };
})();
