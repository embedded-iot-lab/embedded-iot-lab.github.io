/* جودة العرض: تلقائية تقيس زمن الإطار وتخفف الدقة ثم الظلال، أو ثابتة باختيار المستخدم */
window.Quality = (() => {
const N = { auto: 'تلقائية', 3: 'عالية', 2: 'متوسطة', 1: 'خفيفة' }; let auto = 3, n = 0, sum = 0, wait = 0, cur = 0, R = null, sun = null, fit = null;
const pick = () => App.store.get('qual', 'auto'), level = () => pick() === 'auto' ? auto : +pick();
const html = () => `<div class="fld" style="max-width:340px;margin-top:12px"><span><label for="ql">جودة العرض</label><small id="qo"></small></span><select id="ql">${['auto', 3, 2, 1].map(k => `<option value="${k}" ${String(k) === String(pick()) ? 'selected' : ''}>${N[k]}</option>`).join('')}</select></div>`;
function apply() { const l = level(); cur = l; R.setPixelRatio(l === 3 ? Math.min(devicePixelRatio, 2) : l === 2 ? Math.min(devicePixelRatio, 1.25) : .8); if (sun) sun.castShadow = l === 3; fit(); n = sum = 0; wait = 1.5; const o = document.querySelector('#qo'); if (o) o.textContent = pick() === 'auto' ? `الحالية: ${N[l]}` : ''; }
/* تُستدعى بعد بناء المشهد */
function init(r, size, s) { if (!cur) auto = App.store.get('qualAuto', 3); R = r; fit = size; sun = s || null; apply(); const e = document.querySelector('#ql'); if (e) e.onchange = () => { App.store.set('qual', e.value); if (e.value === 'auto') { auto = 3; App.store.set('qualAuto', 3); } apply(); }; }
/* dt زمن الإطار الحقيقي بالثانية. الإطارات الطويلة جدًا سببها إخفاء الصفحة فلا تُحسب */
function tick(dt) { if (!R || document.hidden || dt > 1) return; if (wait > 0) { wait -= dt; return; } sum += dt; if (++n < 45 && sum < 4) return; const a = sum / n; n = sum = 0; if (a > 1 / 34 && pick() === 'auto' && auto > 1) { auto--; App.store.set('qualAuto', auto); apply(); } }
const drop = () => { R = sun = fit = null; };
return { html, init, tick, drop, get level() { return level(); } };
})();
