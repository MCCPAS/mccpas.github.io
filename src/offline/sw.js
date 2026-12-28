// Offline support. The three placeholders are filled in by astro.config.mjs at build time.
const VERSION = '__VERSION__', FILES = '__FILES__', BASE = '__BASE__';
const CORE = `pas-core-${VERSION}`, PHOTOS = 'pas-photos';

self.addEventListener('install', (e) => {
  self.skipWaiting();
  // One missing file must not stop the rest from being saved.
  e.waitUntil(caches.open(CORE).then((c) => Promise.allSettled(FILES.map((f) => c.add(new Request(f, { cache: 'no-cache' }))))));
});
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('pas-core-') && k !== CORE) await caches.delete(k);
  await self.clients.claim();
})()));

async function page(request) {
  const saved = async () => {
    const url = new URL(request.url), path = url.pathname.replace(/\.html$/, '');
    return (await caches.match(path, { ignoreSearch: true })) || (await caches.match(`${BASE}/404`));
  };
  // Fresh when online; the saved copy after three seconds or when offline.
  const slow = new Promise((r) => setTimeout(r, 3000)).then(saved);
  const net = fetch(request);
  net.catch(() => {});
  try { return (await Promise.race([net, slow])) || (await net); } catch { return (await saved()) || Response.error(); }
}
async function file(request, isPhoto) {
  const hit = await caches.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok && isPhoto) {
    const c = await caches.open(PHOTOS), copy = res.clone();
    c.put(request, copy).then(async () => { const k = await c.keys(); if (k.length > 60) await c.delete(k[0]); }).catch(() => {});
  }
  return res;
}
self.addEventListener('fetch', (e) => {
  const { request } = e, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(BASE)) return;
  if (request.mode === 'navigate') e.respondWith(page(request));
  else if (/\/_astro\/|\/icons\/|\.(png|jpe?g|svg|webp|avif)$/.test(url.pathname)) e.respondWith(file(request, /\.(png|jpe?g|webp|avif)$/.test(url.pathname)));
});
