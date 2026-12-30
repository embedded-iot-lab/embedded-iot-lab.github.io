/* الصندوق الأسود: تسجيل رحلة FPV وتحليل استجابة المتحكم. الحساب منفصل عن الواجهة */
(function (root) {
const HZ = 250;
const make = () => ({ n: 0, k: 0, ch: Object.fromEntries(['sr', 'sp', 'gr', 'gp', 'm1', 'm2', 'm3', 'm4', 'v', 'y', 'I'].map(k => [k, []])) });
/* تُستدعى كل خطوة فيزيائية (500 Hz) وتحفظ نصفها. الحد 100 ثانية */
function rec(b, s, u, sp, rate) { if (b.k++ & 1) return; const c = b.ch; if (b.n >= HZ * 100) { for (const k in c) c[k].splice(0, HZ * 10); b.n -= HZ * 10; } c.sr.push(sp ? sp[0] : NaN); c.sp.push(sp ? sp[1] : NaN); c.gr.push(rate[0]); c.gp.push(rate[1]); for (let i = 0; i < 4; i++) c['m' + (i + 1)].push(u[i]); c.v.push(Math.hypot(...s.v) * 3.6); c.y.push(s.p[1]); c.I.push(s.I); b.n++; }
/* استجابة الخطوة من بيانات الطيران: تقدير الاستجابة النبضية بالمربعات الصغرى ثم جمعها تراكميًا */
function response(x, y, L = 90) {
  const n = x.length; if (n < HZ * 3 || !isFinite(x[0])) return null; let e = 0; for (const v of x) e += v * v; const rms = Math.sqrt(e / n); if (!(rms > 12)) return { weak: 1, rms };
  /* الفروق تزيل الانحياز البطيء */
  const dx = new Float64Array(n), dy = new Float64Array(n); for (let i = 1; i < n; i++) { dx[i] = x[i] - .97 * x[i - 1]; dy[i] = y[i] - .97 * y[i - 1]; }
  const R = new Float64Array(L), r = new Float64Array(L); for (let l = 0; l < L; l++) { let a = 0, b = 0; for (let i = L; i < n; i++) { a += dx[i] * dx[i - l]; b += dy[i] * dx[i - l]; } R[l] = a; r[l] = b; } R[0] *= 1.004;
  /* حل ليفنسون لمصفوفة توبليتز */
  const h = new Float64Array(L), a = new Float64Array(L), t = new Float64Array(L); let E = R[0]; if (E <= 0) return null; h[0] = r[0] / E; a[0] = 1;
  for (let m = 1; m < L; m++) { let q = 0; for (let i = 0; i < m; i++) q += a[i] * R[m - i]; const k = -q / E; t.set(a); for (let i = 1; i <= m; i++) a[i] = t[i] + k * t[m - i]; E *= 1 - k * k; let g = r[m]; for (let i = 0; i < m; i++) g -= h[i] * R[m - i]; g /= E; for (let i = 0; i <= m; i++) h[i] += g * a[m - i]; }
  const st = []; let c = 0; for (const v of h) st.push(c += v); const fin = st.slice(-25).reduce((p, q) => p + q, 0) / 25, pk = Math.max(...st), half = st.findIndex(v => v >= .5); let sw = 0; for (let i = 26; i < L; i++) sw += Math.abs(st[i] - st[i - 1]); return { st, rms, pk, fin, delay: half < 0 ? null : half * 1000 / HZ, rip: sw };
}
function analyse(b) {
  const c = b.ch, mean = a => a.reduce((p, q) => p + q, 0) / Math.max(1, a.length), m = [1, 2, 3, 4].map(i => mean(c['m' + i])); let sat = 0, jit = 0; for (let i = 0; i < b.n; i++) { if (Math.max(c.m1[i], c.m2[i], c.m3[i], c.m4[i]) > .985) sat++; if (i) jit += Math.abs(c.m1[i] - c.m1[i - 1]); }
  return { sec: b.n / HZ, r: response(c.sr, c.gr), p: response(c.sp, c.gp), m, sat: sat / Math.max(1, b.n) * 100, jit: jit / Math.max(1, b.n) * 100, vmax: Math.max(0, ...c.v), ymax: Math.max(0, ...c.y), Iavg: mean(c.I), Imax: Math.max(0, ...c.I) };
}
/* ترجمة الأرقام إلى تعديل واحد مقترح */
function advice(q) {
  if (!q) return ['warn', 'التسجيل قصير أو لا يحوي أوامر دوران. طِر خمس ثوانٍ على الأقل.', null]; if (q.weak) return ['warn', 'حركة العصي قليلة، فلا يمكن قياس الاستجابة بدقة. طِر مع انعطافات واضحة.', null];
  if (q.rip > .5 && q.delay != null && q.delay <= 16) return ['bad', 'اهتزاز سريع: P أعلى مما تتحمله المحركات. خفّض P.', { p: .6, i: 1, d: 1 }];
  if (q.delay == null || q.pk > 1.25 && q.delay > 40) return ['bad', 'استجابة بطيئة ثم تجاوز كبير: P ضعيف أمام I. ارفع P.', { p: 1.5, i: 1, d: 1 }]; if (q.pk > 1.17 && q.delay <= 26) return [q.pk > 1.25 ? 'bad' : 'warn', 'سريعة مع تجاوز: التخميد قليل. ارفع D واخفض P.', { p: .85, i: 1, d: 1.6 }]; if (q.pk > 1.25) return ['bad', 'تجاوز كبير: الطائرة تدور أكثر من المطلوب ثم ترجع. خفّض I.', { p: 1, i: .6, d: 1 }];
  if (q.pk > 1.17 && q.delay > 30) return ['warn', 'تجاوز متوسط مع تأخر. ارفع P.', { p: 1.3, i: 1, d: 1 }]; if (q.pk > 1.17) return ['warn', 'تجاوز متوسط. خفّض I قليلًا.', { p: 1, i: .7, d: 1 }]; if (q.delay > 44) return ['warn', 'الاستجابة متأخرة. ارفع P قليلًا.', { p: 1.25, i: 1, d: 1 }]; return ['ok', 'استجابة سريعة ودون تجاوز يُذكر. هذا ضبط جيد.', null];
}
root.BBox = { HZ, make, rec, response, analyse, advice };
})(typeof window !== 'undefined' ? window : globalThis);
