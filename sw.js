// Держит приложение в памяти телефона. При каждом обновлении меняй номер в CACHE.
// Большие файлы лежат отдельно, чтобы обновления не скачивали их заново: BIG меняй, только когда меняются они.
const CACHE = 'pushups-3', BIG = 'pushups-big-1';
const FILES = ['./', 'app.js', 'counter.js', 'monsters.js', 'progress.js', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png'];
const BIG_FILES = ['vision.js', 'vision_wasm_internal.js', 'vision_wasm_internal.wasm', 'pose-model.json'];
async function install() {
  const big = await caches.open(BIG);
  for (const f of BIG_FILES) {
    if (await big.match(f)) continue;
    const old = await caches.match(f);
    if (old) await big.put(f, old); else await big.add(f);
  }
  await (await caches.open(CACHE)).addAll(FILES.map(f => new Request(f, { cache: 'reload' })));
  await self.skipWaiting();
}
async function activate() {
  for (const k of await caches.keys()) if (k.startsWith('pushups-') && k !== CACHE && k !== BIG) await caches.delete(k);
  await self.clients.claim();
}
self.addEventListener('install', e => e.waitUntil(install()));
self.addEventListener('activate', e => e.waitUntil(activate()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});
