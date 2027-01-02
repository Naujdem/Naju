// Deja Naju guardada en el celular para jugar sin datos (igual que en Candileja).
// Con internet trae la versión nueva; sin internet (o si tarda mucho) usa la guardada.
// Al cambiar cualquier archivo, sube este número.
const CACHE = 'naju-v18';
const ARCHIVOS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/estilo.css',
  'js/app.js',
  'js/arte.js',
  'js/datos.js',
  'js/config.js',
  'js/realtime.js',
  'js/transporte.js',
  'js/sala.js',
  'js/naval-logica.js',
  'js/naval.js',
  'js/cuatro-logica.js',
  'js/cuatro.js',
  'js/memoria-logica.js',
  'js/memoria.js',
  'js/qr.js',
  'js/lobby.js',
  'js/juntos.js',
  'js/hockey.js',
  'js/hockey-logica.js',
  'js/hockey-red.js',
  'js/hockey-red-logica.js',
  'js/reflejos-logica.js',
  'js/reflejos.js',
  'js/puestos.js',
  'js/huye-logica.js',
  'js/huye.js',
  'js/espantada-logica.js',
  'js/espantada.js',
  'js/mesa.js',
  'js/naipe51-logica.js',
  'js/naipe.js',
  'js/carta.js',
  'js/continental-logica.js',
  'js/continental.js',
  'js/tute-logica.js',
  'js/tute.js',
  'js/domino-logica.js',
  'js/domino.js',
  'js/parques-logica.js',
  'js/parques.js',
  'js/stop-logica.js',
  'js/stop.js',
  'js/dibujo-logica.js',
  'js/dibujo.js',
  'js/tejo-logica.js',
  'js/tejo.js',
  'js/juegos.js',
  'js/sonido.js',
  'lib/pixel.woff2',
  'lib/qrcode.js',
  'lib/jsqr.js',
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
