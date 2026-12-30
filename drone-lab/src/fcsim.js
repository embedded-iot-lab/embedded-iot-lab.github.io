/* مختبر الكود: يربط كود المستخدم بحساسات الطائرة ومحركاتها، ويختبره على الفيزياء نفسها */
(function (root) {
const E = root.Engine, R = root.Rigid, V = root.CVM, clamp = E.clamp, H = .002;
/* الدوال المتاحة للكود: الاسم، المعنى، الوحدة، المجموعة، عدد المعاملات */
const DOC = [['gyroRoll()', 'سرعة الدحرجة، موجبة نحو اليمين', '°/s', 'الحساسات'], ['gyroPitch()', 'سرعة دوران المقدمة، موجبة عند ارتفاعها', '°/s', 'الحساسات'], ['gyroYaw()', 'سرعة الدوران حول المحور العمودي، موجبة نحو اليمين', '°/s', 'الحساسات'], ['accX()', 'التسارع نحو الأمام', 'g', 'الحساسات'], ['accY()', 'التسارع نحو اليمين', 'g', 'الحساسات'], ['accZ()', 'التسارع نحو الأعلى، ويساوي 1 والطائرة ساكنة', 'g', 'الحساسات'], ['angleRoll()', 'زاوية الدحرجة بعد دمج الحساسات', '°', 'الحساسات'], ['anglePitch()', 'زاوية المقدمة، موجبة عند ارتفاعها', '°', 'الحساسات'], ['baroAlt()', 'الارتفاع من مقياس الضغط، وفيه ضوضاء', 'm', 'الحساسات'], ['climbRate()', 'سرعة الصعود', 'm/s', 'الحساسات'], ['battery()', 'جهد البطارية', 'V', 'الحساسات'], ['rcThrottle()', 'عصا الخانق من 0 إلى 1', '', 'المرسل'], ['rcRoll()', 'عصا الميلان من −1 إلى 1، موجبة يمينًا', '', 'المرسل'], ['rcPitch()', 'عصا التقدم من −1 إلى 1، موجبة إلى الأمام', '', 'المرسل'], ['rcYaw()', 'عصا الدوران من −1 إلى 1، موجبة يمينًا', '', 'المرسل'], ['rcConnected()', 'تعيد true ما دامت الإشارة موجودة', '', 'المرسل'], ['setMotor(n, us)', 'أمر المحرك n من 1 إلى 4، والنبضة من 1000 إلى 2000', 'µs', 'المخرجات'], ['setThrottle(us)', 'أمر الدفع الكلي مع اتزان جاهز، لدرسي الارتفاع والأمان', 'µs', 'المخرجات'], ['reportAngle(a)', 'تسليم الزاوية التي حسبتها في درس الدمج', '°', 'المخرجات'], ['plot(n, x)', 'رسم قيمة على المخطط، وn من 1 إلى 3', '', 'المخرجات'], ['print(x)', 'كتابة قيمة في سجل التشغيل', '', 'المخرجات'], ['dt()', 'زمن الدورة الواحدة، ويساوي 0.002', 's', 'الزمن'], ['millis()', 'الزمن منذ التشغيل', 'ms', 'الزمن'], ['constrain(x, a, b)', 'حصر القيمة بين حدين', '', 'الرياضيات'], ['abs, sqrt, sin, cos, atan2, pow, min, max', 'دوال رياضية، والزوايا بالراديان', '', 'الرياضيات']];
function api(X) {
  const n0 = f => ({ f, n: 0 }), D = 180 / Math.PI; return { gyroRoll: n0(() => X.g[0]), gyroPitch: n0(() => X.g[1]), gyroYaw: n0(() => X.g[2]), accX: n0(() => X.a[0]), accY: n0(() => X.a[1]), accZ: n0(() => X.a[2]), angleRoll: n0(() => X.an[0]), anglePitch: n0(() => X.an[1]), baroAlt: n0(() => X.alt), climbRate: n0(() => X.vz), battery: n0(() => X.bat), rcThrottle: n0(() => X.rc[0]), rcRoll: n0(() => X.rc[1]), rcPitch: n0(() => X.rc[2]), rcYaw: n0(() => X.rc[3]), rcConnected: n0(() => X.on ? 1 : 0), dt: n0(() => H), millis: { f: () => Math.floor(X.t * 1000), n: 0, int: 1 },
    setMotor: { n: 2, f: (i, u) => { i = Math.trunc(i); if (!(i >= 1 && i <= 4)) throw new V.Err(`رقم المحرك ${i} غير موجود، والمحركات من 1 إلى 4`); if (!isFinite(u)) throw new V.Err('أمر المحرك ليس رقمًا، راجع القسمة أو الجذر'); X.m[i - 1] = u; X.set = 1; return 0; } }, setThrottle: { n: 1, f: u => { if (!isFinite(u)) throw new V.Err('أمر الخانق ليس رقمًا'); X.thr = u; return 0; } }, reportAngle: { n: 1, f: u => { X.rep = u; return 0; } }, plot: { n: 2, f: (i, v) => { X.pl[Math.trunc(i) - 1] = v; return 0; } }, print: { f: (...a) => { if (X.log.length < 60) X.log.push(a.map(v => typeof v === 'number' ? +v.toFixed(3) : v).join(' ')); return 0; } },
    constrain: { n: 3, f: (x, a, b) => Math.min(b, Math.max(a, x)) }, abs: { n: 1, f: Math.abs }, fabs: { n: 1, f: Math.abs }, sqrt: { n: 1, f: Math.sqrt }, sin: { n: 1, f: Math.sin }, cos: { n: 1, f: Math.cos }, tan: { n: 1, f: Math.tan }, atan2: { n: 2, f: Math.atan2 }, pow: { n: 2, f: Math.pow }, min: { n: 2, f: Math.min }, max: { n: 2, f: Math.max }, degrees: { n: 1, f: x => x * D }, radians: { n: 1, f: x => x / D } };
}
const fresh = () => ({ g: [0, 0, 0], a: [0, 0, 1], an: [0, 0], alt: 0, vz: 0, bat: 25, rc: [0, 0, 0, 0], on: 1, t: 0, m: [1000, 1000, 1000, 1000], thr: 1000, rep: 0, pl: [], log: [], set: 0, sd: 99 });
const rn = X => { X.sd = X.sd * 16807 % 2147483647; return (X.sd / 2147483647 - .5) * 2; };
function sense(X, s, nz = 1) { const r = R.rates(s), v = (s.vib || 0) * 6 * nz; X.g = r.map(x => x + rn(X) * (1.2 * nz + v)); X.a = [s.acc[2] + rn(X) * .03, -s.acc[0] + rn(X) * .03, s.acc[1] + rn(X) * .03]; X.an = R.angles(s).map(x => x + rn(X) * .2); X.alt = s.p[1] + rn(X) * .06; X.vz = s.v[1] + rn(X) * .05; X.bat = s.V || 25; X.t = s.t; }
const us = u => clamp((u - 1000) / 1000, 0, 1);
/* ===== الاختبارات ===== */
const des = () => ({ ...root.Presets.make('free'), wind: 0, gust: 0, dmg: 0 });
function rec(o, t, v) { if (Math.round(t / H) % 5 === 0) { o.t.push(t); for (const k in v) (o[k] ||= []).push(v[k]); } }
const T = (ok, t) => ({ ok: !!ok, t });
/* منصة محور واحد: الطائرة مثبتة في الهواء وتدور حول محور الدحرجة فقط */
function rig(vm, X, dist, o) {
  const s = R.make(des(), { y: 30 }), w = s.P.c.hov.w; s.mo = [w, w, w, w]; let ov = 0; const tg = t => t < .5 ? 0 : t < 2 ? 100 : t < 3.5 ? -100 : 0; X.rc = [.35, 0, 0, 0];
  for (let i = 0; i < 2500; i++) { const t = i * H; X.rc[1] = tg(t) / 200; sense(X, s); vm.loop(); const c = X.m.map(us); if (dist) { c[0] *= .93; c[1] *= .93; } R.step(s, c, H); s.p = [0, 30, 0]; s.v = [0, 0, 0]; s.w[0] = 0; s.w[1] = 0; const a = Math.atan2(2 * (s.q[0] * s.q[3]), s.q[0] ** 2 - s.q[3] ** 2); s.q = [Math.cos(a / 2), 0, 0, Math.sin(a / 2)]; rec(o, t, { target: tg(t), value: R.rates(s)[0], m1: X.m[0], m2: X.m[1], m3: X.m[2], m4: X.m[3], roll: R.angles(s)[0], pitch: 0 }); } const at = (a, b) => o.t.map((t, i) => [t, o.value[i]]).filter(x => x[0] >= a && x[0] < b).map(x => x[1]), mean = a => a.reduce((p, q) => p + q, 0) / a.length; return { at, mean, pk: Math.max(...at(.5, 2)), rise: (o.t.find((t, i) => t > .5 && o.value[i] > 80) ?? 9) - .5 };
}
/* طيران حر كامل */
function free(vm, X, o, plan, T1, y0 = 25, stab) {
  const s = R.make(des(), { y: y0 }), w = s.P.c.hov.w; if (y0 > 1) s.mo = [w, w, w, w]; const hov = s.P.hov, h0 = 1000 + hov * 1000;
  for (let i = 0; i < T1 / H && !s.crash; i++) { const t = i * H, q = plan(t, hov); if (q.on) X.rc = [q.t ?? hov, q.r || 0, q.p || 0, q.y || 0]; X.on = q.on; sense(X, s); vm.loop(); const c = stab ? R.pilot(s, { t: us(X.thr), r: 0, p: 0, y: 0 }, 'angle', { rp: [70, 600, .3], y: [70, 400, .3] }, H) : X.m.map(us); if (stab && X.thr <= 1010) c.fill(0); const rr = R.rates(s); R.step(s, c, H); rec(o, t, { tr: (q.r || 0) * 40, roll: R.angles(s)[0], tp: -(q.p || 0) * 40, pitch: R.angles(s)[1], ty: (q.y || 0) * 150, yaw: rr[2], alt: s.p[1], vz: s.v[1], thr: X.thr, m1: X.m[0], m2: X.m[1], m3: X.m[2], m4: X.m[3], p1: X.pl[0], p2: X.pl[1], p3: X.pl[2] }); } o.crash = s.crash; return { s, h0, mean: (k, a, b) => { const v = o[k].filter((_, i) => o.t[i] >= a && o.t[i] < b); return v.length ? v.reduce((p, q) => p + q, 0) / v.length : NaN; }, dev: (k, g, a, b) => { const v = o[k].map((x, i) => [o.t[i], Math.abs(x - (typeof g === 'string' ? o[g][i] : g))]).filter(x => x[0] >= a && x[0] < b).map(x => x[1]); return v.length ? Math.max(...v) : 999; } };
}
const f0 = x => Math.round(x), f1 = x => (Math.abs(x) < .05 ? 0 : x).toFixed(1);
const L = [
  { id: 'mix', n: 'خلاط المحركات', goal: 'حوّل أوامر العصي الأربعة إلى أمر لكل محرك.', th: 'الدحرجة يمينًا تحتاج دفعًا أكبر في المحركين الأيسرين 3 و4. التقدم إلى الأمام يحتاج دفعًا أكبر في الخلفيين 1 و3. الدوران يمينًا يزيد المحركين 2 و3 اللذين يدوران بعكس عقارب الساعة، فيدور البدن مع عقارب الساعة.',
    s: `// المحركات: 1 خلفي أيمن، 2 أمامي أيمن، 3 خلفي أيسر، 4 أمامي أيسر
void loop() {
  float t = 1000 + rcThrottle() * 800;
  float r = rcRoll()  * 150;
  float p = rcPitch() * 150;
  float y = rcYaw()   * 100;

  // أكمل: أضف r وp وy أو اطرحها حسب موضع كل محرك
  setMotor(1, t);
  setMotor(2, t);
  setMotor(3, t);
  setMotor(4, t);
}`,
    a: `// المحركات: 1 خلفي أيمن، 2 أمامي أيمن، 3 خلفي أيسر، 4 أمامي أيسر
void loop() {
  float t = 1000 + rcThrottle() * 800;
  float r = rcRoll()  * 150;
  float p = rcPitch() * 150;
  float y = rcYaw()   * 100;

  setMotor(1, constrain(t - r + p - y, 1000, 2000));
  setMotor(2, constrain(t - r - p + y, 1000, 2000));
  setMotor(3, constrain(t + r + p + y, 1000, 2000));
  setMotor(4, constrain(t + r - p - y, 1000, 2000));
}`,
    run(vm, X, o) { const go = rc => { X.rc = rc; X.m = [NaN, NaN, NaN, NaN]; vm.loop(); return [...X.m]; }, b = go([.5, 0, 0, 0]), r = go([.5, 1, 0, 0]), p = go([.5, 0, 1, 0]), y = go([.5, 0, 0, 1]), x = go([1, 1, 1, 1]), z = go([0, -1, -1, -1]), up = (v, i, j, k, l) => v[i] > v[k] + 20 && v[j] > v[l] + 20 && v[i] > v[l] + 20 && v[j] > v[k] + 20; o.bars = [['خانق فقط', b], ['ميلان يمينًا', r], ['تقدم إلى الأمام', p], ['دوران يمينًا', y]]; return [T(b.every(v => isFinite(v) && Math.abs(v - b[0]) < 1 && v > 1100), 'الخانق وحده يعطي المحركات الأربعة أمرًا متساويًا'), T(up(r, 2, 3, 0, 1), 'الميلان يمينًا يرفع المحركين 3 و4'), T(up(p, 0, 2, 1, 3), 'التقدم يرفع المحركين الخلفيين 1 و3'), T(up(y, 1, 2, 0, 3), 'الدوران يمينًا يرفع المحركين 2 و3'), T([...x, ...z].every(v => v >= 1000 && v <= 2000), 'كل الأوامر محصورة بين 1000 و2000 µs')]; } },
  { id: 'p', n: 'متحكم تناسبي P لمعدل الدوران', goal: 'اجعل سرعة الدحرجة تتبع العصا: طرف العصا يعني 200 °/s.', th: 'الخطأ هو المطلوب ناقص المقاس. التصحيح يتناسب معه: كلما كبر الخطأ زاد فرق الدفع. Kp صغير يعني استجابة بطيئة، وكبير يعني اهتزازًا. الطائرة هنا مثبتة على منصة تدور حول محور واحد.',
    s: `float Kp = 0.0;   // جرّب قيمًا بين 0.05 و3

void loop() {
  float target = rcRoll() * 200;
  float error  = target - gyroRoll();
  float out    = Kp * error;

  float t = 1000 + rcThrottle() * 800;
  setMotor(1, constrain(t - out, 1050, 2000));
  setMotor(2, constrain(t - out, 1050, 2000));
  setMotor(3, constrain(t + out, 1050, 2000));
  setMotor(4, constrain(t + out, 1050, 2000));
}`, fix: [['Kp = 0.0', 'Kp = 0.35']],
    run(vm, X, o) { const q = rig(vm, X, 0, o), e = q.mean(q.at(1.2, 2)), sd = Math.sqrt(q.mean(q.at(1.2, 2).map(v => (v - e) ** 2))); return [T(q.rise < .25, `الوصول إلى 80% من المطلوب خلال 0.25 s (${q.rise > 5 ? 'لم تصل' : f1(q.rise * 1000) + ' ms'})`), T(Math.abs(e - 100) < 15, `السرعة المستقرة قريبة من 100 °/s (${f0(e)})`), T(q.pk < 145, `لا تجاوز كبير (الذروة ${f0(q.pk)} °/s)`), T(sd < 9, `لا اهتزاز مستمر (التذبذب ${f1(sd)} °/s)`)]; } },
  { id: 'pid', n: 'متحكم PID كامل', goal: 'محركان على اليمين أضعف من غيرهما بـ7%. تخلّص من الخطأ الثابت.', th: 'P وحده يترك خطأً ثابتًا لأنه يحتاج خطأً كي ينتج تصحيحًا. الحد التكاملي I يجمع الخطأ مع الزمن حتى يزول. الحد التفاضلي D يقاوم التغير السريع فيقلل التجاوز. احصر المجموع التكاملي كي لا يتراكم والطائرة على الأرض.',
    s: `float Kp = 0.35;
float Ki = 0.0;    // جرّب قيمًا بين 0.5 و5
float Kd = 0.0;    // جرّب قيمًا بين 0.001 و0.006
float sum = 0, last = 0, dFilt = 0;

void loop() {
  float rate  = gyroRoll();
  float error = rcRoll() * 200 - rate;

  sum = constrain(sum + error * dt(), -100, 100);
  float d = (rate - last) / dt();
  last = rate;
  dFilt += (d - dFilt) * 0.2;      // ترشيح لأن الاشتقاق يضخّم الضوضاء

  float out = Kp * error + Ki * sum - Kd * dFilt;

  float t = 1000 + rcThrottle() * 800;
  setMotor(1, constrain(t - out, 1050, 2000));
  setMotor(2, constrain(t - out, 1050, 2000));
  setMotor(3, constrain(t + out, 1050, 2000));
  setMotor(4, constrain(t + out, 1050, 2000));
}`, fix: [['Ki = 0.0', 'Ki = 2.5'], ['Kd = 0.0', 'Kd = 0.003']],
    run(vm, X, o) { const q = rig(vm, X, 1, o), e = q.mean(q.at(1.4, 2)), z = q.mean(q.at(4.5, 5)), sd = Math.sqrt(q.mean(q.at(1.4, 2).map(v => (v - e) ** 2))); return [T(q.rise < .25, `الوصول إلى 80% خلال 0.25 s (${q.rise > 5 ? 'لم تصل' : f1(q.rise * 1000) + ' ms'})`), T(Math.abs(e - 100) < 6, `الخطأ الثابت أقل من 6 °/s (${f1(Math.abs(e - 100))})`), T(Math.abs(z) < 6, `تتوقف عن الدوران عند ترك العصا (${f1(z)} °/s)`), T(q.pk < 140, `الذروة أقل من 140 °/s (${f0(q.pk)})`), T(sd < 9, `لا اهتزاز مستمر (${f1(sd)} °/s)`)]; } },
  { id: 'cf', n: 'دمج الحساسات لحساب الزاوية', goal: 'احسب زاوية الدحرجة من الجايروسكوب ومقياس التسارع معًا بخطأ أقل من 3°.', th: 'تكامل الجايروسكوب ناعم لكنه ينحرف مع الزمن بسبب إزاحة صغيرة فيه. مقياس التسارع يعرف اتجاه الأرض لكنه مليء بالضوضاء. المرشح المكمّل يأخذ التغير السريع من الأول والمرجع البطيء من الثاني.',
    s: `float angle = 0;

void loop() {
  // زاوية من مقياس التسارع، بالدرجات
  float acc = degrees(atan2(-accY(), accZ()));

  // أكمل: ادمج التكامل مع acc بنسبة مثل 0.995 إلى 0.005
  angle = angle + gyroRoll() * dt();

  reportAngle(angle);
}`, fix: [['angle = angle + gyroRoll() * dt();', 'angle = 0.995 * (angle + gyroRoll() * dt()) + 0.005 * acc;']],
    run(vm, X, o) { let e2 = 0, n = 0, mx = 0, j = 0, lp = null; for (let i = 0; i < 10000; i++) { const t = i * H, A = t => 35 * Math.sin(t * .8) * Math.min(1, t / 2) + 12 * Math.sin(t * 3.1), a = A(t), w = (A(t + .001) - A(t - .001)) / .002; X.t = t; X.g = [w + 1.8 + rn(X) * 3, 0, 0]; X.a = [rn(X) * .15, -Math.sin(a / 57.296) + rn(X) * .25, Math.cos(a / 57.296) + rn(X) * .25]; vm.loop(); if (t > 2) { const e = Math.abs(X.rep - a); e2 += e * e; n++; mx = Math.max(mx, e); if (lp != null) j += Math.abs(X.rep - lp - w * H); } lp = X.rep; rec(o, t, { target: a, value: X.rep, roll: a, pitch: 0 }); } const rms = Math.sqrt(e2 / n), jj = j / n / H; return [T(rms < 3, `متوسط الخطأ أقل من 3° (${f1(rms)}°)`), T(mx < 8, `أقصى خطأ أقل من 8° (${f1(mx)}°)`), T(jj < 60, `النتيجة ناعمة دون قفزات (${f0(jj)} °/s)`)]; } },
  { id: 'lvl', n: 'تثبيت الأفق (Angle)', goal: 'طائرة حرة في الهواء: طرف العصا يعني ميلًا 40°، وترك العصا يعيد الأفق.', th: 'حلقتان متداخلتان: الخارجية تحوّل خطأ الزاوية إلى سرعة دوران مطلوبة، والداخلية متحكم معدل الدوران من الدرس السابق. الداخلية أسرع دائمًا.',
    s: `float KpA = 0.0;                    // حلقة الزاوية، جرّب 3 إلى 10
float Kp = 0.35, Ki = 1.5, Kd = 0.003;
float sr = 0, sp = 0, lr = 0, lp = 0, dr = 0, dp = 0;

void loop() {
  float wantR = (rcRoll()  *  40 - angleRoll())  * KpA;
  float wantP = (rcPitch() * -40 - anglePitch()) * KpA;   // إلى الأمام يعني خفض المقدمة

  float er = wantR - gyroRoll();
  float ep = wantP - gyroPitch();
  sr = constrain(sr + er * dt(), -60, 60);
  sp = constrain(sp + ep * dt(), -60, 60);
  dr += ((gyroRoll()  - lr) / dt() - dr) * 0.2;  lr = gyroRoll();
  dp += ((gyroPitch() - lp) / dt() - dp) * 0.2;  lp = gyroPitch();

  float r = Kp * er + Ki * sr - Kd * dr;
  float p = Kp * ep + Ki * sp - Kd * dp;
  float y = 1.5 * (0 - gyroYaw());
  float t = 1000 + rcThrottle() * 1000;

  setMotor(1, constrain(t - r - p - y, 1050, 2000));
  setMotor(2, constrain(t - r + p + y, 1050, 2000));
  setMotor(3, constrain(t + r - p + y, 1050, 2000));
  setMotor(4, constrain(t + r + p - y, 1050, 2000));
}`, fix: [['KpA = 0.0', 'KpA = 6.0']],
    run(vm, X, o) { const q = free(vm, X, o, t => ({ on: 1, r: t > 1 && t < 2.5 ? .5 : 0, p: t > 4 && t < 5.5 ? .5 : 0 }), 7); return [T(!o.crash, o.crash ? `بقيت في الهواء (${o.crash})` : 'بقيت في الهواء'), T(q.dev('roll', 20, 1.8, 2.5) < 4, `تصل إلى ميل 20° يمينًا (${f1(q.mean('roll', 1.8, 2.5))}°)`), T(q.dev('roll', 0, 3.3, 4) < 3, `يعود الأفق بعد ترك العصا (${f1(q.mean('roll', 3.3, 4))}°)`), T(q.dev('pitch', -20, 4.8, 5.5) < 4, `تخفض المقدمة 20° (${f1(q.mean('pitch', 4.8, 5.5))}°)`), T(Math.max(...(o.roll.length ? o.roll : [99])) < 28, 'التجاوز أقل من 8°')]; } },
  { id: 'alt', n: 'تثبيت الارتفاع', goal: 'أقلع من الأرض وثبّت الطائرة على 5 m.', th: 'خطأ الارتفاع يعطي سرعة صعود مطلوبة ومحدودة، وخطأ سرعة الصعود يعطي الخانق. الحد التكاملي يكتشف خانق التحويق وحده، فيعوّض هبوط جهد البطارية وتغير الوزن.',
    s: `float Kv = 0;        // خطأ سرعة الصعود، جرّب 50 إلى 300
float Ki = 0;        // جرّب 50 إلى 300
float sum = 0;

void loop() {
  float want = constrain((5.0 - baroAlt()) * 1.2, -2, 2);
  float e    = want - climbRate();
  sum = constrain(sum + e * dt() * Ki, -300, 300);

  setThrottle(constrain(1200 + Kv * e + sum, 1050, 1900));
  plot(1, want);
}`, fix: [['Kv = 0;', 'Kv = 120;'], ['Ki = 0;', 'Ki = 120;']],
    run(vm, X, o) { const q = free(vm, X, o, () => ({ on: 1, t: 0 }), 10, .06, 1), mx = Math.max(...o.alt), e = q.mean('alt', 7, 10); o.goal = 5; return [T(!o.crash, 'لا اصطدام'), T(o.alt.some(v => v > 4), `وصلت إلى 4 m (الأعلى ${f1(mx)} m)`), T(mx < 6.2, `التجاوز أقل من 1.2 m`), T(q.dev('alt', 5, 7, 10) < .5, `الثبات ضمن نصف متر (المتوسط ${f1(e)} m)`)]; } },
  { id: 'fs', n: 'الأمان عند فقد الإشارة', goal: 'أوقف المحركات بعد فقد الإشارة 300 ms، ولا تشغّلها ثانية حتى ينزل الخانق إلى الصفر.', th: 'عند انقطاع الاتصال يبقى آخر موضع للعصي في الذاكرة، فتستمر الطائرة في الطيران وحدها. انقطاع قصير طبيعي ولا يستحق إيقافًا. والعودة المفاجئة للإشارة والخانق مرفوع خطر على من يقترب من الطائرة.',
    s: `float lost = 0;
bool  locked = false;

void loop() {
  // أكمل: احسب زمن الانقطاع في lost، وفعّل locked بعد 0.3 s
  // ثم ألغِ القفل فقط إذا عادت الإشارة وكان rcThrottle() أقل من 0.05

  if (locked) setThrottle(1000);
  else        setThrottle(1000 + rcThrottle() * 1000);
}`,
    a: `float lost = 0;
bool  locked = false;

void loop() {
  if (rcConnected()) lost = 0;
  else               lost += dt();

  if (lost > 0.3) locked = true;
  if (locked && rcConnected() && rcThrottle() < 0.05) locked = false;

  if (locked) setThrottle(1000);
  else        setThrottle(1000 + rcThrottle() * 1000);
}`,
    run(vm, X, o) { const st = t => t < 1 ? [1, .4] : t < 1.1 ? [0, .4] : t < 2 ? [1, .4] : t < 4 ? [0, .4] : t < 5 ? [1, .4] : t < 5.5 ? [1, 0] : [1, .5]; for (let i = 0; i < 3500; i++) { const t = i * H, [on, th] = st(t); X.t = t; X.on = on; if (on) X.rc[0] = th; vm.loop(); rec(o, t, { value: X.thr, target: on ? 1000 + th * 1000 : NaN, sig: on, roll: 0, pitch: 0 }); } const v = (a, b) => o.value.filter((_, i) => o.t[i] >= a && o.t[i] < b); return [T(v(0, 1).every(x => x > 1350), 'تعمل المحركات والإشارة سليمة'), T(v(1, 2).every(x => x > 1350), 'انقطاع 100 ms لا يوقفها'), T(v(2.6, 4).every(x => x <= 1010), 'تتوقف خلال نصف ثانية من فقد الإشارة'), T(v(2, 2.25).every(x => x > 1350), 'لا تتوقف قبل 250 ms'), T(v(4.05, 5).every(x => x <= 1010), 'عودة الإشارة والخانق مرفوع لا تشغّلها'), T(v(5.6, 7).every(x => x > 1450), 'تعمل بعد إنزال الخانق ثم رفعه')]; } },
  { id: 'full', n: 'متحكم طيران كامل', fly: 1, goal: 'اجمع الدروس: أفق، ودوران، وخلاط، وأمان. عند النجاح طيّر كودك في محاكي FPV.', th: 'هذا هو ترتيب العمل في متحكم حقيقي: قراءة الحساسات، فترشيح، فحلقة الزاوية، فحلقة معدل الدوران، فالخلاط، فأمر المحركات. تتكرر الدورة آلاف المرات في الثانية. في المتحكمات الجاهزة تجد القيم نفسها بأسماء P وI وD.',
    s: `#define MAX_ANGLE 40
#define MAX_YAW   150

float KpA = 6.0;
float Kp = 0.35, Ki = 1.5, Kd = 0.003;
float KpY = 0.0, KiY = 0.0;          // أكمل: جرّب 1.5 و2
float sr = 0, sp = 0, sy = 0;
float lr = 0, lp = 0, dr = 0, dp = 0;
float lost = 0;

void stopAll() {
  for (int i = 1; i <= 4; i++) setMotor(i, 1000);
  sr = 0; sp = 0; sy = 0;
}

void loop() {
  if (rcConnected()) lost = 0; else lost += dt();
  // أكمل: أوقف المحركات باستدعاء stopAll() إذا زاد lost على 0.3 أو كان الخانق صفرًا

  float er = (rcRoll()  *  MAX_ANGLE - angleRoll())  * KpA - gyroRoll();
  float ep = (rcPitch() * -MAX_ANGLE - anglePitch()) * KpA - gyroPitch();
  float ey = rcYaw() * MAX_YAW - gyroYaw();

  sr = constrain(sr + er * dt(), -60, 60);
  sp = constrain(sp + ep * dt(), -60, 60);
  sy = constrain(sy + ey * dt(), -60, 60);
  dr += ((gyroRoll()  - lr) / dt() - dr) * 0.2;  lr = gyroRoll();
  dp += ((gyroPitch() - lp) / dt() - dp) * 0.2;  lp = gyroPitch();

  float r = Kp * er + Ki * sr - Kd * dr;
  float p = Kp * ep + Ki * sp - Kd * dp;
  float y = constrain(KpY * ey + KiY * sy, -150, 150);
  float t = 1000 + rcThrottle() * 900;

  setMotor(1, constrain(t - r - p - y, 1050, 2000));
  setMotor(2, constrain(t - r + p + y, 1050, 2000));
  setMotor(3, constrain(t + r - p + y, 1050, 2000));
  setMotor(4, constrain(t + r + p - y, 1050, 2000));
}`, fix: [['KpY = 0.0, KiY = 0.0;          // أكمل: جرّب 1.5 و2', 'KpY = 1.5, KiY = 2.0;'], ['  // أكمل: أوقف المحركات باستدعاء stopAll() إذا زاد lost على 0.3 أو كان الخانق صفرًا', '  if (lost > 0.3 || rcThrottle() < 0.03) { stopAll(); return; }']],
    run(vm, X, o) { const q = free(vm, X, o, (t, h) => ({ on: t < 9 ? 1 : 0, t: h * 1.12, r: t > 1 && t < 2.2 ? .5 : 0, p: t > 3 && t < 4.2 ? .5 : 0, y: t > 5.5 && t < 7 ? 1 : 0 }), 9.8, 40); return [T(!o.crash, o.crash ? `بقيت في الهواء (${o.crash})` : 'بقيت في الهواء'), T(q.dev('roll', 20, 1.7, 2.2) < 4, `ميل 20° (${f1(q.mean('roll', 1.7, 2.2))}°)`), T(q.dev('pitch', -20, 3.7, 4.2) < 4, `خفض المقدمة 20° (${f1(q.mean('pitch', 3.7, 4.2))}°)`), T(Math.abs(q.mean('yaw', 6.4, 7) - 150) < 20, `الدوران بسرعة 150 °/s (${f0(q.mean('yaw', 6.4, 7))})`), T(q.dev('roll', 0, 7.8, 9) < 5 && q.dev('pitch', 0, 7.8, 9) < 5, 'تستعيد الأفق بعد كل حركة'), T(['m1', 'm2', 'm3', 'm4'].every(k => q.mean(k, 9.5, 9.8) <= 1010), 'تتوقف المحركات بعد فقد الإشارة')]; } }];
const sol = l => l.a || l.fix.reduce((t, f) => t.replace(f[0], f[1]), l.s);
/* تشغيل كود على اختبار الدرس */
function test(id, src) {
  const l = L.find(q => q.id === id), X = fresh(), o = { t: [] }; try { const vm = V.compile(src, api(X)); vm.start(); const r = l.run(vm, X, o); return { r, o, log: X.log, ops: vm.ops(), pass: r.every(x => x.ok) }; } catch (e) { return { err: e.message, line: e.line, o, log: X.log }; }
}
/* الكود متحكمًا في محاكي FPV */
function pilot(src) { const X = fresh(); let vm = null, me = null; return (s, inp, on) => { if (me !== s) { me = s; vm = V.compile(src, api(X)); X.m.fill(1000); vm.start(); } sense(X, s); X.on = on ? 1 : 0; X.rc = [inp.t, inp.r, inp.p, inp.y]; vm.loop(); return X.m.map(us); }; }
root.FCS = { L, DOC, test, sol, pilot, api, fresh };
})(typeof window !== 'undefined' ? window : globalThis);
