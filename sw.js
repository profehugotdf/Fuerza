// Service Worker de Fuerza — deja la app usable sin conexión (modo avión,
// gimnasios sin señal). Estrategia: cache-first con actualización en segundo
// plano — sirve lo cacheado al toque, y si hay red disponible guarda una
// copia fresca para la próxima vez.
//
// ⚠️ IMPORTANTE al subir una versión nueva de index.html: cambiar el número
// de acá abajo (v1 -> v2, etc.). Si no se cambia, los celulares que ya
// tengan la app cacheada van a seguir viendo la versión vieja indefinidamente
// — es lo que hace que la actualización realmente les llegue.
const CACHE_NAME = 'fuerza-cache-v1';
const ARCHIVOS_CACHEAR = ['./', './index.html', './manifest.json', './icon.svg'];

self.addEventListener('install', (event) => {
  self.skipWaiting(); // no esperar a que se cierren las pestañas viejas para activar la versión nueva
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ARCHIVOS_CACHEAR))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((nombres) => Promise.all(
        nombres.filter((n) => n !== CACHE_NAME).map((n) => caches.delete(n))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if(event.request.method !== 'GET') return; // no interceptar nada que no sea una lectura simple

  event.respondWith(
    caches.match(event.request).then((respuestaCacheada) => {
      const buscarEnRed = fetch(event.request)
        .then((respuestaRed) => {
          if(respuestaRed && respuestaRed.status === 200 && respuestaRed.type === 'basic'){
            const copia = respuestaRed.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copia));
          }
          return respuestaRed;
        })
        .catch(() => {
          // sin red y sin nada en cache para esto: si pidieron una página,
          // devolver el index cacheado como último respaldo
          if(event.request.mode === 'navigate') return caches.match('./index.html');
        });

      return respuestaCacheada || buscarEnRed;
    })
  );
});
