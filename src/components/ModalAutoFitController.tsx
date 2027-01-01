import React, { useEffect, useRef, useState } from 'react';
import { ZoomIn, ZoomOut, Maximize2, Minimize2, X, Expand, Shrink } from 'lucide-react';

/**
 * Universal Modal Fullscreen, Scroll & Responsive Zoom Controller
 * - Automatically enhances open popup/modal dialogs across ALL portals (Mobile, Laptop, Desktop).
 * - Opens every modal at crisp 100% readable scale (NEVER auto-shrinks text to tiny percentages!).
 * - Guarantees smooth internal scrolling (min-height: 0 + visualViewport clamping) without resetting scroll position while typing.
 * - Provides one-click Fullscreen (ملء الشاشة) for EVERY modal, plus optional zoom (+/-) and close controls.
 */
export const ModalAutoFitController: React.FC = () => {
  const [hasActiveModal, setHasActiveModal] = useState(false);
  const [displayZoomPct, setDisplayZoomPct] = useState(100);
  const [isManualZoom, setIsManualZoom] = useState(false);
  const [isModalFullscreen, setIsModalFullscreen] = useState(false);
  const [isBarMinimized, setIsBarMinimized] = useState(false);

  const userZoomRef = useRef(1);
  const fullscreenRef = useRef(false);
  const activeBackdropRef = useRef<HTMLElement | null>(null);
  const activeDialogRef = useRef<HTMLElement | null>(null);
  const isApplyingRef = useRef(false);
  const rafTimerRef = useRef<number | null>(null);
  const debounceTimerRef = useRef<number | null>(null);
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
      el.classList.contains('nagah-confetti-piece') ||
      el.classList.contains('print-modal-overlay')
    ) {
      return true;
    }
    const cls = typeof el.className === 'string' ? el.className : '';
    if (cls.includes('justify-end') && !cls.includes('justify-center')) return true;

    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.pointerEvents === 'none') {
      return true;
    }
    // Skip fullscreen kiosk/exam/viewer/share overlays that manage their own layout & scrolling
    if (cls.includes('overflow-y-auto') && !el.getAttribute('role')) {
      const innerDirect = Array.from(el.children) as HTMLElement[];
      const hasCard = innerDirect.some((c) => {
        const cCls = typeof c.className === 'string' ? c.className : '';
        return cCls.includes('rounded-') && !cCls.includes('min-h-screen');
      });
      if (!hasCard) return true;
    }

    const isAlertDialog =
      el.getAttribute('role') === 'alertdialog' ||
      Boolean(el.querySelector('[role="alertdialog"]'));
    if (isAlertDialog) return true;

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
      if (child.getAttribute('role') === 'alertdialog') return null;
      const cls = typeof child.className === 'string' ? child.className : '';
      if (cls.includes('pointer-events-none') || cls.includes('min-h-screen') || cls.includes('min-h-[100dvh]')) continue;
      // Leave compact notification/confirm/consent/passcode cards untouched at their natural compact width
      if (
        /\bmax-w-(?:xs|sm|md|lg|\[3\d{2}px\]|\[4\d{2}px\]|\[5\d{2}px\])\b/.test(cls) &&
        !child.dataset.modalFullscreen &&
        backdrop.dataset.modalFullscreen !== 'true' &&
        child.dataset.allowAutofit !== 'true'
      ) {
        return null;
      }
      const style = window.getComputedStyle(child);
      if (style.display === 'none' || style.position === 'fixed') continue;
      // Skip non-modal fullscreen media/kiosk overlays unless explicitly tagged as a modal dialog
      if (
        cls.includes('h-full w-full') &&
        !child.dataset.modalFullscreen &&
        backdrop.dataset.modalFullscreen !== 'true' &&
        !cls.includes('rounded-')
      ) {
        return null;
      }
      // Also skip naturally small dialogs (no large max-w-* utility & compact content without multi-field form)
      const hasLargeWidthClass =
        /\bmax-w-(?:xl|2xl|3xl|4xl|5xl|6xl|7xl|full|none|screen)\b/.test(cls) ||
        /max-w-\[(?:[6-9]\d{2}|1\d{3}|9[0-9]vw|9[0-9]%)/.test(cls);
      const fieldCount = child.querySelectorAll('input:not([type="hidden"]), select, textarea').length;
      if (
        !hasLargeWidthClass &&
        !child.dataset.modalFullscreen &&
        backdrop.dataset.modalFullscreen !== 'true' &&
        child.dataset.allowAutofit !== 'true'
      ) {
        const rect = child.getBoundingClientRect();
        if (fieldCount <= 2 && rect.height <= 540) {
          return null;
        }
        if (rect.width > 0 && rect.width <= 580 && rect.height <= 460) {
          return null;
        }
      }
      return child;
    }
    return null;
  };

  const tagLandscapeFormStacks = (dialog: HTMLElement) => {
    const vw = window.innerWidth || 1280;
    const cls = typeof dialog.className === 'string' ? dialog.className : '';
    const fieldCount = dialog.querySelectorAll('input:not([type="hidden"]), select, textarea').length;
    const isDenseOrTall = fieldCount >= 3 || dialog.scrollHeight > 460;
    const shouldLandscape =
      vw >= 521 &&
      isDenseOrTall &&
      dialog.dataset.noLandscape !== 'true' &&
      !cls.includes('max-w-xs') &&
      !cls.includes('max-w-sm');

    dialog.classList.toggle('nagah-landscape-modal', shouldLandscape);

    const prevTagged = Array.from(dialog.querySelectorAll('.nagah-landscape-fields, .nagah-landscape-span-full'));
    prevTagged.forEach((el) => el.classList.remove('nagah-landscape-fields', 'nagah-landscape-span-full'));
    if (!shouldLandscape) return;

    const stackCandidates = Array.from(
      dialog.querySelectorAll('form, .space-y-3, .space-y-4, .space-y-5, .space-y-6, .grid-cols-1')
    ) as HTMLElement[];

    for (const container of stackCandidates) {
      if (container.closest('[data-no-autofit="true"]')) continue;
      const children = Array.from(container.children) as HTMLElement[];
      if (children.length < 3) continue;
      const cStyle = window.getComputedStyle(container);
      // Do not override intentionally horizontal/row containers or complex multi-column grids
      if (cStyle.display === 'flex' && cStyle.flexDirection === 'row') continue;
      if (cStyle.display === 'grid' && cStyle.gridTemplateColumns.split(/\s+/).filter(Boolean).length >= 2) continue;

      const directFieldRows = children.filter((ch) =>
        Boolean(ch.querySelector('input:not([type="hidden"]), select, textarea'))
      );
      if (directFieldRows.length < 3) continue;

      container.classList.add('nagah-landscape-fields');
      for (const ch of children) {
        const chCls = typeof ch.className === 'string' ? ch.className : '';
        const hasFullChild =
          ch.matches('h1, h2, h3, h4, hr, table') ||
          Boolean(ch.querySelector('textarea, table, .overflow-x-auto, [data-full-width="true"]')) ||
          /\bcol-span-/.test(chCls) ||
          (ch.querySelectorAll('button').length >= 1 && !ch.querySelector('input:not([type="hidden"]), select, textarea'));
        if (hasFullChild) {
          ch.classList.add('nagah-landscape-span-full');
        }
      }
    }
  };

  const hasDirectFlexScrollBody = (dialog: HTMLElement): boolean => {
    const checkChild = (el: Element): boolean => {
      const cls = typeof (el as HTMLElement).className === 'string' ? (el as HTMLElement).className : '';
      // Strict check: only treat as an internal flex-scroll layout when the child is a REAL flex-1 vertical scroller
      return cls.includes('flex-1') && (cls.includes('overflow-y-auto') || cls.includes('overflow-auto')) && !cls.includes('overflow-x-auto');
    };
    const directChildren = Array.from(dialog.children);
    for (const child of directChildren) {
      if (checkChild(child)) return true;
      // Depth 2 only if intermediate wrapper itself is a flex column filling the dialog
      const cStyle = window.getComputedStyle(child as HTMLElement);
      if (cStyle.display === 'flex' && cStyle.flexDirection === 'column') {
        const grandChildren = Array.from(child.children);
        for (const gc of grandChildren) {
          if (checkChild(gc)) return true;
        }
      }
    }
    return false;
  };

  const clearAutofitFromElement = (backdrop: HTMLElement | null, dialog: HTMLElement | null) => {
    if (backdrop && backdrop.isConnected) {
      backdrop.classList.remove('nagah-autofit-backdrop', 'nagah-modal-fs-backdrop');
      if (backdrop.dataset.nagahControllerFs === 'true') {
        delete backdrop.dataset.nagahControllerFs;
        delete backdrop.dataset.modalFullscreen;
      }
    }
    if (dialog && dialog.isConnected) {
      dialog.classList.remove(
        'nagah-autofit-dialog',
        'nagah-autofit-scrollable-card',
        'nagah-autofit-flex-card',
        'nagah-modal-fs-dialog',
        'nagah-landscape-modal'
      );
      dialog.querySelectorAll('.nagah-landscape-fields, .nagah-landscape-span-full').forEach((el) => {
        el.classList.remove('nagah-landscape-fields', 'nagah-landscape-span-full');
      });
      dialog.style.zoom = '';
      dialog.style.removeProperty('--nagah-modal-zoom');
      delete dialog.dataset.nagahZoomed;
      if (dialog.dataset.nagahControllerFs === 'true') {
        delete dialog.dataset.nagahControllerFs;
        delete dialog.dataset.modalFullscreen;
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

  const applyModalLayout = (reason: 'init' | 'mutation' | 'resize' | 'manual' = 'init') => {
    if (typeof document === 'undefined' || isApplyingRef.current) return;
    isApplyingRef.current = true;
    try {
      syncVisualViewportHeight();
      const { topBackdrop, topDialog } = findTopModal();

      if (!topBackdrop || !topDialog) {
        if (activeDialogRef.current || activeBackdropRef.current) {
          clearAutofitFromElement(activeBackdropRef.current, activeDialogRef.current);
          activeBackdropRef.current = null;
          activeDialogRef.current = null;
        }
        if (userZoomRef.current !== 1) {
          userZoomRef.current = 1;
          setIsManualZoom(false);
          setDisplayZoomPct(100);
        }
        if (fullscreenRef.current) {
          fullscreenRef.current = false;
          setIsModalFullscreen(false);
        }
        setHasActiveModal(false);
        return;
      }

      const isNewDialog = activeDialogRef.current !== topDialog;

      // Sync if the modal itself toggled its own data-modal-fullscreen attribute
      const nativeFs =
        topBackdrop.dataset.modalFullscreen === 'true' ||
        topDialog.dataset.modalFullscreen === 'true' ||
        (typeof topDialog.className === 'string' &&
          topDialog.className.includes('w-screen') &&
          topDialog.className.includes('h-[100dvh]'));

      if (!isNewDialog && reason === 'mutation') {
        const effectiveFs = fullscreenRef.current || nativeFs;
        if (effectiveFs !== isModalFullscreen) {
          setIsModalFullscreen(effectiveFs);
        }
        topBackdrop.classList.toggle('nagah-modal-fs-backdrop', effectiveFs);
        topDialog.classList.toggle('nagah-modal-fs-dialog', effectiveFs);
        return;
      }

      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 720;
      const widthChanged = Math.abs(vw - lastViewportRef.current.w) > 2;
      lastViewportRef.current = { w: vw, h: vh };

      // On mobile soft-keyboard resize while typing inside modal, never disturb layout/scroll
      const activeEl = document.activeElement as HTMLElement | null;
      const isTypingInsideDialog =
        Boolean(activeEl && topDialog.contains(activeEl)) &&
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(activeEl?.tagName || '');
      if (!isNewDialog && reason === 'resize' && !widthChanged && isTypingInsideDialog) {
        return;
      }

      if (isNewDialog) {
        if (activeDialogRef.current && activeDialogRef.current !== topDialog) {
          clearAutofitFromElement(activeBackdropRef.current, activeDialogRef.current);
        }
        activeBackdropRef.current = topBackdrop;
        activeDialogRef.current = topDialog;
        userZoomRef.current = 1;
        fullscreenRef.current = false;
        setIsManualZoom(false);
        setDisplayZoomPct(100);
        setIsModalFullscreen(nativeFs);
      }

      topBackdrop.classList.add('nagah-autofit-backdrop');
      topDialog.classList.add('nagah-autofit-dialog');
      tagLandscapeFormStacks(topDialog);

      const computed = window.getComputedStyle(topDialog);
      const isFlexCol = computed.display === 'flex' && computed.flexDirection === 'column';
      const hasInnerScroll = hasDirectFlexScrollBody(topDialog);

      if (isFlexCol && hasInnerScroll) {
        topDialog.classList.add('nagah-autofit-flex-card');
        topDialog.classList.remove('nagah-autofit-scrollable-card');
      } else {
        topDialog.classList.add('nagah-autofit-scrollable-card');
        topDialog.classList.remove('nagah-autofit-flex-card');
      }

      const effectiveFs = fullscreenRef.current || nativeFs;
      topBackdrop.classList.toggle('nagah-modal-fs-backdrop', effectiveFs);
      topDialog.classList.toggle('nagah-modal-fs-dialog', effectiveFs);

      if (fullscreenRef.current) {
        topBackdrop.dataset.nagahControllerFs = 'true';
        topDialog.dataset.nagahControllerFs = 'true';
        topBackdrop.dataset.modalFullscreen = 'true';
        topDialog.dataset.modalFullscreen = 'true';
      } else if (topBackdrop.dataset.nagahControllerFs === 'true') {
        delete topBackdrop.dataset.nagahControllerFs;
        delete topDialog.dataset.nagahControllerFs;
        delete topBackdrop.dataset.modalFullscreen;
        delete topDialog.dataset.modalFullscreen;
      }

      // Natural 100% scale by default — user can zoom cleanly between 80% and 140%
      const finalZoom = Number(Math.max(0.8, Math.min(1.4, userZoomRef.current)).toFixed(2));
      if (Math.abs(finalZoom - 1) > 0.005) {
        topDialog.style.zoom = String(finalZoom);
        topDialog.dataset.nagahZoomed = 'true';
      } else {
        topDialog.style.zoom = '';
        delete topDialog.dataset.nagahZoomed;
      }
      topDialog.style.setProperty('--nagah-modal-zoom', String(finalZoom));

      setDisplayZoomPct(Math.round(finalZoom * 100));
      setIsModalFullscreen(effectiveFs);
      setHasActiveModal(true);
    } finally {
      if (typeof queueMicrotask === 'function') {
        queueMicrotask(() => {
          isApplyingRef.current = false;
        });
      } else {
        window.setTimeout(() => {
          isApplyingRef.current = false;
        }, 0);
      }
    }
  };

  const scheduleApply = (reason: 'init' | 'mutation' | 'resize' | 'manual' = 'mutation') => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    const runRaf = () => {
      if (rafTimerRef.current !== null) {
        window.cancelAnimationFrame(rafTimerRef.current);
      }
      rafTimerRef.current = window.requestAnimationFrame(() => {
        rafTimerRef.current = null;
        applyModalLayout(reason);
      });
    };
    if (reason === 'mutation') {
      debounceTimerRef.current = window.setTimeout(() => {
        debounceTimerRef.current = null;
        runRaf();
      }, 60);
    } else {
      runRaf();
    }
  };

  useEffect(() => {
    if (typeof document === 'undefined') return;
    syncVisualViewportHeight();

    const isPotentialModalNode = (node: Node): boolean => {
      if (!(node instanceof HTMLElement)) return false;
      if (node.dataset?.nagahZoomBar === 'true' || node.dataset?.noAutofit === 'true') return false;
      if (
        node.getAttribute('role') === 'dialog' ||
        node.getAttribute('aria-modal') === 'true' ||
        (typeof node.className === 'string' && node.className.includes('fixed') && node.className.includes('inset-0'))
      ) {
        return true;
      }
      return Boolean(node.querySelector?.('[role="dialog"], [aria-modal="true"], div.fixed.inset-0'));
    };

    const observer = new MutationObserver((mutations) => {
      if (isApplyingRef.current) return;
      const currentDialog = activeDialogRef.current;

      for (const m of mutations) {
        const target = m.target as HTMLElement;
        if (target?.dataset?.nagahZoomBar === 'true' || target?.dataset?.noAutofit === 'true') continue;
        // Check if modal itself changed its fullscreen/open/aria-hidden attribute
        if (m.type === 'attributes') {
          if (
            m.attributeName === 'data-modal-fullscreen' ||
            m.attributeName === 'open' ||
            (m.attributeName === 'aria-hidden' && (target.getAttribute('role') === 'dialog' || target.classList?.contains('fixed')))
          ) {
            scheduleApply('mutation');
            break;
          }
          continue;
        }
        // Ignore mutations inside an already-open modal or main scrolling content unless a dialog node was added/removed
        if (currentDialog && currentDialog.isConnected && target && currentDialog.contains(target)) {
          continue;
        }
        if (m.type === 'childList') {
          const addedRelevant = Array.from(m.addedNodes).some(isPotentialModalNode);
          const removedRelevant =
            Boolean(activeBackdropRef.current && !activeBackdropRef.current.isConnected) ||
            Array.from(m.removedNodes).some(isPotentialModalNode);
          if (addedRelevant || removedRelevant) {
            scheduleApply('mutation');
            break;
          }
        }
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['open', 'aria-hidden', 'data-modal-fullscreen']
    });

    const handleResize = () => scheduleApply('resize');
    const handleVisualViewportResize = () => {
      syncVisualViewportHeight();
    };
    const handleFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLElement | null;
      const currentDialog = activeDialogRef.current;
      if (!target || !currentDialog || !currentDialog.contains(target)) return;
      if (!['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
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
      const delta = e.deltaY < 0 ? 0.05 : -0.05;
      userZoomRef.current = Math.max(0.8, Math.min(1.4, Number((userZoomRef.current + delta).toFixed(2))));
      setIsManualZoom(Math.abs(userZoomRef.current - 1) > 0.01);
      applyModalLayout('manual');
    };
    window.addEventListener('wheel', handleWheel, { passive: false });

    scheduleApply('init');

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      window.visualViewport?.removeEventListener('resize', handleVisualViewportResize);
      document.removeEventListener('focusin', handleFocusIn, true);
      window.removeEventListener('wheel', handleWheel);
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
      if (rafTimerRef.current !== null) {
        window.cancelAnimationFrame(rafTimerRef.current);
      }
    };
  }, []);

  if (!hasActiveModal) return null;

  const adjustZoom = (delta: number) => {
    userZoomRef.current = Math.max(0.8, Math.min(1.4, Number((userZoomRef.current + delta).toFixed(2))));
    setIsManualZoom(Math.abs(userZoomRef.current - 1) > 0.01);
    applyModalLayout('manual');
  };

  const resetZoom = () => {
    userZoomRef.current = 1;
    setIsManualZoom(false);
    applyModalLayout('manual');
  };

  const toggleFullscreen = () => {
    const dialog = activeDialogRef.current;
    // If modal has its own native fullscreen button, trigger it to stay in sync with component state
    if (dialog && dialog.dataset.nagahControllerFs !== 'true') {
      const nativeFsBtn = dialog.querySelector(
        'button[data-modal-fs-toggle="true"], button[title*="ملء الشاشة"], button[title*="تصغير النافذة"]'
      ) as HTMLElement | null;
      if (nativeFsBtn) {
        nativeFsBtn.click();
        return;
      }
    }
    fullscreenRef.current = !fullscreenRef.current;
    setIsModalFullscreen(fullscreenRef.current);
    applyModalLayout('manual');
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
      className="fixed bottom-3 left-3 z-[999999] flex items-center gap-1 px-2 py-1 rounded-full bg-slate-900/88 dark:bg-slate-950/92 text-white border border-white/15 shadow-xl backdrop-blur-md text-xs font-bold print:hidden select-none"
    >
      {!isBarMinimized && (
        <>
          <button
            type="button"
            onClick={toggleFullscreen}
            className={`px-2.5 h-7 rounded-full flex items-center gap-1 transition-colors cursor-pointer ${
              isModalFullscreen
                ? 'bg-emerald-500 text-slate-950 font-black'
                : 'bg-white/10 hover:bg-white/20 text-white'
            }`}
            title={isModalFullscreen ? 'الخروج من ملء الشاشة' : 'تكبير النافذة لملء الشاشة'}
            aria-label={isModalFullscreen ? 'الخروج من ملء الشاشة' : 'ملء الشاشة'}
          >
            {isModalFullscreen ? <Shrink className="w-3.5 h-3.5" /> : <Expand className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isModalFullscreen ? 'تصغير' : 'ملء الشاشة'}</span>
          </button>

          <span className="w-px h-4 bg-white/15 mx-0.5" aria-hidden="true" />

          <button
            type="button"
            onClick={() => adjustZoom(-0.1)}
            className="w-7 h-7 rounded-full hover:bg-white/15 flex items-center justify-center transition-colors cursor-pointer"
            title="تصغير حجم الكلام"
            aria-label="تصغير حجم الكلام"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={resetZoom}
            className={`px-2 h-7 rounded-full flex items-center gap-1 transition-colors cursor-pointer font-mono tabular-nums ${
              isManualZoom ? 'bg-amber-500 text-slate-950 font-black' : 'hover:bg-white/15 text-slate-100'
            }`}
            title="إعادة الحجم الطبيعي 100%"
          >
            <span>{displayZoomPct}%</span>
          </button>

          <button
            type="button"
            onClick={() => adjustZoom(0.1)}
            className="w-7 h-7 rounded-full hover:bg-white/15 flex items-center justify-center transition-colors cursor-pointer"
            title="تكبير حجم الكلام"
            aria-label="تكبير حجم الكلام"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          <span className="w-px h-4 bg-white/15 mx-0.5" aria-hidden="true" />
        </>
      )}

      <button
        type="button"
        onClick={() => setIsBarMinimized((m) => !m)}
        className="px-1.5 h-7 rounded-full hover:bg-white/15 flex items-center justify-center gap-1 transition-colors cursor-pointer text-slate-200"
        title={isBarMinimized ? 'إظهار شريط التحكم' : 'إخفاء الشريط'}
        aria-label={isBarMinimized ? 'إظهار شريط التحكم' : 'إخفاء الشريط'}
      >
        {isBarMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
        {isBarMinimized && <span className="text-[11px] font-mono tabular-nums">{displayZoomPct}%</span>}
      </button>

      <button
        type="button"
        onClick={handleCloseActiveModal}
        className="w-7 h-7 rounded-full bg-rose-500/25 hover:bg-rose-500 text-rose-200 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
        title="إغلاق النافذة المفتوحة"
        aria-label="إغلاق النافذة"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
