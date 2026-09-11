// T&A Industrial Service - Service Worker
const CACHE_NAME = 'ta-service-v4-emblem';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/favicon.png',
  '/logo.svg',
  '/logo.png',
  '/apple-touch-icon.png',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-192.png',
  '/icon-maskable-512.png'
];

// Install Event: Precaching App Shell and skip waiting immediately
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[T&A SW v4] Precaching static assets for offline operation');
      return cache.addAll(STATIC_ASSETS).catch((err) => {
        console.warn('[T&A SW v4] Pre-cache warning:', err);
      });
    })
  );
});

// Activate Event: Cleanup ALL old caches and take immediate control
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((name) => {
          if (name !== CACHE_NAME) {
            console.log('[T&A SW v4] Removing outdated cache:', name);
            return caches.delete(name);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch Event: Network-First Strategy to ensure clients always see latest code
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Skip non-GET requests and browser extensions
  if (event.request.method !== 'GET' || !url.protocol.startsWith('http')) {
    return;
  }

  // Network-First with offline cache fallback for all requests
  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      })
      .catch(async () => {
        // Fallback to cache when offline
        const cachedResponse = await caches.match(event.request);
        if (cachedResponse) {
          return cachedResponse;
        }

        // If navigation request and offline, serve cached SPA root
        if (event.request.mode === 'navigate') {
          const cachedIndex = await caches.match('/') || await caches.match('/index.html');
          if (cachedIndex) return cachedIndex;
          return new Response('Offline - T&A Industrial Service', {
            headers: { 'Content-Type': 'text/html; charset=utf-8' }
          });
        }

        return new Response('Rede indisponível', { status: 503, statusText: 'Offline' });
      })
  );
});

// Listen for messages from client
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
