import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

// Universal safety polyfills for device enumeration and legacy components
if (typeof window !== 'undefined') {
  if (!(window as any).loadDevices) {
    (window as any).loadDevices = async () => {
      try {
        const res = await fetch('/api/devices').then(r => r.json()).catch(() => []);
        return Array.isArray(res) ? res : [];
      } catch {
        return [];
      }
    };
  }
}

// PWA Service Worker management & auto-update recovery
if (typeof window !== 'undefined') {
  (window as any).purgeNagahPwaCacheAndReload = async () => {
    try {
      if ('serviceWorker' in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        for (const reg of registrations) {
          await reg.unregister();
        }
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        for (const key of keys) {
          await caches.delete(key);
        }
      }
      sessionStorage.clear();
      localStorage.removeItem('nagah_offline_cache_v1');
    } catch (e) {
      console.warn('Cache purge error:', e);
    } finally {
      window.location.reload();
    }
  };
}

if ('serviceWorker' in navigator) {
  const host = window.location.hostname || '';
  const isPreviewOrLocal =
    host.includes('ais-dev') ||
    host.includes('ais-pre') ||
    host === 'localhost' ||
    host === '127.0.0.1';

  if (import.meta.env.PROD && !isPreviewOrLocal) {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => {
          console.log('[PWA] Service Worker active:', reg.scope);

          // Check immediately and whenever window regains focus / every 5 min (zero API quota)
          const triggerSwCheck = () => {
            try { reg.update().catch(() => {}); } catch {}
          };
          triggerSwCheck();
          window.setInterval(triggerSwCheck, 5 * 60 * 1000);
          document.addEventListener('visibilitychange', () => {
            if (!document.hidden) triggerSwCheck();
          });

          // Check for worker updates
          reg.addEventListener('updatefound', () => {
            const newWorker = reg.installing;
            if (newWorker) {
              newWorker.addEventListener('statechange', () => {
                if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                  console.log('[PWA] New version detected, updating immediately...');
                  newWorker.postMessage({ type: 'SKIP_WAITING' });
                }
              });
            }
          });
        })
        .catch((err) => console.error('[PWA] Registration failed:', err));

      // Reload smoothly when new Service Worker assumes control
      let refreshing = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!refreshing) {
          refreshing = true;
          window.location.reload();
        }
      });
    });
  } else {
    // In dev / shared preview (ais-dev / ais-pre) mode, ensure clean state without stale Service Worker caches
    navigator.serviceWorker.getRegistrations().then((registrations) => {
      for (const reg of registrations) {
        reg.unregister().catch(() => {});
      }
    }).catch(() => {});
    if ('caches' in window) {
      caches.keys().then((keys) => {
        for (const key of keys) {
          caches.delete(key).catch(() => {});
        }
      }).catch(() => {});
    }
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary fallbackTitle="حدث خطأ في واجهة المنصة">
      <App />
    </ErrorBoundary>
  </StrictMode>,
);


