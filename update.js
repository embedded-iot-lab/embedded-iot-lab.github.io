/*! (c) 2026 Mohammed Hamzah Khudhur. All rights reserved. Copying or reuse without written permission is not allowed. */
(() => {
  // Tells the user when a newer version of the platform is published than the one open in this tab.
  const VER = /الإصدار (\d+(?:\.\d+)+)/, en = () => document.documentElement.dataset.lang === 'en', a = (x, y) => en() ? y : x;
  const num = v => v.split('.').map(Number), newer = (x, y) => { x = num(x); y = num(y); for (let i = 0; i < 4; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
  const get = async f => { const r = await fetch(f, { cache: 'no-store' }); if (!r.ok) throw r.status; return r.text(); };
  let mine = '', base = '', found = '', later = 0, last = 0, armed = 0;
  const busy = () => { const l = document.getElementById('onlive'); const p = document.getElementById('stop'); return !!l && !l.hidden || !!p && !!document.getElementById('stage') && !p.hidden; };
  function show() {
    let b = document.getElementById('upd');
    if (!found || Date.now() < later || document.getElementById('scr') && busy()) return b?.remove();
    if (!b) { b = document.createElement('div'); b.id = 'upd'; b.setAttribute('role', 'status'); b.style.cssText = 'position:fixed;z-index:80;inset-inline-start:16px;bottom:16px;max-width:min(420px,calc(100vw - 32px));padding:14px 16px;border-radius:14px;background:#fff;color:#0b2530;border:2px solid #0f6f8c;box-shadow:0 8px 28px #0006;font-size:16px;line-height:1.7'; document.body.append(b); }
    const s = [found, busy(), en(), armed].join(); if (b._s === s) return; b._s = s;
    b.innerHTML = `<b>${a('يوجد إصدار جديد من المنصة', 'A new version of the platform is available')}${found !== '+' ? ' (' + found + ')' : ''}</b><div>${busy() ? a('تحديث الصفحة ينهي التحليل الجاري. أصدر التقرير أولاً إذا كنت تحتاجه.', 'Refreshing ends the running analysis. Issue the report first if you need it.') : a('حدّث الصفحة لتعمل بالإصدار الجديد.', 'Refresh the page to use it.')}</div><div style="display:flex;gap:8px;margin-top:10px"><button type="button" data-u>${armed ? a('اضغط مرة ثانية للتأكيد', 'Press again to confirm') : a('تحديث الصفحة', 'Refresh the page')}</button><button type="button" class="q" data-l style="color:#0b2530;border-color:#0f6f8c">${a('لاحقاً', 'Later')}</button></div>`;
    b.querySelector('[data-u]').onclick = () => { if (busy() && !armed) { armed = 1; setTimeout(() => { armed = 0; show(); }, 5000); return show(); } location.reload(); };
    b.querySelector('[data-l]').onclick = () => { later = Date.now() + 30 * 60e3; show(); };
  }
  async function check() {
    if (Date.now() - last < 60e3 || !navigator.onLine) return; last = Date.now();
    try {
      const [page, sw] = await Promise.all([get('./'), get('sw.js')]), v = page.match(VER)?.[1];
      if (!base) base = sw;
      if (v && mine && newer(v, mine)) found = v; else if (sw !== base) found = '+';
      show();
    } catch {}
  }
  document.addEventListener('DOMContentLoaded', () => {
    mine = document.body.textContent.match(VER)?.[1] || '';
    setTimeout(check, 4000); setInterval(check, 5 * 60e3); setInterval(show, 2000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  });
})();
