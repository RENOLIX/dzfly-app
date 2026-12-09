/* DZ FLY hors ligne (iPhone et navigateur) : on essaie le réseau, sinon on sert la copie gardée sur l'appareil. */
const CACHE = 'dzfly-mxglmlc5';
self.addEventListener('install', (e) => { self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  /* no-cache : on redemande toujours au serveur s'il y a plus récent (réponse 304 légère si rien n'a changé),
     pour ne jamais mélanger d'anciens et de nouveaux fichiers après une mise à jour. */
  const fresh = req.mode === 'navigate' ? fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(req, { cache: 'no-cache' });
  e.respondWith(fresh.then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req).then((r) => r || caches.match('./index.html'))));
});
