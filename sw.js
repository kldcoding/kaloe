// Bruges kun, når gæsten har valgt at gemme siden på telefonen. Nettet spørges altid først, så siden ikke bliver gammel. Svarer det ikke hurtigt, kommer filen fra gemmet.
const GEM = 'kalo', VENT = 3500;
self.addEventListener('install', () => self.skipWaiting()); self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin || r.headers.has('range')) return;
  e.respondWith((async () => {
    const c = await caches.open(GEM), gemt = await c.match(r, { ignoreSearch: true }) ?? (r.mode === 'navigate' && !u.pathname.includes('/skole') ? await c.match('./') : undefined);
    const net = fetch(r).then(s => { if (s.ok && gemt && s.status === 200) c.put(u.origin + u.pathname, s.clone()); return s; }); if (!gemt) return net;
    try { return await Promise.race([net.then(s => s.ok ? s : gemt), new Promise(f => setTimeout(() => f(gemt), VENT))]); } catch { return gemt; }
  })());
});
