const CACHE = 'odd-one-out-v1';
const PRECACHE = ['./', 'index.html', 'manifest.webmanifest', 'data/odd_one_out_words_5000_reviewed.json',
  'image/favicon.ico', 'image/favicon.png', 'image/icon-192.png', 'image/icon-512.png', 'image/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(PRECACHE.map(u => c.add(u)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  const font = u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com';
  if (u.origin !== self.location.origin && !font) return; // room server, translation, PeerJS: always live
  if (font) {
    e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); return res })));
    return;
  }
  // Your own files: network first (so deploys show up right away), cache when offline or slow
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(hit => {
    const ac = new AbortController();
    const t = hit ? setTimeout(() => ac.abort(), 4000) : 0;
    return fetch(r, { signal: ac.signal }).then(res => {
      clearTimeout(t);
      if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); }
      return res;
    }).catch(() => hit || (r.mode === 'navigate' ? caches.match('index.html') : Response.error()));
  }));
});
