// Menyimpan aplikasi dan model di ponsel (unduh sekali, lalu bisa luring), dan
// menambahkan header yang mengizinkan mesin memakai beberapa inti prosesor.
const VERSI = 'suara-v1';
addEventListener('install', () => skipWaiting());
addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== VERSI && k !== 'suara-model-v1') await caches.delete(k);
  await clients.claim();
})()));
const berkepala = r => {
  const h = new Headers(r.headers);
  h.set('Cross-Origin-Opener-Policy', 'same-origin'); h.set('Cross-Origin-Embedder-Policy', 'require-corp');
  return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h });
};
addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const besar = /\/(model|mesin)\//.test(u.pathname);
  e.respondWith((async () => {
    const c = await caches.open(besar ? 'suara-model-v1' : VERSI);
    const ada = await c.match(u.pathname);
    if (besar && ada) return berkepala(ada);
    try {
      const r = await fetch(e.request);
      if (r.status === 200) e.waitUntil(c.put(u.pathname, r.clone()).catch(() => {}));
      return berkepala(r);
    } catch (err) { if (ada) return berkepala(ada); throw err; }
  })());
});
