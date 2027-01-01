// Deja Naju guardada en el celular para jugar sin datos (igual que en Candileja).
// Con internet trae la versión nueva; sin internet (o si tarda mucho) usa la guardada.
// Al cambiar cualquier archivo, sube este número.
const CACHE = 'naju-v2';
const ARCHIVOS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/estilo.css',
  'js/app.js',
  'js/arte.js',
  'js/datos.js',
  'js/hockey.js',
  'js/hockey-logica.js',
  'js/juegos.js',
  'js/sonido.js',
  'lib/pixel.woff2',
  'iconos/icono-192.png',
  'iconos/icono-512.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS.map(a => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(nombres => Promise.all(nombres.filter(n => n.startsWith('naju') && n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  const red = fetch(request, { cache: 'no-cache' }).then(async r => {
    if (r.ok) await (await caches.open(CACHE)).put(request, r.clone());
    return r;
  });
  const guardada = () => caches.match(request, { ignoreSearch: true });
  const espera = new Promise(listo => setTimeout(listo, 3000)).then(guardada);
  e.respondWith(Promise.race([red, espera.then(r => r ?? red)]).catch(async () => (await guardada()) ?? Response.error()));
  e.waitUntil(red.catch(() => {}));
});
