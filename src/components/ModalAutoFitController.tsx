import React, { useEffect, useRef, useState } from 'react';
import { ZoomIn, ZoomOut, Maximize2, Minimize2, X } from 'lucide-react';

/**
 * Universal Modal Auto-Fit & Zoom Controller
 * - Automatically detects open popup/modal dialogs across ALL portals.
 * - Avoids resetting internal scroll position while users type, filter, or interact inside an open modal.
 * - Uses visualViewport + scrollIntoView handling so mobile keyboards never clip focused inputs or jump to top.
 * - Lets users zoom in/out freely (+ / - buttons, Ctrl+Wheel / Trackpad pinch), minimize the bar, or close the active modal cleanly.
 */
export const ModalAutoFitController: React.FC = () => {
  const [hasActiveModal, setHasActiveModal] = useState(false);
  const [displayZoomPct, setDisplayZoomPct] = useState(100);
  const [isManualZoom, setIsManualZoom] = useState(false);
  const [isBarMinimized, setIsBarMinimized] = useState(false);

  const userZoomRef = useRef(1);
  const activeDialogRef = useRef<HTMLElement | null>(null);
  const isApplyingRef = useRef(false);
  const rafTimerRef = useRef<number | null>(null);
  const lastViewportRef = useRef<{ w: number; h: number }>({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720
  });

  const syncVisualViewportHeight = () => {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    const vvH = window.visualViewport?.height || window.innerHeight || 720;
    document.documentElement.style.setProperty('--nagah-vv-h', `${Math.round(vvH)}px`);
  };

  const isExcludedBackdrop = (el: HTMLElement): boolean => {
    if (!el || !el.classList) return true;
    if (el.id === 'app-root-container') return true;
    if (el.dataset.noAutofit === 'true' || el.dataset.nagahZoomBar === 'true') return true;
    if (
      el.classList.contains('portal-root-shell') ||
      el.classList.contains('toast-container') ||
      el.classList.contains('pointer-events-none') ||
      el.classList.contains('nagah-confetti-piece')
    ) {
      return true;
    }
    const cls = typeof el.className === 'string' ? el.className : '';
    if (cls.includes('justify-end') && !cls.includes('justify-center')) return true;
    if (cls.includes('flex-col') && cls.includes('h-[100dvh]')) return true;

    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.pointerEvents === 'none') {
      return true;
    }

    const isDialogRole = el.getAttribute('role') === 'dialog' || el.getAttribute('aria-modal') === 'true';
    const isCenteredFlexOverlay =
      style.display === 'flex' &&
      (cls.includes('justify-center') || cls.includes('items-center') || cls.includes('backdrop'));
    if (!isDialogRole && !isCenteredFlexOverlay) {
      return true;
    }
    return false;
  };

  const findDialogInsideBackdrop = (backdrop: HTMLElement): HTMLElement | null => {
    const children = Array.from(backdrop.children) as HTMLElement[];
    for (const child of children) {
      if (!child || child.dataset?.nagahZoomBar === 'true' || child.dataset?.noAutofit === 'true') continue;
      const cls = typeof child.className === 'string' ? child.className : '';
      if (cls.includes('pointer-events-none') || cls.includes('min-h-screen') || cls.includes('min-h-[100dvh]')) continue;
      const style = window.getComputedStyle(child);
      if (style.display === 'none' || style.position === 'fixed') continue;
      if (
        cls.includes('h-full w-full') ||
        (child.offsetWidth >= window.innerWidth - 8 && child.offsetHeight >= window.innerHeight - 8 && !cls.includes('max-w-'))
      ) {
        return null;
      }
      return child;
    }
    return null;
  };

  const captureScrollPositions = (backdrop: HTMLElement, dialog: HTMLElement) => {
    const snapshots: Array<{ el: HTMLElement; top: number; left: number }> = [];
    const consider = (el: HTMLElement) => {
      if (el.scrollTop > 0 || el.scrollLeft > 0) {
        snapshots.push({ el, top: el.scrollTop, left: el.scrollLeft });
      }
    };
    consider(backdrop);
    consider(dialog);
    const descendants = dialog.querySelectorAll('*');
    for (let i = 0; i < descendants.length; i++) {
      const node = descendants[i] as HTMLElement;
      if (node.scrollTop > 0 || node.scrollLeft > 0) {
        snapshots.push({ el: node, top: node.scrollTop, left: node.scrollLeft });
      }
    }
    return snapshots;
  };

  const restoreScrollPositions = (snapshots: Array<{ el: HTMLElement; top: number; left: number }>) => {
    for (const snap of snapshots) {
      if (snap.el && snap.el.isConnected) {
        snap.el.scrollTop = snap.top;
        snap.el.scrollLeft = snap.left;
      }
    }
  };

  const findTopModal = (): { topBackdrop: HTMLElement | null; topDialog: HTMLElement | null } => {
    const candidates = Array.from(
      document.querySelectorAll('div.fixed.inset-0, [role="dialog"]')
    ) as HTMLElement[];

    let topBackdrop: HTMLElement | null = null;
    let topDialog: HTMLElement | null = null;
    let topZ = -1;

    for (const el of candidates) {
      if (isExcludedBackdrop(el)) continue;
      const dialog = findDialogInsideBackdrop(el);
      if (!dialog) continue;

      const z = parseInt(window.getComputedStyle(el).zIndex || '0', 10);
      const effectiveZ = Number.isFinite(z) ? z : 0;
      if (effectiveZ >= topZ) {
        topZ = effectiveZ;
        topBackdrop = el;
        topDialog = dialog;
      }
    }
    return { topBackdrop, topDialog };
  };

  const runAutoFit = (reason: 'init' | 'mutation' | 'resize' | 'manual' = 'init') => {
    if (typeof document === 'undefined' || isApplyingRef.current) return;
    isApplyingRef.current = true;
    try {
      syncVisualViewportHeight();
      const { topBackdrop, topDialog } = findTopModal();

      if (!topBackdrop || !topDialog) {
        if (activeDialogRef.current) {
          activeDialogRef.current = null;
        }
        if (userZoomRef.current !== 1) {
          userZoomRef.current = 1;
          setIsManualZoom(false);
        }
        setHasActiveModal(false);
        return;
      }

      const isNewDialog = activeDialogRef.current !== topDialog;

      // Critical anti-scroll-reset guard:
      // Never re-measure or reset CSS zoom/max-height when DOM mutates inside the SAME already-fitted dialog
      if (!isNewDialog && reason === 'mutation') {
        return;
      }

      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 720;
      const widthChanged = Math.abs(vw - lastViewportRef.current.w) > 2;
      lastViewportRef.current = { w: vw, h: vh };

      // On mobile soft-keyboard resize (height-only change while an input inside the modal has focus),
      // skip re-zooming so typing & scrolling never reset to the top of the modal.
      const activeEl = document.activeElement as HTMLElement | null;
      const isTypingInsideDialog =
        Boolean(activeEl && topDialog.contains(activeEl)) &&
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(activeEl?.tagName || '');
      if (!isNewDialog && reason === 'resize' && !widthChanged && isTypingInsideDialog) {
        return;
      }

      if (isNewDialog) {
        activeDialogRef.current = topDialog;
        userZoomRef.current = 1;
        setIsManualZoom(false);
      }

      // Preserve internal scroll offsets before temporarily toggling layout to measure
      const scrollSnapshots = isNewDialog ? [] : captureScrollPositions(topBackdrop, topDialog);

      topBackdrop.classList.add('nagah-autofit-backdrop');
      topDialog.classList.add('nagah-autofit-dialog');

      const prevZoom = topDialog.style.zoom;
      const hadCompact = topDialog.classList.contains('nagah-autofit-compact');
      const hadCompactBody = topDialog.classList.contains('nagah-autofit-compact-body');

      topDialog.style.zoom = '1';
      topDialog.classList.add('nagah-autofit-compact');
      topDialog.classList.remove('nagah-autofit-compact-body');

      const natW = Math.max(topDialog.offsetWidth, topDialog.scrollWidth, 240);
      const natH = Math.max(topDialog.offsetHeight, topDialog.scrollHeight, 160);

      const verticalReserve = Math.max(44, Math.round(vh * 0.095));
      const horizontalReserve = Math.max(22, Math.round(vw * 0.05));
      const availH = Math.max(260, vh - verticalReserve);
      const availW = Math.max(260, vw - horizontalReserve);

      const fitY = availH / natH;
      const fitX = availW / natW;
      const rawFit = Math.min(1, fitY, fitX);

      let autoScale = 1;
      if (rawFit >= 0.66) {
        autoScale = Number(rawFit.toFixed(3));
        topDialog.classList.add('nagah-autofit-compact');
        topDialog.classList.remove('nagah-autofit-compact-body');
      } else {
        autoScale = Number(Math.max(0.76, Math.min(1, fitX)).toFixed(3));
        topDialog.classList.remove('nagah-autofit-compact');
        topDialog.classList.add('nagah-autofit-compact-body');
      }

      const finalZoom = Number(
        Math.max(0.55, Math.min(1.65, autoScale * userZoomRef.current)).toFixed(3)
      );

      if (String(finalZoom) !== prevZoom || !hadCompact || hadCompactBody) {
        topDialog.style.zoom = String(finalZoom);
        topDialog.style.setProperty('--nagah-modal-zoom', String(finalZoom));
      } else {
        topDialog.style.zoom = prevZoom;
      }

      if (scrollSnapshots.length > 0) {
        restoreScrollPositions(scrollSnapshots);
      }

      topDialog.dataset.nagahAutoScale = String(autoScale);
      setDisplayZoomPct(Math.round(finalZoom * 100));
      setHasActiveModal(true);
    } finally {
      isApplyingRef.current = false;
    }
  };

  const scheduleAutoFit = (reason: 'init' | 'mutation' | 'resize' | 'manual' = 'mutation') => {
    if (rafTimerRef.current !== null) {
      window.cancelAnimationFrame(rafTimerRef.current);
    }
    rafTimerRef.current = window.requestAnimationFrame(() => {
      rafTimerRef.current = null;
      runAutoFit(reason);
    });
  };

  useEffect(() => {
    if (typeof document === 'undefined') return;
    syncVisualViewportHeight();

    const observer = new MutationObserver((mutations) => {
      if (isApplyingRef.current) return;
      const currentDialog = activeDialogRef.current;

      for (const m of mutations) {
        const target = m.target as HTMLElement;
        if (target?.dataset?.nagahZoomBar === 'true') continue;
        if (m.type === 'attributes' && (m.attributeName === 'style' || m.attributeName === 'data-nagah-auto-scale')) {
          continue;
        }
        // Ignore mutations occurring INSIDE an already-open & connected modal dialog
        // so typing/filtering inside inputs never triggers zoom recalculation or scroll jump!
        if (currentDialog && currentDialog.isConnected && target && currentDialog.contains(target)) {
          continue;
        }
        scheduleAutoFit('mutation');
        break;
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'open', 'aria-hidden']
    });

    const handleResize = () => scheduleAutoFit('resize');
    const handleVisualViewportResize = () => {
      syncVisualViewportHeight();
    };
    const handleFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLElement | null;
      const currentDialog = activeDialogRef.current;
      if (!target || !currentDialog || !currentDialog.contains(target)) return;
      if (!['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      // Gently keep focused field visible above mobile soft keyboard
      if ((window.innerWidth || 1280) <= 900) {
        window.setTimeout(() => {
          if (document.activeElement === target && target.isConnected) {
            try {
              target.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
            } catch {}
          }
        }, 180);
      }
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    window.visualViewport?.addEventListener('resize', handleVisualViewportResize);
    document.addEventListener('focusin', handleFocusIn, true);

    const handleWheel = (e: WheelEvent) => {
      if (!activeDialogRef.current || !e.ctrlKey) return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.08 : -0.08;
      userZoomRef.current = Math.max(0.6, Math.min(1.85, Number((userZoomRef.current + delta).toFixed(2))));
      setIsManualZoom(Math.abs(userZoomRef.current - 1) > 0.02);
      runAutoFit('manual');
    };
    window.addEventListener('wheel', handleWheel, { passive: false });

    scheduleAutoFit('init');

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      window.visualViewport?.removeEventListener('resize', handleVisualViewportResize);
      document.removeEventListener('focusin', handleFocusIn, true);
      window.removeEventListener('wheel', handleWheel);
      if (rafTimerRef.current !== null) {
        window.cancelAnimationFrame(rafTimerRef.current);
      }
    };
  }, []);

  if (!hasActiveModal) return null;

  const adjustZoom = (delta: number) => {
    userZoomRef.current = Math.max(0.6, Math.min(1.85, Number((userZoomRef.current + delta).toFixed(2))));
    setIsManualZoom(Math.abs(userZoomRef.current - 1) > 0.02);
    runAutoFit('manual');
  };

  const resetZoom = () => {
    userZoomRef.current = 1;
    setIsManualZoom(false);
    runAutoFit('manual');
  };

  const handleCloseActiveModal = () => {
    const dialog = activeDialogRef.current;
    if (dialog) {
      const closeBtn = dialog.querySelector(
        'button[aria-label*="إغلاق"], button[aria-label*="Close"], button[title*="إغلاق"], button[title*="Close"]'
      ) as HTMLElement | null;
      if (closeBtn) {
        closeBtn.click();
        return;
      }
    }
    try {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    } catch {}
  };

  return (
    <div
      data-nagah-zoom-bar="true"
      data-no-autofit="true"
      dir="rtl"
      className="fixed bottom-2 left-1/2 -translate-x-1/2 z-[999999] flex items-center gap-1 px-2 py-1 rounded-full bg-slate-900/90 dark:bg-slate-950/95 text-white border border-white/15 shadow-lg backdrop-blur-md text-[11px] font-bold print:hidden select-none"
    >
      {!isBarMinimized && (
        <>
          <button
            type="button"
            onClick={() => adjustZoom(-0.1)}
            className="w-6 h-6 rounded-full hover:bg-white/15 flex items-center justify-center transition-colors cursor-pointer"
            title="تصغير النافذة"
            aria-label="تصغير النافذة"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={resetZoom}
            className={`px-2 py-0.5 rounded-full flex items-center gap-1 transition-colors cursor-pointer font-mono tabular-nums ${
              isManualZoom ? 'bg-amber-500 text-slate-950 font-black' : 'hover:bg-white/15 text-slate-100'
            }`}
            title="إعادة الملاءمة التلقائية لحجم الشاشة"
          >
            <Maximize2 className="w-3 h-3" />
            <span>{displayZoomPct}%</span>
          </button>

          <button
            type="button"
            onClick={() => adjustZoom(0.1)}
            className="w-6 h-6 rounded-full hover:bg-white/15 flex items-center justify-center transition-colors cursor-pointer"
            title="تكبير النافذة"
            aria-label="تكبير النافذة"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          <span className="w-px h-3.5 bg-white/15 mx-0.5" aria-hidden="true" />
        </>
      )}

      <button
        type="button"
        onClick={() => setIsBarMinimized((m) => !m)}
        className="px-1.5 h-6 rounded-full hover:bg-white/15 flex items-center justify-center gap-1 transition-colors cursor-pointer text-slate-200"
        title={isBarMinimized ? 'إظهار شريط التحكم' : 'تصغير الشريط'}
        aria-label={isBarMinimized ? 'إظهار شريط التحكم' : 'تصغير الشريط'}
      >
        {isBarMinimized ? <Maximize2 className="w-3 h-3" /> : <Minimize2 className="w-3 h-3" />}
        {isBarMinimized && <span className="text-[10px] font-mono tabular-nums">{displayZoomPct}%</span>}
      </button>

      <button
        type="button"
        onClick={handleCloseActiveModal}
        className="w-6 h-6 rounded-full bg-rose-500/25 hover:bg-rose-500 text-rose-200 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
        title="إغلاق النافذة المفتوحة"
        aria-label="إغلاق النافذة"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
