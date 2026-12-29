import { toPng } from 'html-to-image';

export interface MagnifierSnapshotResult {
  dataUrl: string;
  width: number;
  height: number;
}

const TRANSPARENT_PIXEL =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

/**
 * Captures a 100% XSS-safe raster PNG bitmap of the exact visible viewport
 * (compensating for both window scroll and inner scrollable containers like <main>
 * without visual flicker) so the Optical Magnifier Lens can smoothly zoom the
 * content underneath at 60fps.
 */
export async function captureViewportForMagnifier(): Promise<MagnifierSnapshotResult | null> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;

  const vw = Math.max(1, window.innerWidth);
  const vh = Math.max(1, window.innerHeight);

  // 1. Prefer native Electron webContents.capturePage() for exact CSS-pixel & HiDPI alignment with zero monitor offset!
  //    Temporarily hide [data-magnifier-ignore="true"] (lens & floating orb) for a single frame so the lens never captures itself.
  try {
    const desktopBridge = (window as any).nagahDesktop;
    if (desktopBridge && typeof desktopBridge.capturePageSnapshot === 'function') {
      const ignoredNodes = Array.from(document.querySelectorAll('[data-magnifier-ignore="true"]')) as HTMLElement[];
      const prevVis = ignoredNodes.map((el) => el.style.visibility);
      ignoredNodes.forEach((el) => {
        el.style.visibility = 'hidden';
      });
      await new Promise((r) => requestAnimationFrame(() => r(null)));
      let res: any = null;
      try {
        res = await desktopBridge.capturePageSnapshot();
      } finally {
        ignoredNodes.forEach((el, i) => {
          el.style.visibility = prevVis[i] || '';
        });
      }
      if (res && typeof res.dataUrl === 'string' && res.dataUrl.startsWith('data:image/')) {
        return {
          dataUrl: res.dataUrl,
          width: vw,
          height: vh
        };
      }
    }
  } catch {
    // Fall through to browser viewport raster capture
  }

  // 2. Compensate scrolled inner containers (e.g., <main class="overflow-y-auto">)
  //    by shifting their direct children by (-scrollLeft, -scrollTop) and setting
  //    scrollTop/scrollLeft = 0 for the duration of the capture -> zero net pixel jump on screen,
  //    and exact visible-viewport fidelity in the raster PNG!
  const restoreCallbacks: Array<() => void> = [];
  try {
    const allElements = document.body.querySelectorAll('*');
    allElements.forEach((node) => {
      const el = node as HTMLElement;
      if (!el || el.closest('[data-magnifier-ignore="true"]')) return;
      const st = el.scrollTop || 0;
      const sl = el.scrollLeft || 0;
      if (st <= 0 && sl <= 0) return;

      const style = window.getComputedStyle(el);
      const oy = style.overflowY;
      const ox = style.overflowX;
      if (
        oy !== 'auto' &&
        oy !== 'scroll' &&
        ox !== 'auto' &&
        ox !== 'scroll'
      ) {
        return;
      }

      const childRestores: Array<() => void> = [];
      Array.from(el.children).forEach((childNode) => {
        const child = childNode as HTMLElement;
        if (!child || !child.style) return;
        const cPos = window.getComputedStyle(child).position;
        if (cPos === 'fixed') return;
        const prevTransform = child.style.transform;
        const prevTransition = child.style.transition;
        child.style.transition = 'none';
        child.style.transform = prevTransform
          ? `translate3d(${-sl}px, ${-st}px, 0) ${prevTransform}`
          : `translate3d(${-sl}px, ${-st}px, 0)`;
        childRestores.push(() => {
          child.style.transform = prevTransform;
          child.style.transition = prevTransition;
        });
      });

      el.scrollTop = 0;
      el.scrollLeft = 0;

      restoreCallbacks.push(() => {
        for (const fn of childRestores) fn();
        el.scrollTop = st;
        el.scrollLeft = sl;
      });
    });

    const dpr = Math.min(1.75, Math.max(1, window.devicePixelRatio || 1));
    const scrollX = window.scrollX || 0;
    const scrollY = window.scrollY || 0;
    const computedBg =
      window.getComputedStyle(document.body).backgroundColor ||
      window.getComputedStyle(document.documentElement).backgroundColor ||
      '#ffffff';
    const backgroundColor =
      computedBg === 'rgba(0, 0, 0, 0)' || computedBg === 'transparent'
        ? document.documentElement.classList.contains('dark')
          ? '#080a14'
          : '#ffffff'
        : computedBg;

    const filterNode = (node: HTMLElement): boolean => {
      if (!node) return true;
      if (node.nodeType === 1) {
        if (node.hasAttribute?.('data-magnifier-ignore')) return false;
        const tag = node.tagName;
        if (tag === 'SCRIPT' || tag === 'NOSCRIPT') return false;
      }
      return true;
    };

    const baseOptions: any = {
      width: vw,
      height: vh,
      canvasWidth: Math.round(vw * dpr),
      canvasHeight: Math.round(vh * dpr),
      pixelRatio: dpr,
      cacheBust: false,
      backgroundColor,
      imagePlaceholder: TRANSPARENT_PIXEL,
      filter: filterNode,
      style: {
        margin: '0',
        transform: scrollX || scrollY ? `translate3d(${-scrollX}px, ${-scrollY}px, 0)` : 'none',
        transformOrigin: 'top left'
      }
    };

    try {
      const dataUrl = await toPng(document.body, baseOptions);
      if (dataUrl && dataUrl.startsWith('data:image/')) {
        return { dataUrl, width: vw, height: vh };
      }
    } catch {
      // Retry without webfont embedding if a cross-origin stylesheet blocks font reading
      try {
        const dataUrl = await toPng(document.body, {
          ...baseOptions,
          skipFonts: true
        });
        if (dataUrl && dataUrl.startsWith('data:image/')) {
          return { dataUrl, width: vw, height: vh };
        }
      } catch {
        return null;
      }
    }
    return null;
  } finally {
    // Restore in reverse order so nested scroll containers unwind cleanly
    for (let i = restoreCallbacks.length - 1; i >= 0; i--) {
      try {
        restoreCallbacks[i]();
      } catch {}
    }
  }
}
