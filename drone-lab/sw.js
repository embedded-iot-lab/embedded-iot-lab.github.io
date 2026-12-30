/* العمل دون اتصال: الشبكة أولًا، والنسخة المحفوظة عند انقطاعها. يولّده build.py */
const V = 'drone-lab-2.8.0', F = ["./", "index.html", "manifest.webmanifest", "icon.svg", "icon-192.png", "icon-512.png", "vendor/three.min.js", "qr.svg", "style.css", "app.js", "appinfo.js", "bbox.js", "bench.js", "code.js", "content.js", "cvm.js", "draw.js", "engine.js", "env.js", "fcsim.js", "flight.js", "fpv.js", "geo.js", "grade.js", "learn.js", "lines.js", "log.js", "more.js", "net.js", "noise.js", "parts.js", "plan.js", "presets.js", "quality.js", "race.js", "racecfg.js", "rigid.js", "setup.js", "solder.js", "survey.js", "teach.js", "thermal.js", "tracks.js", "world.js"];
addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(F.map(u => new Request(u, { cache: 'reload' })))).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('drone-lab-') && x !== V).map(x => caches.delete(x)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  const u = e.request.url; if (e.request.method !== 'GET' || /\.apk$|app\.json/.test(u) || !(u.startsWith(registration.scope) || /^https:\/\/fonts\.(googleapis|gstatic)\.com/.test(u))) return;
  e.respondWith((async () => { const c = await caches.open(V), old = await c.match(e.request, { ignoreSearch: u.startsWith(registration.scope) });
    try { const r = await Promise.race([fetch(e.request, u.startsWith(registration.scope) ? { cache: 'no-cache' } : {}), new Promise((_, j) => setTimeout(j, old ? 4000 : 60000))]); if (r.ok) c.put(e.request, r.clone()); return r; } catch { return old || Response.error(); } })());
});
