/* العمل دون اتصال: الشبكة أولًا، والنسخة المحفوظة عند انقطاعها. يولّده build.py */
const V = 'drone-lab-2.10.0', F = ["./", "index.html", "manifest.webmanifest", "icon.svg", "icon-192.png", "qr.svg", "style.css", "app.min.js", "part-world.min.js", "part-geo.min.js", "part-fly.min.js", "part-air.min.js", "part-survey.min.js", "part-thermal.min.js", "part-lines.min.js", "part-log.min.js", "part-solder.min.js", "part-bench.min.js", "part-learn.min.js", "icon-512.png", "vendor/three.min.js"];
addEventListener('install', e => e.waitUntil((async () => { const c = await caches.open(V); /* بالتتابع كي لا تزاحم الصفحة المفتوحة على الشبكة الضعيفة */ for (const u of F) await c.add(new Request(u, { cache: 'reload' })); await skipWaiting(); })()));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('drone-lab-') && x !== V).map(x => caches.delete(x)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  const u = e.request.url; if (e.request.method !== 'GET' || /\.apk$|app\.json/.test(u) || !(u.startsWith(registration.scope) || /^https:\/\/fonts\.(googleapis|gstatic)\.com/.test(u))) return;
  e.respondWith((async () => { const c = await caches.open(V), old = await c.match(e.request, { ignoreSearch: u.startsWith(registration.scope) });
    try { const r = await Promise.race([fetch(e.request, u.startsWith(registration.scope) ? { cache: 'no-cache' } : {}), new Promise((_, j) => setTimeout(j, old ? 4000 : 60000))]); if (r.ok) c.put(e.request, r.clone()); return r; } catch { return old || Response.error(); } })());
});
