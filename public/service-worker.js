/* Mandairy Production Service Worker
 * - Cache-first for static assets & icons
 * - Network-first for HTML navigation with offline.html fallback
 * - Strictly skips /api/*, auth headers, Firebase/Google Auth, and Razorpay endpoints
 */

const CACHE_VERSION = 'v1.0.0';
const STATIC_CACHE = `mandairy-static-${CACHE_VERSION}`;
const PAGE_CACHE = `mandairy-pages-${CACHE_VERSION}`;

const PRECACHE_URLS = [
  '/',
  '/offline.html',
  '/manifest.json',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/apple-touch-icon.png',
  '/assets/aistudio/image_d8cd64fb.png',
];

const BYPASS_HOST_PATTERNS = [
  'identitytoolkit.googleapis.com',
  'securetoken.googleapis.com',
  'accounts.google.com',
  'firestore.googleapis.com',
  'firebaseinstallations.googleapis.com',
  'generativelanguage.googleapis.com',
  'razorpay.com',
  'api.razorpay.com',
  'checkout.razorpay.com',
];

function shouldBypassRequest(request, url) {
  if (request.method !== 'GET') return true;
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return true;

  // Never cache private API data, auth tokens, or payment responses
  if (url.pathname.startsWith('/api/')) return true;
  if (request.headers.has('Authorization')) return true;

  // Never interfere with Vite dev HMR modules
  if (
    url.pathname.startsWith('/@') ||
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/node_modules/')
  ) {
    return true;
  }

  for (let i = 0; i < BYPASS_HOST_PATTERNS.length; i += 1) {
    if (url.hostname.includes(BYPASS_HOST_PATTERNS[i])) {
      return true;
    }
  }

  return false;
}

function isStaticAsset(request, url) {
  const dest = request.destination;
  if (dest === 'style' || dest === 'script' || dest === 'image' || dest === 'font' || dest === 'manifest') {
    return true;
  }
  return /\.(?:js|css|png|jpg|jpeg|webp|svg|ico|woff|woff2|json)$/i.test(url.pathname);
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_URLS.map((assetUrl) =>
            cache.add(new Request(assetUrl, { cache: 'reload' }))
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  const validCaches = new Set([STATIC_CACHE, PAGE_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames.map((name) => {
            if (!validCaches.has(name)) {
              return caches.delete(name);
            }
            return Promise.resolve(false);
          })
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  if (shouldBypassRequest(request, url)) {
    return;
  }

  // Strategy 1: Network-first for document navigations with offline.html fallback
  if (request.mode === 'navigate' || (request.headers.get('accept') || '').includes('text/html')) {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.ok && url.origin === self.location.origin) {
            const copy = networkResponse.clone();
            caches.open(PAGE_CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return networkResponse;
        })
        .catch(async () => {
          const cachedPage = await caches.match(request);
          if (cachedPage) return cachedPage;

          const offlinePage = await caches.match('/offline.html');
          if (offlinePage) return offlinePage;

          const cachedRoot = await caches.match('/');
          if (cachedRoot) return cachedRoot;

          return new Response('You are currently offline.', {
            status: 503,
            statusText: 'Service Unavailable',
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
          });
        })
    );
    return;
  }

  // Strategy 2: Cache-first (with background refresh for JS/CSS) on static assets & fonts
  if (isStaticAsset(request, url)) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        const networkFetch = fetch(request)
          .then((networkResponse) => {
            if (
              networkResponse &&
              (networkResponse.ok || networkResponse.type === 'opaque')
            ) {
              const copy = networkResponse.clone();
              caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy)).catch(() => {});
            }
            return networkResponse;
          })
          .catch(() => null);

        if (cachedResponse) {
          // Keep JS/CSS bundles fresh when a new deployment goes live
          if (request.destination === 'script' || request.destination === 'style') {
            event.waitUntil(networkFetch);
          }
          return cachedResponse;
        }

        return networkFetch.then((res) => {
          if (res) return res;
          return new Response('', { status: 504, statusText: 'Gateway Timeout' });
        });
      })
    );
  }
});
