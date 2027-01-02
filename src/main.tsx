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
      let sawSwUpdate = false;
      const emitUpdateProgress = (
        updatePhase: string,
        downloadProgressPct: number,
        tooltipText?: string
      ) => {
        window.dispatchEvent(
          new CustomEvent('nagah-update-progress', {
            detail: { updatePhase, downloadProgressPct, tooltipText }
          })
        );
      };

      navigator.serviceWorker.addEventListener('message', (event) => {
        const msg = event.data;
        if (!msg || typeof msg !== 'object') return;
        if (msg.type === 'SW_PROGRESS' && msg.updatePhase) {
          sawSwUpdate = true;
          emitUpdateProgress(msg.updatePhase, Number(msg.downloadProgressPct) || 50);
        } else if (msg.type === 'SW_ACTIVATED') {
          if (sawSwUpdate) {
            emitUpdateProgress('installed', 100, 'تم تحديث المنصة بنجاح');
          }
        }
      });

      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => {
          console.log('[PWA] Service Worker active:', reg.scope);

          // Check immediately and whenever window regains focus / online / every 60s (zero API quota)
          const triggerSwCheck = () => {
            try { reg.update().catch(() => {}); } catch {}
          };
          triggerSwCheck();
          window.setInterval(triggerSwCheck, 60 * 1000);
          window.addEventListener('focus', triggerSwCheck);
          window.addEventListener('online', triggerSwCheck);
          document.addEventListener('visibilitychange', () => {
            if (!document.hidden) triggerSwCheck();
          });

          // Check for worker updates silently in background
          reg.addEventListener('updatefound', () => {
            const newWorker = reg.installing;
            if (newWorker) {
              if (navigator.serviceWorker.controller) {
                sawSwUpdate = true;
              }
              newWorker.addEventListener('statechange', () => {
                if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                  sawSwUpdate = true;
                  newWorker.postMessage({ type: 'SKIP_WAITING' });
                }
              });
            }
          });
        })
        .catch((err) => console.error('[PWA] Registration failed:', err));

      // Reload silently ONLY when a new Service Worker assumed control and student is NOT taking an exam
      let refreshing = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        const busyInExam =
          window.location.pathname.includes('/exam') ||
          document.documentElement.dataset.examActive === 'true' ||
          Boolean(document.querySelector('[data-no-autofit="true"]')) ||
          Boolean(document.querySelector('[data-exam-active="true"]'));
        if (sawSwUpdate && !refreshing && !busyInExam) {
          refreshing = true;
          window.setTimeout(() => window.location.reload(), 300);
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

// Fallback live-deploy watcher: catches new GitHub/Cloud builds even on kiosks/browsers without an active Service Worker
if (typeof window !== 'undefined') {
  const host = window.location.hostname || '';
  const isPreviewOrLocal =
    host.includes('ais-dev') ||
    host.includes('ais-pre') ||
    host === 'localhost' ||
    host === '127.0.0.1';

  if (import.meta.env.PROD && !isPreviewOrLocal) {
    const extractEntryScript = (html: string): string | null => {
      const m = html.match(/src=["'](\/assets\/index-[^"']+\.js)["']/i);
      return m ? m[1] : null;
    };

    const getCurrentEntryScript = (): string | null => {
      const scripts = document.querySelectorAll('script[src*="/assets/index-"]');
      for (const s of Array.from(scripts)) {
        const src = s.getAttribute('src');
        if (src) {
          try {
            return new URL(src, window.location.origin).pathname;
          } catch {
            return src;
          }
        }
      }
      return null;
    };

    const initialEntry = getCurrentEntryScript();
    if (initialEntry) {
      let pendingReload = false;
      let checking = false;

      const isBusyAnswering = (): boolean => {
        try {
          if (window.location.pathname.includes('/exam')) return true;
          if (document.documentElement.dataset.examActive === 'true') return true;
          if (document.querySelector('[data-no-autofit="true"]')) return true;
          if (document.querySelector('[data-exam-active="true"]')) return true;
        } catch {}
        return false;
      };

      const applyPendingReload = () => {
        if (!pendingReload) return;
        if (isBusyAnswering()) return;
        window.setTimeout(() => window.location.reload(), 300);
      };

      const checkLatestBuild = async () => {
        if (checking || document.hidden || !navigator.onLine) return;
        if (pendingReload) {
          applyPendingReload();
          return;
        }
        checking = true;
        try {
          const res = await fetch(`/?_v=${Date.now()}`, {
            cache: 'no-store',
            headers: { 'Cache-Control': 'no-cache' }
          });
          if (!res.ok) return;
          const html = await res.text();
          const latestEntry = extractEntryScript(html);
          if (latestEntry && latestEntry !== initialEntry) {
            pendingReload = true;
            applyPendingReload();
          }
        } catch {
          // Ignore transient offline/network errors silently
        } finally {
          checking = false;
        }
      };

      window.setInterval(checkLatestBuild, 90 * 1000);
      window.setInterval(() => {
        if (pendingReload) applyPendingReload();
      }, 15 * 1000);
      window.addEventListener('focus', checkLatestBuild);
      window.addEventListener('online', checkLatestBuild);
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) checkLatestBuild();
      });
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


