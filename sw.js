/* Service worker OPCIONAL: permite abrir o app sem internet.
   Basta colocar este arquivo na mesma pasta do index.html (em HTTPS). */
const CACHE = 'colecao-ygo-v1';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', './index.html'])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(chaves => Promise.all(chaves.filter(k => k !== CACHE && k !== 'colecao-ygo-imagens').map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  const guardar = res => {
    if (res && res.ok) { const copia = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); }
    return res;
  };
  if (url.origin === location.origin) {
    // Página: tenta a rede primeiro (pega atualizações), cai no cache se offline
    e.respondWith(fetch(e.request).then(guardar).catch(() =>
      caches.match(e.request).then(r => r || caches.match('./index.html'))));
  } else if (url.hostname === 'images.ygoprodeck.com') {
    // Miniaturas: cache primeiro, para aparecerem offline (resposta "opaca", sem CORS)
    e.respondWith(caches.open('colecao-ygo-imagens').then(c => c.match(e.request).then(r => r ||
      fetch(e.request).then(res => { if (res.ok || res.type === 'opaque') c.put(e.request, res.clone()); return res; }))));
  } else if (url.hostname === 'cdn.jsdelivr.net') {
    // Tesseract.js e dados do OCR: cache primeiro (arquivos versionados)
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(guardar)));
  }
  // API do YGOPRODeck e imagens: o próprio app já faz cache no IndexedDB
});
