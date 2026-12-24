// Il taccuino funziona anche senza rete: prima la rete per le pagine, prima la memoria per tutto il resto.
const V = 'taccuino-1'
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())))
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.origin !== location.origin) return // le immagini in rete restano alla cache del browser
  const salva = r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)) } return r }
  e.respondWith(e.request.mode === 'navigate' ? fetch(e.request).then(salva).catch(() => caches.match(e.request).then(r => r || caches.match('./'))) : caches.match(e.request).then(r => r || fetch(e.request).then(salva)))
})
