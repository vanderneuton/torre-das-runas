// Torre das Runas: o jogo funciona sem internet e se atualiza sozinho.
// O index.html é buscado primeiro na rede (pega a versão nova, sem cache do navegador); sem rede, usa a cópia guardada.
const CACHE = 'torre-v282';
// as artes prontas são grandes: ficam numa gaveta própria, que não é apagada a cada versão (o endereço muda quando a arte muda)
const ARTES = 'torre-artes-prontas';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-512-maskable.png',
  'https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== ARTES).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const isPage = req.mode === 'navigate' || req.url.endsWith('/index.html');
  if (isPage) {
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => // no-cache: sempre confere com o servidor, sem usar a cópia velha do navegador
 { const cp = r.clone(); caches.open(CACHE).then(c => c.put('./index.html', cp)); return r; }).catch(() => caches.match('./index.html')));
    return;
  }
  if (req.url.includes('/artes-prontas.js')) {
    e.respondWith(caches.open(ARTES).then(c => c.match(req).then(hit => hit || fetch(req).then(r => {
      if (r.ok) { const cp = r.clone(); c.keys().then(ks => Promise.all(ks.map(k => c.delete(k)))).then(() => c.put(req, cp)); } return r; }))));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok || r.type === 'opaque') { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return r; })));
});
