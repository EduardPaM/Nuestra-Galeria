// Guarda la app en el teléfono para que abra sin conexión.
const V = 'galeria-1e8bf06f';
const BASE = ['./', 'manifest.webmanifest', 'icons/icon-192.png', 'nube.js', 'firebase-config.js', 'vendor/firebase/firebase.min.js', 'vendor/three/three.module.min.js', 'vendor/three/RoomEnvironment.js', 'vendor/three/BufferGeometryUtils.js'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(V).then(c => c.addAll(BASE.map(u => new Request(u, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('galeria-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
const guarda = async (req, res) => { if (res.ok) { const c = await caches.open(V); await c.put(req, res.clone()); } return res; };
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  const mia = u.origin === location.origin && u.pathname.startsWith(new URL('./', location).pathname), letra = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (!mia && !letra) return;
  if (r.mode === 'navigate') { // la página: primero la red, para recibir mejoras; sin conexión, la copia
    e.respondWith(fetch(r).then(x => x.ok ? guarda('./', x) : x).catch(() => caches.match('./'))); return;
  }
  e.respondWith(caches.match(r).then(x => x || fetch(r).then(y => guarda(r, y)))); // lo demás: primero la copia
});
