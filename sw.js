/* ENFORCER offline helper (service worker).
   VERSION must change every time you upload a new index.html, so phones drop the old copy and load the new one. */
const VERSION = 'enforcer-2.9.27';
const SHELL = ['./', 'index.html', 'manifest.json', 'logo.svg', 'logo-dark.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;                              // saves, AI requests and anything else that sends data go straight out
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;                    // other websites (AI providers, the PDF reader library) are never touched
  if (r.mode === 'navigate'){                                  // opening the app: newest copy from the web, or the saved copy if offline or slow
    e.respondWith(
      Promise.race([
        fetch(r).then(res => { const copy = res.clone(); caches.open(VERSION).then(c => c.put('index.html', copy)); return res; }),
        new Promise((_, no) => setTimeout(no, 4000))
      ]).catch(() => caches.match('index.html'))
    );
    return;
  }
  e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => { const copy = res.clone(); caches.open(VERSION).then(c => c.put(r, copy)); return res; })));
});
