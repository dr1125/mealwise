// Rede primeiro, para os preços serem os de hoje; sem rede (dentro do supermercado), o que ficou guardado.
const CACHE = 'mealwise';
const FICHEIROS = __FICHEIROS__; // preenchido por scripts/web.mjs
const endereco = (f) => new URL(f, self.registration.scope).href;
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHEIROS.map(endereco))));
});
// Cada dia traz um ficheiro de código novo: os antigos deixam de ser precisos.
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  const atuais = new Set(FICHEIROS.map(endereco));
  for (const k of await cache.keys()) if (!atuais.has(k.url)) await cache.delete(k);
  await clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  const { request: r } = e;
  if (r.method !== 'GET' || !r.url.startsWith(self.registration.scope)) return;
  const pagina = r.mode === 'navigate';
  e.respondWith(fetch(r, pagina ? { cache: 'no-cache' } : undefined).catch(async (erro) => {
    const guardado = await caches.match(pagina ? endereco('./') : r);
    if (guardado) return guardado;
    throw erro;
  }));
});
