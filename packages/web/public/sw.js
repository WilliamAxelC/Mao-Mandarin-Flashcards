/**
 * Mao Mandarin (猫) Progressive Web App Service Worker
 * Ancient Chinese Temple Spaced Repetition Flashcards & Pedagogical AI Tutor
 */

const CACHE_VERSION = 'v1.0.0';
const APP_SHELL_CACHE = `mao-app-shell-${CACHE_VERSION}`;
const DYNAMIC_CACHE = `mao-dynamic-${CACHE_VERSION}`;
const API_CACHE = `mao-api-${CACHE_VERSION}`;
const FONTS_CACHE = `mao-fonts-${CACHE_VERSION}`;
const AUDIO_CACHE = `mao-audio-${CACHE_VERSION}`;

const EXPECTED_CACHES = [
  APP_SHELL_CACHE,
  DYNAMIC_CACHE,
  API_CACHE,
  FONTS_CACHE,
  AUDIO_CACHE,
];

// Core App Shell Assets for instant offline launch
const APP_SHELL_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/icons/apple-touch-icon.png',
  '/icons/icon.svg',
  '/icons/icon-maskable.svg',
  '/temple/favicon.png',
  '/temple/img-1.svg',
  '/temple/img-2.svg',
  '/temple/img-3.svg',
  '/temple/img-4.svg',
  '/temple/img-5.svg',
  '/temple/img-6.svg',
  '/temple/img-bg.svg',
  '/temple/cloud-1.svg',
  '/temple/cloud-2.svg',
  '/temple/cloud-3.svg',
  '/temple/cloud-4.svg',
  '/temple/cloud-5.svg',
  '/temple/cloud-6.svg',
  '/temple/cloud-7.svg',
  '/temple/cloud-8.svg',
  '/temple/cloud-9.svg',
];

// Install Event: Pre-cache App Shell
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(APP_SHELL_CACHE);
      // Cache assets gracefully so individual 404s don't abort install
      await Promise.allSettled(
        APP_SHELL_ASSETS.map(async (url) => {
          try {
            const response = await fetch(url, { cache: 'no-cache' });
            if (response.ok) {
              await cache.put(url, response);
            }
          } catch (err) {
            console.warn(`[SW] Pre-cache skipped for ${url}:`, err);
          }
        })
      );
      // Force waiting service worker to become active
      await self.skipWaiting();
    })()
  );
});

// Activate Event: Cache Migration & Cleanup
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // Clean up outdated caches
      const cacheNames = await caches.keys();
      await Promise.all(
        cacheNames
          .filter((name) => !EXPECTED_CACHES.includes(name))
          .map((name) => {
            console.log(`[SW] Deleting stale cache: ${name}`);
            return caches.delete(name);
          })
      );
      // Take control of all uncontrolled clients immediately
      await self.clients.claim();
    })()
  );
});

// Helper: Determine if URL belongs to Google Fonts
function isFontRequest(url) {
  return (
    url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com'
  );
}

// Helper: Determine if request is an audio file
function isAudioRequest(url, request) {
  return (
    url.pathname.endsWith('.mp3') ||
    url.pathname.endsWith('.wav') ||
    url.pathname.endsWith('.ogg') ||
    request.destination === 'audio' ||
    url.pathname.includes('/audio')
  );
}

// Helper: Determine if request is an API call
function isApiRequest(url) {
  return (
    url.pathname.startsWith('/api/') ||
    url.pathname.includes('/api/cards') ||
    url.pathname.includes('/api/review') ||
    url.pathname.includes('/api/stats')
  );
}

// Helper: Check if request is for static assets (JS, CSS, images, SVGs)
function isStaticAsset(url) {
  return (
    url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/temple/') ||
    url.pathname.startsWith('/icons/') ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.css') ||
    url.pathname.endsWith('.svg') ||
    url.pathname.endsWith('.png') ||
    url.pathname.endsWith('.jpg') ||
    url.pathname.endsWith('.webp') ||
    url.pathname.endsWith('.ico')
  );
}

// Fetch Event Handler
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Only intercept HTTP/HTTPS GET requests
  if (request.method !== 'GET' || !url.protocol.startsWith('http')) {
    return;
  }

  // 1. Navigation Requests (HTML / Single Page App routes)
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          // Network-first with short timeout for fresh pages
          const networkResponse = await fetch(request);
          if (networkResponse && networkResponse.ok) {
            const cache = await caches.open(DYNAMIC_CACHE);
            cache.put(request, networkResponse.clone());
            return networkResponse;
          }
        } catch (err) {
          // Network failed, try cache
        }
        // Fallback to cached index.html or cached match
        const cachedResponse =
          (await caches.match(request)) || (await caches.match('/index.html'));
        if (cachedResponse) {
          return cachedResponse;
        }
        return new Response('Offline - Mao Mandarin Temple', {
          status: 503,
          statusText: 'Service Unavailable',
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
      })()
    );
    return;
  }

  // 2. Google Fonts: Stale-While-Revalidate / Cache-First
  if (isFontRequest(url)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(FONTS_CACHE);
        const cachedResponse = await cache.match(request);
        if (cachedResponse) {
          // Update in background
          fetch(request)
            .then((networkResponse) => {
              if (networkResponse && (networkResponse.ok || networkResponse.type === 'opaque')) {
                cache.put(request, networkResponse);
              }
            })
            .catch(() => {});
          return cachedResponse;
        }
        try {
          const networkResponse = await fetch(request);
          if (networkResponse && (networkResponse.ok || networkResponse.type === 'opaque')) {
            cache.put(request, networkResponse.clone());
          }
          return networkResponse;
        } catch (err) {
          return cachedResponse || new Response('', { status: 408 });
        }
      })()
    );
    return;
  }

  // 3. Audio & Pronunciation Media: Cache-First with Network Fallback
  if (isAudioRequest(url, request)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(AUDIO_CACHE);
        const cachedResponse = await cache.match(request);
        if (cachedResponse) {
          return cachedResponse;
        }
        try {
          const networkResponse = await fetch(request);
          if (networkResponse && networkResponse.ok) {
            cache.put(request, networkResponse.clone());
          }
          return networkResponse;
        } catch (err) {
          return cachedResponse || new Response(null, { status: 404 });
        }
      })()
    );
    return;
  }

  // 4. API Requests: Network-First with Offline Cache Fallback
  if (isApiRequest(url)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(API_CACHE);
        try {
          // Set a 3.5-second timeout for API network requests
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 3500);

          const networkResponse = await fetch(request, {
            signal: controller.signal,
          });
          clearTimeout(timeoutId);

          if (networkResponse && networkResponse.ok) {
            // Save successful API responses to offline cache
            cache.put(request, networkResponse.clone());
            return networkResponse;
          }
        } catch (err) {
          // Network timed out or failed (offline)
        }

        // Try offline cache fallback
        const cachedApiResponse = await cache.match(request);
        if (cachedApiResponse) {
          // Clone and add header indicating offline cached response
          const headers = new Headers(cachedApiResponse.headers);
          headers.set('X-Mao-Offline', 'true');
          return new Response(cachedApiResponse.body, {
            status: cachedApiResponse.status,
            statusText: cachedApiResponse.statusText,
            headers,
          });
        }

        // Graceful offline fallback JSON
        return new Response(
          JSON.stringify({
            offline: true,
            error: 'Offline mode active',
            message:
              'Unable to reach Mao Temple Sanctuary server. Showing offline state.',
          }),
          {
            status: 503,
            statusText: 'Service Unavailable',
            headers: {
              'Content-Type': 'application/json; charset=utf-8',
              'X-Mao-Offline': 'true',
            },
          }
        );
      })()
    );
    return;
  }

  // 5. Static Assets (JS, CSS, SVGs, Images): Stale-While-Revalidate
  if (isStaticAsset(url) || url.origin === self.location.origin) {
    event.respondWith(
      (async () => {
        // Check App Shell & Dynamic caches
        const cachedResponse =
          (await caches.match(request)) ||
          (await (await caches.open(APP_SHELL_CACHE)).match(request)) ||
          (await (await caches.open(DYNAMIC_CACHE)).match(request));

        const fetchPromise = fetch(request)
          .then(async (networkResponse) => {
            if (networkResponse && networkResponse.ok) {
              const dynamicCache = await caches.open(DYNAMIC_CACHE);
              await dynamicCache.put(request, networkResponse.clone());
            }
            return networkResponse;
          })
          .catch(() => cachedResponse);

        return cachedResponse || fetchPromise;
      })()
    );
    return;
  }

  // 6. Generic Fallback
  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request))
  );
});

// Message Listener for Client Communication
self.addEventListener('message', (event) => {
  if (!event.data) return;

  if (event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }

  if (event.data.type === 'CLEAR_CACHE') {
    caches.keys().then((names) => {
      return Promise.all(names.map((name) => caches.delete(name)));
    });
  }

  if (event.data.type === 'PING') {
    event.ports[0]?.postMessage({
      type: 'PONG',
      version: CACHE_VERSION,
      timestamp: Date.now(),
    });
  }
});
