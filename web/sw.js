// Tiene una copia del gioco sul telefono: si apre in fretta e si gioca da soli anche senza rete.
const COPIA = 'procioni-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== COPIA).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.pathname.startsWith('/api/') || u.pathname.startsWith('/ws/')) return;
  const chiave = e.request.mode === 'navigate' ? u.origin + u.pathname : e.request;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(COPIA).then(k => k.put(chiave, c)); } return r; }).catch(() => caches.match(chiave).then(r => r || Response.error())));
});
