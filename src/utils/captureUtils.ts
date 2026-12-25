import * as htmlToImage from 'html-to-image';
import html2canvas from 'html2canvas';

export interface CaptureOptions {
  scale?: number;
  backgroundColor?: string;
  ignoreClass?: string;
  quality?: number;
}

/**
 * Canonical A4 Landscape design coordinates at 96 DPI (297mm × 210mm).
 * Aspect ratio = 297 / 210 = 1.4142857
 */
export const A4_LANDSCAPE_PX = {
  width: 1123,
  height: 794
} as const;

/**
 * Robustly captures an HTML element to an HTML5 Canvas,
 * with full native support for modern CSS color functions (oklab, oklch, Tailwind v4).
 */
export async function captureElementToCanvas(
  element: HTMLElement,
  options: CaptureOptions = {}
): Promise<HTMLCanvasElement | null> {
  const scale = options.scale ?? 2;
  const backgroundColor = options.backgroundColor ?? '#ffffff';
  const filter = options.ignoreClass
    ? (domNode: HTMLElement) => !domNode?.classList?.contains(options.ignoreClass!)
    : undefined;

  // Temporarily neutralize ancestor modal CSS zoom so PNG export stays crisp at full scale
  const zoomedAncestor = element.closest('.nagah-autofit-dialog') as HTMLElement | null;
  const prevZoom = zoomedAncestor ? zoomedAncestor.style.zoom : '';
  if (zoomedAncestor) {
    zoomedAncestor.style.zoom = '1';
  }

  try {
    // 1. Primary Strategy: html-to-image (Uses browser native SVG foreignObject rendering - 100% oklab/oklch compatible)
    try {
      const canvas = await htmlToImage.toCanvas(element, {
        pixelRatio: scale,
        backgroundColor,
        filter: (domNode: HTMLElement) => {
          if (filter && !filter(domNode)) return false;
          if (domNode?.tagName === 'IMG') {
            const img = domNode as HTMLImageElement;
            if (img.style.display === 'none' || img.naturalWidth === 0) return false;
          }
          return true;
        },
        cacheBust: false,
        skipFonts: true,
        fontEmbedCSS: ''
      });
      return canvas;
    } catch (primaryErr) {
      console.warn('html-to-image capture fallback triggered:', primaryErr);
    }

    // 2. Secondary Strategy: html-to-image via toPng image rendering
    try {
      const dataUrl = await htmlToImage.toPng(element, {
        pixelRatio: scale,
        backgroundColor,
        filter: filter as any,
        cacheBust: true,
        skipFonts: true,
        fontEmbedCSS: ''
      });

      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = dataUrl;
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = reject;
      });

      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        return canvas;
      }
    } catch (secondaryErr) {
      console.warn('html-to-image toPng fallback failed:', secondaryErr);
    }

    // 3. Fallback: html2canvas with sanitized clone
    try {
      const canvas = await html2canvas(element, {
        scale,
        backgroundColor,
        useCORS: true,
        allowTaint: true,
        logging: false,
        ignoreElements: options.ignoreClass ? (el) => el.classList.contains(options.ignoreClass!) : undefined,
        onclone: (clonedDoc) => {
          try {
            const allElements = clonedDoc.querySelectorAll('*');
            allElements.forEach((el) => {
              const htmlEl = el as HTMLElement;
              if (htmlEl.style) {
                const bg = htmlEl.style.backgroundColor;
                if (bg && (bg.includes('oklab') || bg.includes('oklch'))) {
                  htmlEl.style.backgroundColor = backgroundColor;
                }
                const color = htmlEl.style.color;
                if (color && (color.includes('oklab') || color.includes('oklch'))) {
                  htmlEl.style.color = '#1e293b';
                }
              }
            });
          } catch {}
        }
      });
      return canvas;
    } catch (fallbackErr) {
      console.error('All capture strategies failed:', fallbackErr);
      return null;
    }
  } finally {
    if (zoomedAncestor) {
      zoomedAncestor.style.zoom = prevZoom;
    }
  }
}

/**
 * Captures an A4 certificate DOM node into an exact 297:210 (2246×1588 at scale=2)
 * high-resolution edge-to-edge PNG canvas without screen zoom transforms, rounded shadows,
 * or viewport aspect distortion.
 */
export async function captureA4CertificateToCanvas(
  element: HTMLElement,
  scale = 2
): Promise<HTMLCanvasElement | null> {
  if (typeof document === 'undefined') {
    return captureElementToCanvas(element, { scale, backgroundColor: '#ffffff' });
  }

  const stage = document.createElement('div');
  stage.style.position = 'fixed';
  stage.style.left = '-100000px';
  stage.style.top = '0';
  stage.style.width = `${A4_LANDSCAPE_PX.width}px`;
  stage.style.height = `${A4_LANDSCAPE_PX.height}px`;
  stage.style.background = '#ffffff';
  stage.style.overflow = 'hidden';
  stage.style.margin = '0';
  stage.style.padding = '0';
  stage.style.zIndex = '-1';
  stage.style.pointerEvents = 'none';

  const clone = element.cloneNode(true) as HTMLElement;
  clone.style.position = 'static';
  clone.style.top = 'auto';
  clone.style.left = 'auto';
  clone.style.width = `${A4_LANDSCAPE_PX.width}px`;
  clone.style.height = `${A4_LANDSCAPE_PX.height}px`;
  clone.style.minWidth = `${A4_LANDSCAPE_PX.width}px`;
  clone.style.maxWidth = `${A4_LANDSCAPE_PX.width}px`;
  clone.style.minHeight = `${A4_LANDSCAPE_PX.height}px`;
  clone.style.maxHeight = `${A4_LANDSCAPE_PX.height}px`;
  clone.style.margin = '0';
  clone.style.transform = 'none';
  clone.style.borderRadius = '0';
  clone.style.boxShadow = 'none';
  clone.style.boxSizing = 'border-box';

  // Sanitize all images in clone: strip hidden, broken or missing image elements so capture never hangs or throws
  const origImgs = Array.from(element.querySelectorAll('img'));
  const cloneImgs = Array.from(clone.querySelectorAll('img'));
  cloneImgs.forEach((img, idx) => {
    const orig = origImgs[idx];
    const isHidden = img.style.display === 'none' || (orig && (orig.style.display === 'none' || orig.naturalWidth === 0));
    if (isHidden || !img.src || img.src.includes('undefined')) {
      img.remove();
    } else {
      img.crossOrigin = 'anonymous';
    }
  });

  stage.appendChild(clone);
  document.body.appendChild(stage);

  try {
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    return await captureElementToCanvas(clone, {
      scale,
      backgroundColor: '#ffffff',
      ignoreClass: 'no-print'
    });
  } finally {
    try {
      document.body.removeChild(stage);
    } catch {}
  }
}

/**
 * Renders standalone A4 certificate HTML into an exact 1123×794 offscreen stage,
 * waits for images/fonts, and captures an edge-to-edge 297:210 PNG canvas.
 */
export async function captureA4HtmlStringToCanvas(
  html: string,
  scale = 2
): Promise<HTMLCanvasElement | null> {
  if (typeof document === 'undefined') return null;

  const stage = document.createElement('div');
  stage.style.position = 'fixed';
  stage.style.left = '-100000px';
  stage.style.top = '0';
  stage.style.width = `${A4_LANDSCAPE_PX.width}px`;
  stage.style.height = `${A4_LANDSCAPE_PX.height}px`;
  stage.style.background = '#ffffff';
  stage.style.overflow = 'hidden';
  stage.style.margin = '0';
  stage.style.padding = '0';
  stage.style.zIndex = '-1';
  stage.style.pointerEvents = 'none';
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    doc.querySelectorAll('script, iframe, object, embed, foreignObject, base, link[rel="import"]').forEach(el => el.remove());
    doc.querySelectorAll('*').forEach(el => {
      Array.from(el.attributes).forEach(attr => {
        const name = attr.name.toLowerCase();
        const val = (attr.value || '').trim().toLowerCase();
        if (name.startsWith('on')) el.removeAttribute(attr.name);
        else if (['href', 'src', 'xlink:href', 'formaction'].includes(name) && (val.startsWith('javascript:') || val.startsWith('data:text/html'))) {
          el.removeAttribute(attr.name);
        }
      });
    });
    while (doc.body.firstChild) {
      stage.appendChild(document.importNode(doc.body.firstChild, true));
    }
  } catch {
    stage.textContent = '';
  }

  const target = (stage.firstElementChild as HTMLElement) || stage;
  target.style.width = `${A4_LANDSCAPE_PX.width}px`;
  target.style.height = `${A4_LANDSCAPE_PX.height}px`;
  target.style.minWidth = `${A4_LANDSCAPE_PX.width}px`;
  target.style.maxWidth = `${A4_LANDSCAPE_PX.width}px`;
  target.style.minHeight = `${A4_LANDSCAPE_PX.height}px`;
  target.style.maxHeight = `${A4_LANDSCAPE_PX.height}px`;
  target.style.margin = '0';
  target.style.boxSizing = 'border-box';

  document.body.appendChild(stage);

  try {
    const imgs = Array.from(stage.querySelectorAll('img'));
    await Promise.race([
      Promise.all(
        imgs.map((img) => {
          if (img.complete) return Promise.resolve();
          return new Promise<void>((resolve) => {
            img.addEventListener('load', () => resolve(), { once: true });
            img.addEventListener('error', () => resolve(), { once: true });
          });
        })
      ),
      new Promise<void>((resolve) => setTimeout(resolve, 2500))
    ]);
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    return await captureElementToCanvas(target, {
      scale,
      backgroundColor: '#ffffff',
      ignoreClass: 'no-print'
    });
  } finally {
    try {
      document.body.removeChild(stage);
    } catch {}
  }
}

/**
 * Captures an element and returns a PNG Data URL.
 */
export async function captureElementToPng(
  element: HTMLElement,
  options: CaptureOptions = {}
): Promise<string | null> {
  const canvas = await captureElementToCanvas(element, options);
  if (!canvas) return null;
  return canvas.toDataURL('image/png', options.quality ?? 0.95);
}

/**
 * Captures an element and returns a PNG Blob.
 */
export async function captureElementToBlob(
  element: HTMLElement,
  options: CaptureOptions = {}
): Promise<Blob | null> {
  const canvas = await captureElementToCanvas(element, options);
  if (!canvas) return null;
  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png', options.quality ?? 0.95);
  });
}
