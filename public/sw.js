/**
 * Progressive Web App Service Worker for Nagah Training Center Portal
 * Full offline support for static shell & assets; network-only for /api/* (never caches sensitive API data).
 */

const CACHE_NAME = 'nagah-pwa-v25-safe-response';
const OFFLINE_FALLBACK_URL = '/index.html';

// Always hand event.respondWith a real Response object (never undefined/null),
// preventing "TypeError: Failed to convert value to 'Response'".
function makeOfflineResponse(kind = 'text', status = 504) {
  if (kind === 'json') {
    return new Response(
      JSON.stringify({
        success: false,
        offline: true,
        error: 'تعذر الاتصال بالخادم (وضع عدم الاتصال)',
        message: 'تعذر الاتصال بالخادم حالياً — يرجى المحاولة عند عودة الاتصال'
      }),
      { status: 503, headers: { 'Content-Type': 'application/json; charset=utf-8' } }
    );
  }
  if (kind === 'empty') {
    return new Response('', { status, statusText: 'Offline' });
  }
  return new Response(
    '<!DOCTYPE html><html dir="rtl"><body style="font-family:sans-serif;text-align:center;padding:50px;"><h2>مركز النجاح للتدريب</h2><p>أنت حالياً في وضع عدم الاتصال. يرجى المحاولة مرة أخرى عند توفر الاتصال بالإنترنت.</p></body></html>',
    { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
  );
}

function safeCachePut(requestKey, response) {
  try {
    if (!response || !response.ok) return Promise.resolve();
    const clone = response.clone();
    return caches
      .open(CACHE_NAME)
      .then((cache) => cache.put(requestKey, clone))
      .catch(() => {});
  } catch {
    return Promise.resolve();
  }
}

const PRECACHE_ASSETS = [
  '/manifest.json?v=4',
  '/manifest-kiosk.json?v=4',
  '/manifest-admin.json?v=4',
  '/manifest-trainer.json?v=4',
  '/manifest-student.json?v=4',
  '/manifest-parent.json?v=4',
  '/logo.png',
  '/icon-192.png?v=3',
  '/icon-512.png?v=3',
  '/icon-maskable-192.png?v=3',
  '/icon-maskable-512.png?v=3',
  '/favicon.ico?v=3'
];

function isPreviewOrigin() {
  try {
    const h = (self.location && self.location.hostname) || '';
    return h.indexOf('ais-dev') !== -1 || h.indexOf('ais-pre') !== -1 || h === 'localhost' || h === '127.0.0.1';
  } catch {
    return false;
  }
}

// Listen for explicit skip waiting request from client
self.addEventListener('message', (event) => {
  if (event.data && (event.data.type === 'SKIP_WAITING' || event.data === 'skipWaiting')) {
    self.skipWaiting();
  }
});

// Install Event - Precache core app shell and immediately skip waiting
self.addEventListener('install', (event) => {
  self.skipWaiting();
  if (isPreviewOrigin()) return;
  const broadcastProgress = (updatePhase, downloadProgressPct) =>
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((list) => {
        list.forEach((client) => {
          try {
            client.postMessage({
              type: 'SW_PROGRESS',
              updatePhase,
              downloadProgressPct,
              version: CACHE_NAME
            });
          } catch {}
        });
      })
      .catch(() => {});

  event.waitUntil(
    broadcastProgress('downloading', 55).then(() =>
      caches
        .open(CACHE_NAME)
        .then((cache) =>
          cache.addAll(PRECACHE_ASSETS).catch((err) => {
            console.warn('Pre-cache warning:', err);
          })
        )
        .then(() => broadcastProgress('installing', 92))
    )
  );
});

// Activate Event - Clean old caches, self-destruct on preview hosts, and claim all clients immediately
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      const preview = isPreviewOrigin();
      return Promise.all(
        keys.map((key) => {
          if (preview || key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim()).then(async () => {
      const preview = isPreviewOrigin();
      const clientsList = await self.clients.matchAll({ type: 'window' });
      clientsList.forEach((client) => {
        client.postMessage({
          type: preview ? 'SW_FORCE_RELOAD' : 'SW_ACTIVATED',
          version: CACHE_NAME
        });
      });
      if (preview && self.registration && typeof self.registration.unregister === 'function') {
        await self.registration.unregister().catch(() => {});
      }
    })
  );
});

// Fetch Event - Strict Network-First for HTML/JS so updates are instantaneous; Cache fallback for offline
self.addEventListener('fetch', (event) => {
  if (!event.request || event.request.method !== 'GET') return;
  if (!event.request.url || !event.request.url.startsWith('http')) return;
  if (isPreviewOrigin()) return;

  const requestUrl = new URL(event.request.url);
  // Never intercept third-party / cross-origin requests (Firestore, fonts CDN, Vercel analytics...)
  if (requestUrl.origin !== self.location.origin) return;

  // Skip Vite HMR websocket and internal dev reload queries
  if (
    requestUrl.pathname.includes('/@vite/') ||
    requestUrl.pathname.includes('/@react-refresh')
  ) {
    return;
  }

  // 1. API Requests -> Strictly Network-Only with bounded timeout and HTML-fallback guard
  // (never cache sensitive API payloads; never hang forever on slow/dead API or treat SPA index.html as data)
  if (requestUrl.pathname.startsWith('/api/') || requestUrl.pathname === '/api') {
    event.respondWith(
      (async () => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 15000);
        try {
          const response = await fetch(event.request, { signal: controller.signal });
          const ct = String((response && response.headers && response.headers.get('content-type')) || '').toLowerCase();
          if (!response) return makeOfflineResponse('json');
          if (response.ok && ct.includes('text/html')) return makeOfflineResponse('json');
          return response;
        } catch {
          return makeOfflineResponse('json');
        } finally {
          clearTimeout(timer);
        }
      })()
    );
    return;
  }

  // 2. Navigation / Document requests -> Network-First with 4s timeout fallback so slow mobile never hangs
  if (event.request.mode === 'navigate' || event.request.destination === 'document') {
    event.respondWith(
      (async () => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 4000);
        try {
          const response = await fetch(new Request(event.request, { cache: 'no-store' }), { signal: controller.signal });
          clearTimeout(timer);
          if (response && response.status === 200) {
            safeCachePut(event.request, response);
          }
          return response || makeOfflineResponse('html');
        } catch {
          clearTimeout(timer);
          try {
            const cachedDoc = await caches.match(event.request);
            if (cachedDoc) return cachedDoc;
            const fallback = await caches.match(OFFLINE_FALLBACK_URL);
            if (fallback) return fallback;
          } catch {}
          return makeOfflineResponse('html');
        }
      })()
    );
    return;
  }

  // 3. Immutable hashed Vite /assets/*.js and /assets/*.css -> Cache-First (instant repeat boots, always fresh via HTML hash)
  if (requestUrl.pathname.startsWith('/assets/') && requestUrl.pathname.match(/\.(js|css|mjs)$/)) {
    event.respondWith(
      caches
        .match(event.request)
        .catch(() => null)
        .then((cached) => {
          if (cached) return cached;
          return fetch(event.request)
            .then((networkResponse) => {
              if (networkResponse && networkResponse.status === 200) {
                safeCachePut(event.request, networkResponse);
              }
              return networkResponse || makeOfflineResponse('empty');
            })
            .catch(() => makeOfflineResponse('empty'));
        })
    );
    return;
  }

  // 3b. Non-hashed Scripts & CSS -> Network-First with Cache Fallback
  if (requestUrl.pathname.match(/\.(js|css|mjs)$/)) {
    event.respondWith(
      fetch(event.request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            safeCachePut(event.request, networkResponse);
          }
          return networkResponse || makeOfflineResponse('empty');
        })
        .catch(() =>
          caches
            .match(event.request)
            .catch(() => null)
            .then((cached) => cached || makeOfflineResponse('empty'))
        )
    );
    return;
  }

  // 4. Media & Static images/fonts -> Cache First with background refresh
  if (
    requestUrl.pathname.match(/\.(png|jpg|jpeg|svg|gif|ico|webp|woff2|woff|ttf)$/)
  ) {
    event.respondWith(
      caches
        .match(event.request)
        .catch(() => null)
        .then((cachedResponse) => {
          if (cachedResponse) {
            fetch(event.request)
              .then((networkResponse) => {
                if (networkResponse && networkResponse.status === 200) {
                  safeCachePut(event.request, networkResponse);
                }
              })
              .catch(() => {});
            return cachedResponse;
          }
          return fetch(event.request)
            .then((networkResponse) => {
              if (networkResponse && networkResponse.status === 200) {
                safeCachePut(event.request, networkResponse);
              }
              return networkResponse || makeOfflineResponse('empty');
            })
            .catch(() => makeOfflineResponse('empty'));
        })
    );
    return;
  }
});

// Background Sync Handler for offline submissions
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-offline-tasks' || event.tag === 'sync-nagah-data') {
    event.waitUntil(
      self.clients.matchAll().then((clients) => {
        clients.forEach((client) => {
          client.postMessage({ type: 'SYNC_TRIGGERED' });
        });
      })
    );
  }
});

// Push Notifications Handler
self.addEventListener('push', (event) => {
  let payload = { title: 'مركز النجاح للتدريب', body: 'تنبيه جديد من المنصة الذكية', icon: '/icon-192.png' };
  try {
    if (event.data) payload = event.data.json();
  } catch {}

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: payload.icon || '/icon-192.png',
      badge: '/icon-192.png',
      dir: 'rtl',
      data: payload.url || '/'
    })
  );
});

// Notification Click Handler
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((clients) => {
      for (const client of clients) {
        if (client.url === targetUrl && 'focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
