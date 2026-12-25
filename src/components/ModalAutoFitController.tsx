import React, { useEffect, useRef, useState } from 'react';
import { ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';

/**
 * Universal Modal Auto-Fit & Zoom Controller
 * - Automatically detects open popup/modal dialogs across ALL portals (Admin, Trainer, Student, Parent, Kiosk, Public).
 * - Guarantees clean top/bottom/side viewport breathing room so modals never clip or touch screen edges on mobile, laptop, or desktop.
 * - Proportionally scales cards/forms to fit 100% in view without forced scrolling while preserving readability.
 * - Lets users zoom in/out freely (+ / - buttons, Ctrl+Wheel / Trackpad pinch, mobile pinch) and scroll in all directions when zoomed > 100%.
 */
export const ModalAutoFitController: React.FC = () => {
  const [hasActiveModal, setHasActiveModal] = useState(false);
  const [displayZoomPct, setDisplayZoomPct] = useState(100);
  const [isManualZoom, setIsManualZoom] = useState(false);

  const userZoomRef = useRef(1);
  const activeDialogRef = useRef<HTMLElement | null>(null);
  const isApplyingRef = useRef(false);
  const rafTimerRef = useRef<number | null>(null);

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
    // Skip bottom drawers or full-viewport locked shells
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
      // Exclude full-bleed 100vh/100vw canvases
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

  const runAutoFit = () => {
    if (typeof document === 'undefined' || isApplyingRef.current) return;
    isApplyingRef.current = true;
    try {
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

      // Clean up stale markers if previous dialog unmounted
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

      // Reset user zoom when switching to a brand new dialog
      if (activeDialogRef.current !== topDialog) {
        activeDialogRef.current = topDialog;
        userZoomRef.current = 1;
        setIsManualZoom(false);
      }

      topBackdrop.classList.add('nagah-autofit-backdrop');
      topDialog.classList.add('nagah-autofit-dialog');

      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 720;

      // Measure natural unzoomed dimensions cleanly
      const prevZoom = topDialog.style.zoom;
      const hadCompact = topDialog.classList.contains('nagah-autofit-compact');
      const hadCompactBody = topDialog.classList.contains('nagah-autofit-compact-body');

      topDialog.style.zoom = '1';
      topDialog.classList.add('nagah-autofit-compact');
      topDialog.classList.remove('nagah-autofit-compact-body');

      const natW = Math.max(topDialog.offsetWidth, topDialog.scrollWidth, 240);
      const natH = Math.max(topDialog.offsetHeight, topDialog.scrollHeight, 160);

      // Keep top + bottom + side breathing room (~9% vertical margin, ~5% horizontal margin)
      const verticalReserve = Math.max(44, Math.round(vh * 0.095));
      const horizontalReserve = Math.max(22, Math.round(vw * 0.05));
      const availH = Math.max(260, vh - verticalReserve);
      const availW = Math.max(260, vw - horizontalReserve);

      const fitY = availH / natH;
      const fitX = availW / natW;
      const rawFit = Math.min(1, fitY, fitX);

      let autoScale = 1;
      if (rawFit >= 0.66) {
        // Fits entirely on screen without internal vertical scroll!
        autoScale = Number(rawFit.toFixed(3));
        topDialog.classList.add('nagah-autofit-compact');
        topDialog.classList.remove('nagah-autofit-compact-body');
      } else {
        // Ultra-tall list/table dialog: scale gently for readability and keep header + footer pinned inside viewport
        autoScale = Number(Math.max(0.76, Math.min(1, fitX)).toFixed(3));
        topDialog.classList.remove('nagah-autofit-compact');
        topDialog.classList.add('nagah-autofit-compact-body');
      }

      const finalZoom = Number(
        Math.max(0.55, Math.min(1.65, autoScale * userZoomRef.current)).toFixed(3)
      );

      // Restore if unchanged to minimize style thrashing
      if (String(finalZoom) !== prevZoom || !hadCompact) {
        topDialog.style.zoom = String(finalZoom);
        topDialog.style.setProperty('--nagah-modal-zoom', String(finalZoom));
      } else {
        topDialog.style.zoom = prevZoom;
        if (!hadCompact) topDialog.classList.remove('nagah-autofit-compact');
        if (hadCompactBody) topDialog.classList.add('nagah-autofit-compact-body');
      }

      topDialog.dataset.nagahAutoScale = String(autoScale);
      setDisplayZoomPct(Math.round(finalZoom * 100));
      setHasActiveModal(true);
    } finally {
      isApplyingRef.current = false;
    }
  };

  const scheduleAutoFit = () => {
    if (rafTimerRef.current !== null) {
      window.cancelAnimationFrame(rafTimerRef.current);
    }
    rafTimerRef.current = window.requestAnimationFrame(() => {
      rafTimerRef.current = null;
      runAutoFit();
    });
  };

  useEffect(() => {
    if (typeof document === 'undefined') return;

    const observer = new MutationObserver((mutations) => {
      if (isApplyingRef.current) return;
      for (const m of mutations) {
        if (m.type === 'attributes') {
          const target = m.target as HTMLElement;
          if (target?.dataset?.nagahZoomBar === 'true') continue;
          if (m.attributeName === 'style' || m.attributeName === 'data-nagah-auto-scale') continue;
        }
        scheduleAutoFit();
        break;
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'open', 'aria-hidden']
    });

    const handleResize = () => scheduleAutoFit();
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);

    // Ctrl + Wheel (also trackpad pinch) zooms active modal smoothly
    const handleWheel = (e: WheelEvent) => {
      if (!activeDialogRef.current || !e.ctrlKey) return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.08 : -0.08;
      userZoomRef.current = Math.max(0.6, Math.min(1.85, Number((userZoomRef.current + delta).toFixed(2))));
      setIsManualZoom(Math.abs(userZoomRef.current - 1) > 0.02);
      runAutoFit();
    };
    window.addEventListener('wheel', handleWheel, { passive: false });

    scheduleAutoFit();

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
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
    runAutoFit();
  };

  const resetZoom = () => {
    userZoomRef.current = 1;
    setIsManualZoom(false);
    runAutoFit();
  };

  return (
    <div
      data-nagah-zoom-bar="true"
      data-no-autofit="true"
      dir="rtl"
      className="fixed bottom-2 left-1/2 -translate-x-1/2 z-[999999] flex items-center gap-1 px-2 py-1 rounded-full bg-slate-900/85 dark:bg-slate-950/90 text-white border border-white/15 shadow-lg backdrop-blur-md text-[11px] font-bold print:hidden select-none"
    >
      <button
        type="button"
        onClick={() => adjustZoom(-0.1)}
        className="w-6 h-6 rounded-full hover:bg-white/15 flex items-center justify-center transition-colors cursor-pointer"
        title="تصغير النافذة"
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
      >
        <ZoomIn className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
