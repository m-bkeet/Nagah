import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

const STATIC_PUBLIC_WORKER_URL = '/pdfjs/pdf.worker.min.mjs';

if (typeof window !== 'undefined' && pdfjsLib.GlobalWorkerOptions) {
  // Prefer the unhashed public worker file so Desktop hot-updates, LAN servers, and PWA caches never 404
  pdfjsLib.GlobalWorkerOptions.workerSrc = STATIC_PUBLIC_WORKER_URL || pdfWorkerUrl;
}

export { pdfjsLib };

/**
 * Strips leading BOM / whitespace / junk bytes before `%PDF-` when scanners or messengers
 * prepend wrapper bytes to a valid PDF stream.
 */
export function normalizePdfBytes(input: ArrayBuffer | Uint8Array): Uint8Array {
  const raw = input instanceof Uint8Array ? input : new Uint8Array(input);
  const scanLimit = Math.min(raw.length - 5, 4096);
  for (let i = 0; i <= scanLimit; i++) {
    if (
      raw[i] === 0x25 && // %
      raw[i + 1] === 0x50 && // P
      raw[i + 2] === 0x44 && // D
      raw[i + 3] === 0x46 && // F
      raw[i + 4] === 0x2d // -
    ) {
      if (i === 0) return new Uint8Array(raw);
      return new Uint8Array(raw.subarray(i));
    }
  }
  return new Uint8Array(raw);
}

let cachedInBundleWorkerMod: any = null;

async function ensureInBundlePdfWorkerGlobal(): Promise<boolean> {
  try {
    if ((globalThis as any).pdfjsWorker?.WorkerMessageHandler) {
      return true;
    }
    if (!cachedInBundleWorkerMod) {
      cachedInBundleWorkerMod = await import('pdfjs-dist/build/pdf.worker.mjs');
    }
    if (cachedInBundleWorkerMod?.WorkerMessageHandler) {
      (globalThis as any).pdfjsWorker = cachedInBundleWorkerMod;
      return true;
    }
  } catch {
    try {
      const mod: any = await import(/* @vite-ignore */ STATIC_PUBLIC_WORKER_URL);
      if (mod?.WorkerMessageHandler) {
        (globalThis as any).pdfjsWorker = mod;
        return true;
      }
    } catch {}
  }
  return false;
}

export function isPdfWorkerInitError(err: any): boolean {
  const msg = String(err?.message || err || '').toLowerCase();
  return (
    msg.includes('worker') ||
    msg.includes('failed to fetch') ||
    msg.includes('dynamically imported module') ||
    msg.includes('networkerror') ||
    msg.includes('script') ||
    msg.includes('mime')
  );
}

/**
 * Loads any PDF reliably in Electron Desktop, LAN, Vite Dev, and Production Web/PWA:
 * 1) Unhashed static Web Worker (`/pdfjs/pdf.worker.min.mjs`) + local cMaps / standard fonts / WASM
 * 2) Static Web Worker without WASM / OffscreenCanvas worker rendering (Electron / strict GPU sandboxes)
 * 3) Vite-bundled worker URL (`pdfWorkerUrl`) if static public path is unavailable
 * 4) Pure in-bundle `globalThis.pdfjsWorker` main-thread fallback (zero external worker fetch!)
 */
export async function loadPdfDocumentReliable(
  input: ArrayBuffer | Uint8Array,
  options?: { maxImageSize?: number }
): Promise<any> {
  const baseBytes = normalizePdfBytes(input);
  if (!baseBytes || baseBytes.length < 8) {
    throw new Error('ملف PDF فارغ أو تالف');
  }

  const verbosity = (pdfjsLib as any).VerbosityLevel?.ERRORS ?? 0;
  const maxImageSize = options?.maxImageSize ?? -1;

  // Pre-seed globalThis.pdfjsWorker asynchronously if workerSrc might fail, BEFORE pdfjs caches _setupFakeWorkerGlobal
  const tryOpenWithOpts = async (opts: Record<string, any>) => {
    const task = pdfjsLib.getDocument({
      data: new Uint8Array(baseBytes),
      verbosity,
      maxImageSize,
      stopAtErrors: false,
      ...opts
    } as any);
    try {
      return await task.promise;
    } catch (err) {
      try {
        await task.destroy();
      } catch {}
      throw err;
    }
  };

  let lastErr: any = null;

  // Tier 1: Unhashed static public worker with full local CMaps + standard fonts + WASM decoders
  try {
    if (typeof window !== 'undefined' && pdfjsLib.GlobalWorkerOptions) {
      pdfjsLib.GlobalWorkerOptions.workerSrc = STATIC_PUBLIC_WORKER_URL;
    }
    return await tryOpenWithOpts({
      cMapUrl: '/pdfjs/cmaps/',
      cMapPacked: true,
      standardFontDataUrl: '/pdfjs/standard_fonts/',
      wasmUrl: '/pdfjs/wasm/',
      useSystemFonts: true,
      isEvalSupported: false
    });
  } catch (e: any) {
    if (e?.name === 'PasswordException') throw e;
    lastErr = e;
  }

  // Tier 2: Disable WASM & OffscreenCanvas worker rendering (handles Electron/sandbox GPU restrictions)
  try {
    return await tryOpenWithOpts({
      cMapUrl: '/pdfjs/cmaps/',
      cMapPacked: true,
      standardFontDataUrl: '/pdfjs/standard_fonts/',
      useSystemFonts: true,
      useWasm: false,
      disableWorkerRendering: true,
      isEvalSupported: false
    });
  } catch (e: any) {
    if (e?.name === 'PasswordException') throw e;
    lastErr = e;
  }

  // Tier 3: Vite-bundled worker URL fallback
  if (
    typeof window !== 'undefined' &&
    pdfWorkerUrl &&
    pdfjsLib.GlobalWorkerOptions &&
    pdfjsLib.GlobalWorkerOptions.workerSrc !== pdfWorkerUrl
  ) {
    try {
      pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
      const bundledWorker = new (pdfjsLib as any).PDFWorker({ verbosity });
      try {
        return await tryOpenWithOpts({
          worker: bundledWorker,
          cMapUrl: '/pdfjs/cmaps/',
          cMapPacked: true,
          standardFontDataUrl: '/pdfjs/standard_fonts/',
          useSystemFonts: true,
          useWasm: false,
          disableWorkerRendering: true,
          isEvalSupported: false
        });
      } catch (e) {
        try {
          bundledWorker.destroy?.();
        } catch {}
        throw e;
      }
    } catch (e: any) {
      if (e?.name === 'PasswordException') throw e;
      lastErr = e;
    }
  }

  // Tier 4: Pure in-bundle main-thread worker rescue via globalThis.pdfjsWorker (ZERO external script fetch!)
  const hasBundleWorker = await ensureInBundlePdfWorkerGlobal();
  if (hasBundleWorker) {
    try {
      // Reset memoized _setupFakeWorkerGlobal shadow property on PDFWorker if an earlier tier poisoned it
      if ((pdfjsLib as any).PDFWorker && Object.prototype.hasOwnProperty.call((pdfjsLib as any).PDFWorker, '_setupFakeWorkerGlobal')) {
        try {
          delete (pdfjsLib as any).PDFWorker._setupFakeWorkerGlobal;
        } catch {}
      }
    } catch {}
    const fallbackWorker = new (pdfjsLib as any).PDFWorker({ verbosity });
    try {
      return await tryOpenWithOpts({
        worker: fallbackWorker,
        cMapUrl: '/pdfjs/cmaps/',
        cMapPacked: true,
        standardFontDataUrl: '/pdfjs/standard_fonts/',
        useSystemFonts: true,
        useWasm: false,
        disableWorkerRendering: true,
        isEvalSupported: false
      });
    } catch (e: any) {
      if (e?.name === 'PasswordException') {
        try {
          fallbackWorker.destroy?.();
        } catch {}
        throw e;
      }
      lastErr = e;
    }

    // Tier 5: Bare minimal in-bundle worker without external cMap/font fetches
    try {
      return await tryOpenWithOpts({
        worker: fallbackWorker,
        useSystemFonts: true,
        useWasm: false,
        disableWorkerRendering: true,
        isEvalSupported: false
      });
    } catch (e: any) {
      try {
        fallbackWorker.destroy?.();
      } catch {}
      lastErr = e;
    }
  }

  throw lastErr || new Error('PDF load failed');
}
