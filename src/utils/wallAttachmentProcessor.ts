// Heavy PDF/PPT engines (pdfjs-dist, jszip) are dynamically imported only when processing a file.

export type WallMediaKind = 'image' | 'video' | 'pdf' | 'ppt';

export interface ProcessedWallSlides {
  pageCount: number;
  slideImages: string[];
}

export interface UploadedWallMediaResult {
  url: string;
  mediaType: WallMediaKind;
  fileName: string;
  fileSize: number;
  mimeType: string;
  cloudSaved: boolean;
}

export function classifyWallFile(file: File | null | undefined): WallMediaKind | null {
  if (!file) return null;
  const name = (file.name || '').toLowerCase();
  const mime = (file.type || '').toLowerCase();

  if (/\.(jpe?g|png|webp|gif|bmp)$/i.test(name) || mime.startsWith('image/')) {
    return 'image';
  }
  if (/\.(mp4|webm|mov|m4v)$/i.test(name) || mime.startsWith('video/')) {
    return 'video';
  }
  if (/\.pdf$/i.test(name) || mime === 'application/pdf') {
    return 'pdf';
  }
  if (
    /\.(pptx?|ppsx?)$/i.test(name) ||
    mime.includes('presentation') ||
    mime.includes('powerpoint') ||
    mime === 'application/vnd.ms-powerpoint'
  ) {
    return 'ppt';
  }
  return null;
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ØªØ¹Ø°Ø± Ù‚Ø±Ø§Ø¡Ø© Ø§Ù„Ù…Ù„Ù Ø§Ù„Ù…Ø­Ø¯Ø¯'));
    reader.onload = () => resolve(String(reader.result || ''));
    reader.readAsDataURL(file);
  });
}

export function formatFileSizeLabel(bytes?: number): string {
  if (!bytes || !Number.isFinite(bytes)) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

let webpSupportedCache: boolean | null = null;
function supportsWebpEncoding(): boolean {
  if (webpSupportedCache !== null) return webpSupportedCache;
  try {
    const c = document.createElement('canvas');
    c.width = 4;
    c.height = 4;
    webpSupportedCache = c.toDataURL('image/webp', 0.8).startsWith('data:image/webp');
  } catch {
    webpSupportedCache = false;
  }
  return webpSupportedCache;
}

export function canvasToCompactDataUrl(
  canvas: HTMLCanvasElement,
  quality = 0.78,
  maxChars = 190_000
): string {
  const mime = supportsWebpEncoding() ? 'image/webp' : 'image/jpeg';
  let out = canvas.toDataURL(mime, quality);
  if (out.length > maxChars) {
    out = canvas.toDataURL(mime, Math.max(0.48, quality - 0.18));
  }
  if (out.length > maxChars * 1.45) {
    const scale = 0.78;
    const c2 = document.createElement('canvas');
    c2.width = Math.max(1, Math.round(canvas.width * scale));
    c2.height = Math.max(1, Math.round(canvas.height * scale));
    const ctx2 = c2.getContext('2d');
    if (ctx2) {
      ctx2.drawImage(canvas, 0, 0, c2.width, c2.height);
      out = c2.toDataURL(mime, Math.max(0.46, quality - 0.22));
    }
  }
  return out;
}

export function compressWallImageFile(file: File, maxDim = 1080, maxChars = 185_000): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ØªØ¹Ø°Ø± Ù‚Ø±Ø§Ø¡Ø© Ø§Ù„ØµÙˆØ±Ø©'));
    reader.onload = () => {
      const src = String(reader.result || '');
      const img = new Image();
      img.onerror = () => reject(new Error('Ù…Ù„Ù Ø§Ù„ØµÙˆØ±Ø© ØºÙŠØ± ØµØ§Ù„Ø­'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('ØªØ¹Ø°Ø± Ø¶ØºØ· Ø§Ù„ØµÙˆØ±Ø©'));
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvasToCompactDataUrl(canvas, 0.74, maxChars));
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

export async function compressWallVideo(
  file: File,
  onStatus?: (label: string) => void
): Promise<File> {
  if (!file || !file.type.startsWith('video/')) return file;
  // Already small (<= 1.25 MB): keep untouched to preserve 100% original clarity
  if (file.size <= 1.25 * 1024 * 1024) return file;
  if (typeof MediaRecorder === 'undefined') return file;

  const mimeCandidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm'
  ];
  const chosenMime = mimeCandidates.find((m) => {
    try {
      return MediaRecorder.isTypeSupported(m);
    } catch {
      return false;
    }
  });
  if (!chosenMime) return file;

  const objUrl = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.src = objUrl;
  video.playsInline = true;
  video.preload = 'auto';
  video.crossOrigin = 'anonymous';

  let audioCtx: AudioContext | null = null;
  let rafId = 0;
  let fallbackTimer: ReturnType<typeof setInterval> | null = null;
  let safetyTimer: ReturnType<typeof setTimeout> | null = null;

  try {
    await new Promise<void>((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('video metadata timeout')), 9000);
      video.onloadedmetadata = () => {
        clearTimeout(t);
        resolve();
      };
      video.onerror = () => {
        clearTimeout(t);
        reject(new Error('video load error'));
      };
    });

    const duration = Number(video.duration);
    const vw = video.videoWidth || 854;
    const vh = video.videoHeight || 480;

    // Skip real-time re-encoding for very long clips (>95s) or already compact low-bitrate videos
    if (!Number.isFinite(duration) || duration <= 0 || duration > 95) {
      return file;
    }
    const currentKbps = (file.size * 8) / duration / 1000;
    if (currentKbps <= 760 && file.size <= 3.5 * 1024 * 1024) {
      return file;
    }

    const maxW = 960;
    const maxH = 540;
    const scale = Math.min(1, maxW / vw, maxH / vh);
    const targetW = Math.max(2, Math.floor((vw * scale) / 2) * 2);
    const targetH = Math.max(2, Math.floor((vh * scale) / 2) * 2);

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    const canvasStream = canvas.captureStream(24);
    const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

    // Preserve audio cleanly without playing loudly over lab speakers
    try {
      const AudioCtxCtor = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtxCtor) {
        audioCtx = new AudioCtxCtor();
        if (audioCtx.state === 'suspended') {
          await audioCtx.resume().catch(() => {});
        }
        const source = audioCtx.createMediaElementSource(video);
        const dest = audioCtx.createMediaStreamDestination();
        source.connect(dest);
        for (const at of dest.stream.getAudioTracks()) {
          tracks.push(at);
        }
      }
    } catch {
      // Fallback: silent capture if AudioContext fails on this browser
      video.muted = true;
    }

    const combinedStream = new MediaStream(tracks);
    const targetVideoBps = duration > 45 ? 440_000 : 580_000;
    const recorder = new MediaRecorder(combinedStream, {
      mimeType: chosenMime,
      videoBitsPerSecond: targetVideoBps,
      audioBitsPerSecond: 64_000
    });

    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    const recordedBlob = await new Promise<Blob | null>((resolve) => {
      let settled = false;
      const finish = (blob: Blob | null) => {
        if (settled) return;
        settled = true;
        if (safetyTimer) clearTimeout(safetyTimer);
        if (fallbackTimer) clearInterval(fallbackTimer);
        if (rafId) cancelAnimationFrame(rafId);
        resolve(blob);
      };

      recorder.onstop = () => {
        finish(chunks.length > 0 ? new Blob(chunks, { type: chosenMime }) : null);
      };
      recorder.onerror = () => finish(null);

      const drawLoop = () => {
        if (video.paused || video.ended) return;
        ctx.drawImage(video, 0, 0, targetW, targetH);
        const pct = Math.min(99, Math.round((video.currentTime / duration) * 100));
        onStatus?.(`Ø¬Ø§Ø±ÙŠ Ø¶ØºØ· Ø§Ù„ÙÙŠØ¯ÙŠÙˆ Ù„ØªÙˆÙÙŠØ± Ø§Ù„Ù…Ø³Ø§Ø­Ø© (${pct}%)...`);
        rafId = requestAnimationFrame(drawLoop);
      };

      video.onended = () => {
        ctx.drawImage(video, 0, 0, targetW, targetH);
        setTimeout(() => {
          if (recorder.state !== 'inactive') recorder.stop();
        }, 120);
      };

      safetyTimer = setTimeout(() => {
        try {
          if (recorder.state !== 'inactive') recorder.stop();
        } catch {
          finish(null);
        }
      }, Math.round(duration * 1450) + 10_000);

      recorder.start(400);
      video.currentTime = 0;
      video
        .play()
        .then(() => {
          drawLoop();
          fallbackTimer = setInterval(() => {
            if (!video.paused && !video.ended) {
              ctx.drawImage(video, 0, 0, targetW, targetH);
            }
          }, 42);
        })
        .catch(() => {
          // Retry muted if autoplay without mute was rejected
          video.muted = true;
          video
            .play()
            .then(() => {
              drawLoop();
            })
            .catch(() => finish(null));
        });
    });

    if (!recordedBlob || recordedBlob.size < 8192) {
      return file;
    }
    // Keep compressed version whenever it meaningfully saves space
    if (recordedBlob.size >= file.size * 0.9) {
      return file;
    }
    const baseName = (file.name || 'video').replace(/\.[^.]+$/, '');
    return new File([recordedBlob], `${baseName}.webm`, { type: 'video/webm' });
  } catch {
    return file;
  } finally {
    try {
      video.pause();
      video.src = '';
    } catch {}
    URL.revokeObjectURL(objUrl);
    if (audioCtx) {
      audioCtx.close().catch(() => {});
    }
  }
}

export async function generatePdfSlidePreviews(
  file: File,
  maxSlides = 15
): Promise<ProcessedWallSlides> {
  const [pdfjsLib, workerMod] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url')
  ]);
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default;
  const buf = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(buf),
    cMapUrl: '/pdfjs/cmaps/',
    cMapPacked: true,
    standardFontDataUrl: '/pdfjs/standard_fonts/',
    wasmUrl: '/pdfjs/wasm/',
    useSystemFonts: true,
    isEvalSupported: false
  } as any);

  const pdfDoc = await loadingTask.promise;
  const pageCount = pdfDoc.numPages || 0;
  const renderLimit = Math.min(pageCount, maxSlides);
  const slideImages: string[] = [];

  for (let pageIdx = 1; pageIdx <= renderLimit; pageIdx++) {
    const page = await pdfDoc.getPage(pageIdx);
    const unscaledViewport = page.getViewport({ scale: 1 });
    const targetWidth = Math.min(920, Math.max(620, unscaledViewport.width));
    const scale = targetWidth / unscaledViewport.width;
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(viewport.width));
    canvas.height = Math.max(1, Math.round(viewport.height));
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvasContext: ctx, viewport } as any).promise;
    slideImages.push(canvasToCompactDataUrl(canvas, 0.78, 170_000));
  }

  try {
    await pdfDoc.destroy();
  } catch {}

  return { pageCount, slideImages };
}

function wrapCanvasTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = '';

  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = w;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function loadCanvasImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function guessMimeFromMediaPath(pathStr: string): string {
  const ext = pathStr.split('.').pop()?.toLowerCase() || '';
  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'gif') return 'image/gif';
  if (ext === 'svg') return 'image/svg+xml';
  return 'image/jpeg';
}

function renderFallbackPptCard(fileName: string, subtitle: string): string {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 608;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const grad = ctx.createLinearGradient(0, 0, 1080, 608);
  grad.addColorStop(0, '#9a3412');
  grad.addColorStop(0.5, '#c2410c');
  grad.addColorStop(1, '#7c2d12');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1080, 608);

  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, 1008, 536);

  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.roundRect(450, 130, 180, 100, 22);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 46px Cairo, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PPTX', 540, 198);

  const isAr = /[\u0600-\u06FF]/.test(fileName);
  ctx.direction = isAr ? 'rtl' : 'ltr';
  ctx.font = 'bold 36px Cairo, Segoe UI, sans-serif';
  const lines = wrapCanvasTextLines(ctx, fileName.replace(/\.(pptx?|ppsx?)$/i, ''), 880, 2);
  let y = 315;
  for (const ln of lines) {
    ctx.fillText(ln, 540, y);
    y += 50;
  }

  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = '600 22px Cairo, Segoe UI, sans-serif';
  ctx.fillText(subtitle, 540, 475);

  return canvasToCompactDataUrl(canvas, 0.8, 120_000);
}

function normalizeZipTargetPath(baseDir: string, target: string): string {
  const clean = target.trim().replace(/\\/g, '/');
  if (clean.startsWith('/')) return clean.replace(/^\/+/, '');
  const parts = (baseDir ? baseDir.split('/').filter(Boolean) : []).concat(clean.split('/'));
  const stack: string[] = [];
  for (const part of parts) {
    if (!part || part === '.') continue;
    if (part === '..') stack.pop();
    else stack.push(part);
  }
  return stack.join('/');
}

function parseSlideRelMap(relsXml: string, ownerPartPath: string): Map<string, { target: string; type: string }> {
  const map = new Map<string, { target: string; type: string }>();
  if (!relsXml) return map;
  const ownerDir = ownerPartPath.includes('/') ? ownerPartPath.slice(0, ownerPartPath.lastIndexOf('/')) : '';
  const doc = new DOMParser().parseFromString(relsXml, 'application/xml');
  for (const rel of Array.from(doc.getElementsByTagName('Relationship'))) {
    const id = rel.getAttribute('Id') || '';
    const target = rel.getAttribute('Target') || '';
    const type = rel.getAttribute('Type') || '';
    if (id && target) {
      map.set(id, { target: normalizeZipTargetPath(ownerDir, target), type });
    }
  }
  return map;
}

// =========================================================================
// Faithful OOXML Theme, Gradient, Master/Layout & Group Rendering Engine
// =========================================================================

interface PptThemeContext {
  clrScheme: Record<string, string>; // key -> #rrggbb
  clrMap: Record<string, string>; // bg1/tx1/bg2/tx2 -> clrScheme key
  bgFillStyles: Element[];
  fillStyles: Element[];
}

const PRESET_COLOR_HEX: Record<string, string> = {
  white: '#ffffff',
  black: '#000000',
  red: '#ff0000',
  green: '#008000',
  blue: '#0000ff',
  yellow: '#ffff00',
  cyan: '#00ffff',
  magenta: '#ff00ff',
  gray: '#808080',
  grey: '#808080',
  dkGray: '#404040',
  ltGray: '#d3d3d3',
  orange: '#ffa500',
  navy: '#000080',
  teal: '#008080',
  purple: '#800080',
  silver: '#c0c0c0'
};

function directChildrenByLocalName(el: Element | null | undefined, name: string): Element[] {
  if (!el) return [];
  const res: Element[] = [];
  for (let i = 0; i < el.children.length; i++) {
    const c = el.children[i];
    if (c.localName === name) res.push(c);
  }
  return res;
}

function firstDirectChildByLocalName(el: Element | null | undefined, name: string): Element | null {
  if (!el) return null;
  for (let i = 0; i < el.children.length; i++) {
    const c = el.children[i];
    if (c.localName === name) return c;
  }
  return null;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [0, 0, 0];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16)
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${clamp(r)}${clamp(g)}${clamp(b)}`;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  return [h, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) {
    const v = l * 255;
    return [v, v, v];
  }
  const hue2rgb = (p: number, q: number, t: number) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    hue2rgb(p, q, h + 1 / 3) * 255,
    hue2rgb(p, q, h) * 255,
    hue2rgb(p, q, h - 1 / 3) * 255
  ];
}

function applyColorTransforms(baseHex: string, clrEl: Element): { css: string; hex: string; alpha: number } {
  let [r, g, b] = hexToRgb(baseHex);
  let alpha = 1;

  for (let i = 0; i < clrEl.children.length; i++) {
    const mod = clrEl.children[i];
    const val = Number(mod.getAttribute('val') || 0) / 100000;
    if (!Number.isFinite(val)) continue;
    switch (mod.localName) {
      case 'alpha':
        alpha = Math.max(0, Math.min(1, val));
        break;
      case 'tint': {
        r = r + (255 - r) * (1 - val);
        g = g + (255 - g) * (1 - val);
        b = b + (255 - b) * (1 - val);
        break;
      }
      case 'shade': {
        r = r * val;
        g = g * val;
        b = b * val;
        break;
      }
      case 'lumMod': {
        const [h, s, l] = rgbToHsl(r, g, b);
        const [nr, ng, nb] = hslToRgb(h, s, Math.max(0, Math.min(1, l * val)));
        r = nr; g = ng; b = nb;
        break;
      }
      case 'lumOff': {
        const [h, s, l] = rgbToHsl(r, g, b);
        const [nr, ng, nb] = hslToRgb(h, s, Math.max(0, Math.min(1, l + val)));
        r = nr; g = ng; b = nb;
        break;
      }
      case 'satMod': {
        const [h, s, l] = rgbToHsl(r, g, b);
        const [nr, ng, nb] = hslToRgb(h, Math.max(0, Math.min(1, s * val)), l);
        r = nr; g = ng; b = nb;
        break;
      }
    }
  }

  const hex = rgbToHex(r, g, b);
  if (alpha < 0.995) {
    return {
      css: `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${alpha.toFixed(3)})`,
      hex,
      alpha
    };
  }
  return { css: hex, hex, alpha: 1 };
}

function resolveColorFromNode(node: Element | null | undefined, theme: PptThemeContext): { css: string; hex: string } | null {
  if (!node) return null;
  const srgb = node.getElementsByTagNameNS('*', 'srgbClr')[0];
  if (srgb) {
    const val = srgb.getAttribute('val');
    if (val && /^[0-9a-fA-F]{6}$/.test(val)) {
      const t = applyColorTransforms(`#${val}`, srgb);
      return { css: t.css, hex: t.hex };
    }
  }
  const scheme = node.getElementsByTagNameNS('*', 'schemeClr')[0];
  if (scheme) {
    const rawKey = scheme.getAttribute('val') || '';
    const mappedKey = theme.clrMap[rawKey] || rawKey;
    const baseHex = theme.clrScheme[mappedKey] || theme.clrScheme[rawKey] || '';
    if (baseHex) {
      const t = applyColorTransforms(baseHex, scheme);
      return { css: t.css, hex: t.hex };
    }
  }
  const sys = node.getElementsByTagNameNS('*', 'sysClr')[0];
  if (sys) {
    const lastClr = sys.getAttribute('lastClr');
    if (lastClr && /^[0-9a-fA-F]{6}$/.test(lastClr)) {
      const t = applyColorTransforms(`#${lastClr}`, sys);
      return { css: t.css, hex: t.hex };
    }
  }
  const prst = node.getElementsByTagNameNS('*', 'prstClr')[0];
  if (prst) {
    const baseHex = PRESET_COLOR_HEX[prst.getAttribute('val') || ''] || '';
    if (baseHex) {
      const t = applyColorTransforms(baseHex, prst);
      return { css: t.css, hex: t.hex };
    }
  }
  return null;
}

function isHexDark(hex: string): boolean {
  if (!hex || hex.length < 7) return false;
  const [r, g, b] = hexToRgb(hex);
  return r * 0.299 + g * 0.587 + b * 0.114 < 140;
}

function createGradientStyle(
  ctx: CanvasRenderingContext2D,
  gradFillEl: Element,
  x: number,
  y: number,
  w: number,
  h: number,
  theme: PptThemeContext
): { style: string | CanvasGradient; avgHex: string } | null {
  const gsNodes = Array.from(gradFillEl.getElementsByTagNameNS('*', 'gs'));
  if (gsNodes.length === 0) return null;

  const stops: Array<{ pos: number; css: string; hex: string }> = [];
  for (const gs of gsNodes) {
    const pos = Math.max(0, Math.min(1, Number(gs.getAttribute('pos') || 0) / 100000));
    const resolved = resolveColorFromNode(gs, theme);
    if (resolved) stops.push({ pos, ...resolved });
  }
  if (stops.length === 0) return null;
  stops.sort((a, b) => a.pos - b.pos);

  const linEl = gradFillEl.getElementsByTagNameNS('*', 'lin')[0];
  const angRaw = Number(linEl?.getAttribute('ang') || 5400000); // default 90deg top->bottom
  const rad = ((Number.isFinite(angRaw) ? angRaw : 5400000) / 60000) * (Math.PI / 180);
  const dx = Math.cos(rad);
  const dy = Math.sin(rad);
  const cx = x + w / 2;
  const cy = y + h / 2;
  const halfLen = (Math.abs(w * dx) + Math.abs(h * dy)) / 2 || Math.max(w, h) / 2;
  const grad = ctx.createLinearGradient(cx - dx * halfLen, cy - dy * halfLen, cx + dx * halfLen, cy + dy * halfLen);
  for (const st of stops) {
    grad.addColorStop(st.pos, st.css);
  }
  return { style: grad, avgHex: stops[0].hex };
}

function resolveContainerFill(
  ctx: CanvasRenderingContext2D,
  container: Element | null | undefined,
  x: number,
  y: number,
  w: number,
  h: number,
  theme: PptThemeContext
): { style: string | CanvasGradient; baseHex: string; explicitNoFill?: boolean } | null {
  if (!container) return null;
  const noFill = firstDirectChildByLocalName(container, 'noFill');
  if (noFill) return { style: '', baseHex: '', explicitNoFill: true };

  const solid = firstDirectChildByLocalName(container, 'solidFill');
  if (solid) {
    const c = resolveColorFromNode(solid, theme);
    if (c) return { style: c.css, baseHex: c.hex };
  }
  const grad = firstDirectChildByLocalName(container, 'gradFill');
  if (grad) {
    const g = createGradientStyle(ctx, grad, x, y, w, h, theme);
    if (g) return { style: g.style, baseHex: g.avgHex };
  }
  return null;
}

function extractBlipEmbedId(el: Element | null | undefined): string {
  if (!el) return '';
  const blip = el.getElementsByTagNameNS('*', 'blip')[0];
  if (!blip) return '';
  return (
    blip.getAttribute('r:embed') ||
    blip.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'embed') ||
    ''
  );
}

interface PlaceholderLayoutMeta {
  type: string;
  idx: string;
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  defaultAlgn?: string;
  defaultSzPx?: number;
  defaultColorHex?: string;
  shapeEl?: Element;
}

interface ParsedMasterOrLayout {
  xmlPath: string;
  doc: Document;
  relMap: Map<string, { target: string; type: string }>;
  bgNode: Element | null;
  bgRefNode: Element | null;
  showMasterSp: boolean;
  decorativeNodes: Element[]; // non-placeholder shapes/pics/groups
  placeholders: PlaceholderLayoutMeta[];
}

function parsePlaceholderMeta(
  sp: Element,
  scaleX: number,
  scaleY: number,
  theme: PptThemeContext
): PlaceholderLayoutMeta | null {
  const ph = sp.getElementsByTagNameNS('*', 'ph')[0];
  if (!ph) return null;
  const type = ph.getAttribute('type') || 'body';
  const idx = ph.getAttribute('idx') || '';
  const spPr = firstDirectChildByLocalName(sp, 'spPr');
  const xfrm = firstDirectChildByLocalName(spPr, 'xfrm');
  const off = firstDirectChildByLocalName(xfrm, 'off');
  const ext = firstDirectChildByLocalName(xfrm, 'ext');
  const hasBox = Boolean(off && ext && Number(ext.getAttribute('cx')) > 0 && Number(ext.getAttribute('cy')) > 0);

  const lstStyle = sp.getElementsByTagNameNS('*', 'lstStyle')[0];
  const lvl1pPr = lstStyle ? firstDirectChildByLocalName(lstStyle, 'lvl1pPr') : null;
  const defRPr = lvl1pPr?.getElementsByTagNameNS('*', 'defRPr')[0] || sp.getElementsByTagNameNS('*', 'rPr')[0];
  const szRaw = Number(defRPr?.getAttribute('sz'));
  const defColor = resolveColorFromNode(defRPr, theme);

  return {
    type,
    idx,
    x: hasBox ? Number(off!.getAttribute('x')) * scaleX : undefined,
    y: hasBox ? Number(off!.getAttribute('y')) * scaleY : undefined,
    w: hasBox ? Number(ext!.getAttribute('cx')) * scaleX : undefined,
    h: hasBox ? Number(ext!.getAttribute('cy')) * scaleY : undefined,
    defaultAlgn: lvl1pPr?.getAttribute('algn') || undefined,
    defaultSzPx: Number.isFinite(szRaw) && szRaw > 0 ? Math.min(54, Math.max(15, Math.round((szRaw / 100) * 1.25))) : undefined,
    defaultColorHex: defColor?.hex,
    shapeEl: sp
  };
}

function tracePresetGeometry(
  ctx: CanvasRenderingContext2D,
  prst: string,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.beginPath();
  if (prst === 'ellipse' || prst === 'oval') {
    ctx.ellipse(x + w / 2, y + h / 2, Math.max(1, w / 2), Math.max(1, h / 2), 0, 0, Math.PI * 2);
    return;
  }
  if (prst === 'roundRect' || prst === 'round1Rect' || prst === 'round2SameRect') {
    const r = Math.min(Math.min(w, h) * 0.16, 26);
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  if (prst === 'triangle') {
    ctx.moveTo(x + w / 2, y);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    return;
  }
  if (prst === 'diamond') {
    ctx.moveTo(x + w / 2, y);
    ctx.lineTo(x + w, y + h / 2);
    ctx.lineTo(x + w / 2, y + h);
    ctx.lineTo(x, y + h / 2);
    ctx.closePath();
    return;
  }
  if (prst === 'rightArrow') {
    const head = Math.min(w * 0.38, h * 0.65);
    ctx.moveTo(x, y + h * 0.22);
    ctx.lineTo(x + w - head, y + h * 0.22);
    ctx.lineTo(x + w - head, y);
    ctx.lineTo(x + w, y + h / 2);
    ctx.lineTo(x + w - head, y + h);
    ctx.lineTo(x + w - head, y + h * 0.78);
    ctx.lineTo(x, y + h * 0.78);
    ctx.closePath();
    return;
  }
  ctx.rect(x, y, w, h);
}

export async function generatePptxSlidePreviews(
  file: File,
  maxSlides = 15
): Promise<ProcessedWallSlides> {
  const lower = (file.name || '').toLowerCase();
  if (lower.endsWith('.ppt')) {
    const cover = renderFallbackPptCard(file.name, 'Ø¹Ø±Ø¶ ØªÙ‚Ø¯ÙŠÙ…ÙŠ PowerPoint');
    return { pageCount: 1, slideImages: cover ? [cover] : [] };
  }

  try {
    const { default: JSZip } = await import('jszip');
    const buf = await file.arrayBuffer();
    const zip = await JSZip.loadAsync(buf);
    const parser = new DOMParser();

    // 1. Optional embedded native PowerPoint Slide 1 thumbnail (exact native fidelity)
    let pptThumbnailDataUrl = '';
    const thumbEntry =
      zip.file('docProps/thumbnail.jpeg') ||
      zip.file('docProps/thumbnail.jpg') ||
      zip.file('docProps/thumbnail.png');
    if (thumbEntry) {
      try {
        const b64 = await thumbEntry.async('base64');
        const mime = thumbEntry.name.endsWith('.png') ? 'image/png' : 'image/jpeg';
        const loaded = await loadCanvasImage(`data:${mime};base64,${b64}`);
        if (loaded && loaded.width >= 200) {
          const c = document.createElement('canvas');
          c.width = 1080;
          c.height = 608;
          const ctx = c.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, c.width, c.height);
            const ratio = Math.min(c.width / loaded.width, c.height / loaded.height);
            const w = loaded.width * ratio;
            const h = loaded.height * ratio;
            ctx.drawImage(loaded, (c.width - w) / 2, (c.height - h) / 2, w, h);
            pptThumbnailDataUrl = canvasToCompactDataUrl(c, 0.84, 175_000);
          }
        }
      } catch {}
    }

    // 2. Presentation dimensions
    let sldCx = 12192000;
    let sldCy = 6858000;
    const presXml = await zip.file('ppt/presentation.xml')?.async('string').catch(() => '');
    if (presXml) {
      const presDoc = parser.parseFromString(presXml, 'application/xml');
      const sldSz = presDoc.getElementsByTagNameNS('*', 'sldSz')[0];
      const cxVal = Number(sldSz?.getAttribute('cx'));
      const cyVal = Number(sldSz?.getAttribute('cy'));
      if (Number.isFinite(cxVal) && cxVal > 0 && Number.isFinite(cyVal) && cyVal > 0) {
        sldCx = cxVal;
        sldCy = cyVal;
      }
    }

    const slideEntries = Object.keys(zip.files)
      .map((path) => {
        const m = /^ppt\/slides\/slide(\d+)\.xml$/i.exec(path);
        return m ? { path, num: Number(m[1]) } : null;
      })
      .filter((x): x is { path: string; num: number } => Boolean(x))
      .sort((a, b) => a.num - b.num);

    const totalSlides = slideEntries.length;
    if (totalSlides === 0) {
      const cover = pptThumbnailDataUrl || renderFallbackPptCard(file.name, 'Ø¹Ø±Ø¶ PowerPoint');
      return { pageCount: 1, slideImages: cover ? [cover] : [] };
    }

    const canvasW = 1080;
    const canvasH = Math.round((canvasW * sldCy) / sldCx);
    const scaleX = canvasW / sldCx;
    const scaleY = canvasH / sldCy;
    const limit = Math.min(totalSlides, maxSlides);
    const slideImages: string[] = [];

    // 3. Parse presentation Theme + Master clrMap
    const themeCtx: PptThemeContext = {
      clrScheme: {
        dk1: '#000000',
        lt1: '#ffffff',
        dk2: '#1f2937',
        lt2: '#f3f4f6',
        accent1: '#2563eb',
        accent2: '#ea580c',
        accent3: '#64748b',
        accent4: '#eab308',
        accent5: '#0284c7',
        accent6: '#16a34a',
        hlink: '#2563eb',
        folHlink: '#7c3aed'
      },
      clrMap: {
        bg1: 'lt1',
        tx1: 'dk1',
        bg2: 'lt2',
        tx2: 'dk2',
        accent1: 'accent1',
        accent2: 'accent2',
        accent3: 'accent3',
        accent4: 'accent4',
        accent5: 'accent5',
        accent6: 'accent6',
        hlink: 'hlink',
        folHlink: 'folHlink'
      },
      bgFillStyles: [],
      fillStyles: []
    };

    const themeFileKey = Object.keys(zip.files).find((k) => /^ppt\/theme\/theme\d+\.xml$/i.test(k));
    if (themeFileKey) {
      const themeXml = await zip.file(themeFileKey)?.async('string').catch(() => '');
      if (themeXml) {
        const themeDoc = parser.parseFromString(themeXml, 'application/xml');
        const clrSchemeEl = themeDoc.getElementsByTagNameNS('*', 'clrScheme')[0];
        if (clrSchemeEl) {
          for (let i = 0; i < clrSchemeEl.children.length; i++) {
            const slot = clrSchemeEl.children[i];
            const srgb = slot.getElementsByTagNameNS('*', 'srgbClr')[0];
            const sys = slot.getElementsByTagNameNS('*', 'sysClr')[0];
            const rawHex = srgb?.getAttribute('val') || sys?.getAttribute('lastClr') || '';
            if (/^[0-9a-fA-F]{6}$/.test(rawHex)) {
              themeCtx.clrScheme[slot.localName] = `#${rawHex}`;
            }
          }
        }
        const fmtScheme = themeDoc.getElementsByTagNameNS('*', 'fmtScheme')[0];
        const fillStyleLst = fmtScheme?.getElementsByTagNameNS('*', 'fillStyleLst')[0];
        if (fillStyleLst) {
          themeCtx.fillStyles = Array.from(fillStyleLst.children);
        }
        const bgFillStyleLst = fmtScheme?.getElementsByTagNameNS('*', 'bgFillStyleLst')[0];
        if (bgFillStyleLst) {
          themeCtx.bgFillStyles = Array.from(bgFillStyleLst.children);
        }
      }
    }

    // Read master1 clrMap if present
    const firstMasterKey = Object.keys(zip.files).find((k) => /^ppt\/slideMasters\/slideMaster\d+\.xml$/i.test(k));
    if (firstMasterKey) {
      const mXml = await zip.file(firstMasterKey)?.async('string').catch(() => '');
      if (mXml) {
        const mDoc = parser.parseFromString(mXml, 'application/xml');
        const clrMapEl = mDoc.getElementsByTagNameNS('*', 'clrMap')[0];
        if (clrMapEl) {
          for (const attr of Array.from(clrMapEl.attributes)) {
            if (attr.name && attr.value) themeCtx.clrMap[attr.name] = attr.value;
          }
        }
      }
    }

    const imgCache = new Map<string, HTMLImageElement | null>();
    const loadImageFromZip = async (zipPath: string): Promise<HTMLImageElement | null> => {
      if (imgCache.has(zipPath)) return imgCache.get(zipPath) || null;
      const entry = zip.file(zipPath);
      if (!entry || /\.(emf|wmf)$/i.test(zipPath)) {
        imgCache.set(zipPath, null);
        return null;
      }
      try {
        const b64 = await entry.async('base64');
        const mime = guessMimeFromMediaPath(zipPath);
        const loaded = await loadCanvasImage(`data:${mime};base64,${b64}`);
        imgCache.set(zipPath, loaded);
        return loaded;
      } catch {
        imgCache.set(zipPath, null);
        return null;
      }
    };

    const masterOrLayoutCache = new Map<string, ParsedMasterOrLayout | null>();
    const loadMasterOrLayout = async (xmlPath: string): Promise<ParsedMasterOrLayout | null> => {
      if (masterOrLayoutCache.has(xmlPath)) return masterOrLayoutCache.get(xmlPath) || null;
      const xmlStr = await zip.file(xmlPath)?.async('string').catch(() => '');
      if (!xmlStr) {
        masterOrLayoutCache.set(xmlPath, null);
        return null;
      }
      const doc = parser.parseFromString(xmlStr, 'application/xml');
      const dir = xmlPath.slice(0, xmlPath.lastIndexOf('/'));
      const base = xmlPath.slice(xmlPath.lastIndexOf('/') + 1);
      const relsXml = await zip.file(`${dir}/_rels/${base}.rels`)?.async('string').catch(() => '');
      const relMap = parseSlideRelMap(relsXml, xmlPath);
      const cSld = firstDirectChildByLocalName(doc.documentElement, 'cSld');
      const bg = firstDirectChildByLocalName(cSld, 'bg');
      const bgRef = bg ? firstDirectChildByLocalName(bg, 'bgRef') : null;
      const showMasterSp = doc.documentElement.getAttribute('showMasterSp') !== '0';

      const spTree = cSld ? firstDirectChildByLocalName(cSld, 'spTree') : null;
      const decorativeNodes: Element[] = [];
      const placeholders: PlaceholderLayoutMeta[] = [];

      if (spTree) {
        for (const child of Array.from(spTree.children)) {
          if (child.localName === 'nvGrpSpPr' || child.localName === 'grpSpPr') continue;
          const ph = child.getElementsByTagNameNS('*', 'ph')[0];
          if (ph) {
            const meta = parsePlaceholderMeta(child, scaleX, scaleY, themeCtx);
            if (meta) placeholders.push(meta);
          } else {
            decorativeNodes.push(child);
          }
        }
      }

      const parsed: ParsedMasterOrLayout = {
        xmlPath,
        doc,
        relMap,
        bgNode: bg,
        bgRefNode: bgRef,
        showMasterSp,
        decorativeNodes,
        placeholders
      };
      masterOrLayoutCache.set(xmlPath, parsed);
      return parsed;
    };

    const paintBackgroundNode = async (
      ctx: CanvasRenderingContext2D,
      bgNode: Element | null,
      relMap: Map<string, { target: string; type: string }>
    ): Promise<{ painted: boolean; isDark: boolean }> => {
      if (!bgNode) return { painted: false, isDark: false };

      const bgPr = firstDirectChildByLocalName(bgNode, 'bgPr');
      if (bgPr) {
        const blipEmbed = extractBlipEmbedId(firstDirectChildByLocalName(bgPr, 'blipFill'));
        if (blipEmbed) {
          const target = relMap.get(blipEmbed)?.target;
          if (target) {
            const bgImg = await loadImageFromZip(target);
            if (bgImg) {
              ctx.drawImage(bgImg, 0, 0, canvasW, canvasH);
              return { painted: true, isDark: false };
            }
          }
        }
        const fillRes = resolveContainerFill(ctx, bgPr, 0, 0, canvasW, canvasH, themeCtx);
        if (fillRes && !fillRes.explicitNoFill && fillRes.style) {
          ctx.fillStyle = fillRes.style;
          ctx.fillRect(0, 0, canvasW, canvasH);
          return { painted: true, isDark: isHexDark(fillRes.baseHex) };
        }
      }

      const bgRef = firstDirectChildByLocalName(bgNode, 'bgRef');
      if (bgRef) {
        const idx = Number(bgRef.getAttribute('idx') || 0);
        const refClr = resolveColorFromNode(bgRef, themeCtx);
        if (refClr) {
          ctx.fillStyle = refClr.css;
          ctx.fillRect(0, 0, canvasW, canvasH);
          // Subtle radial depth if idx > 1000
          if (idx >= 1002 && !isHexDark(refClr.hex)) {
            const g = ctx.createRadialGradient(canvasW * 0.5, canvasH * 0.45, 50, canvasW * 0.5, canvasH * 0.5, canvasW * 0.75);
            g.addColorStop(0, 'rgba(255,255,255,0.28)');
            g.addColorStop(1, 'rgba(0,0,0,0.06)');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, canvasW, canvasH);
          }
          return { painted: true, isDark: isHexDark(refClr.hex) };
        }
      }
      return { painted: false, isDark: false };
    };

    const renderElementList = async (
      ctx: CanvasRenderingContext2D,
      elements: Element[],
      relMap: Map<string, { target: string; type: string }>,
      slideIsDark: boolean,
      layoutMetaList: PlaceholderLayoutMeta[],
      masterMetaList: PlaceholderLayoutMeta[],
      txOffsetX = 0,
      txOffsetY = 0,
      txScaleX = 1,
      txScaleY = 1
    ): Promise<boolean> => {
      let anyDrawn = false;

      for (const el of elements) {
        const tag = el.localName;

        // 1. Grouped shapes (<p:grpSp>) â€” transform children faithfully
        if (tag === 'grpSp') {
          const grpSpPr = firstDirectChildByLocalName(el, 'grpSpPr');
          const xfrm = firstDirectChildByLocalName(grpSpPr, 'xfrm');
          const off = firstDirectChildByLocalName(xfrm, 'off');
          const ext = firstDirectChildByLocalName(xfrm, 'ext');
          const chOff = firstDirectChildByLocalName(xfrm, 'chOff');
          const chExt = firstDirectChildByLocalName(xfrm, 'chExt');

          let subScaleX = txScaleX;
          let subScaleY = txScaleY;
          let subOffX = txOffsetX;
          let subOffY = txOffsetY;

          if (off && ext && chOff && chExt) {
            const gX = Number(off.getAttribute('x') || 0) * scaleX * txScaleX;
            const gY = Number(off.getAttribute('y') || 0) * scaleY * txScaleY;
            const gW = Number(ext.getAttribute('cx') || 1) * scaleX * txScaleX;
            const gH = Number(ext.getAttribute('cy') || 1) * scaleY * txScaleY;
            const cX = Number(chOff.getAttribute('x') || 0) * scaleX;
            const cY = Number(chOff.getAttribute('y') || 0) * scaleY;
            const cW = Number(chExt.getAttribute('cx') || 1) * scaleX;
            const cH = Number(chExt.getAttribute('cy') || 1) * scaleY;
            subScaleX = cW > 0 ? gW / cW : txScaleX;
            subScaleY = cH > 0 ? gH / cH : txScaleY;
            subOffX = txOffsetX + gX - cX * subScaleX;
            subOffY = txOffsetY + gY - cY * subScaleY;
          }

          const inner = Array.from(el.children).filter(
            (c) => c.localName !== 'nvGrpSpPr' && c.localName !== 'grpSpPr'
          );
          const subDrawn = await renderElementList(
            ctx,
            inner,
            relMap,
            slideIsDark,
            layoutMetaList,
            masterMetaList,
            subOffX,
            subOffY,
            subScaleX,
            subScaleY
          );
          if (subDrawn) anyDrawn = true;
          continue;
        }

        // 2. Picture (<p:pic>)
        if (tag === 'pic') {
          const spPr = firstDirectChildByLocalName(el, 'spPr');
          const xfrm = firstDirectChildByLocalName(spPr, 'xfrm');
          const off = firstDirectChildByLocalName(xfrm, 'off');
          const ext = firstDirectChildByLocalName(xfrm, 'ext');
          const rId = extractBlipEmbedId(firstDirectChildByLocalName(el, 'blipFill') || el);
          const target = relMap.get(rId)?.target;
          if (!target) continue;
          const img = await loadImageFromZip(target);
          if (!img) continue;

          const x = txOffsetX + (Number(off?.getAttribute('x')) || 0) * scaleX * txScaleX;
          const y = txOffsetY + (Number(off?.getAttribute('y')) || 0) * scaleY * txScaleY;
          const w = (Number(ext?.getAttribute('cx')) || sldCx * 0.5) * scaleX * txScaleX;
          const h = (Number(ext?.getAttribute('cy')) || sldCy * 0.5) * scaleY * txScaleY;
          if (w > 2 && h > 2) {
            ctx.save();
            const prstGeom = firstDirectChildByLocalName(spPr, 'prstGeom')?.getAttribute('prst') || '';
            if (prstGeom && prstGeom !== 'rect') {
              tracePresetGeometry(ctx, prstGeom, x, y, w, h);
              ctx.clip();
            }
            ctx.drawImage(img, x, y, w, h);
            ctx.restore();
            anyDrawn = true;
          }
          continue;
        }

        // 3. GraphicFrame / Table (<p:graphicFrame><a:tbl>)
        if (tag === 'graphicFrame') {
          const tbl = el.getElementsByTagNameNS('*', 'tbl')[0];
          const xfrm = firstDirectChildByLocalName(el, 'xfrm');
          const off = firstDirectChildByLocalName(xfrm, 'off');
          const ext = firstDirectChildByLocalName(xfrm, 'ext');
          if (tbl && off && ext) {
            const tx = txOffsetX + Number(off.getAttribute('x') || 0) * scaleX * txScaleX;
            const ty = txOffsetY + Number(off.getAttribute('y') || 0) * scaleY * txScaleY;
            const tw = Number(ext.getAttribute('cx') || 0) * scaleX * txScaleX;
            const rows = directChildrenByLocalName(tbl, 'tr');
            const gridCols = tbl.getElementsByTagNameNS('*', 'gridCol');
            const colWidths = Array.from(gridCols).map((gc) => Number(gc.getAttribute('w') || 0) * scaleX * txScaleX);
            const totalColW = colWidths.reduce((s, n) => s + n, 0) || tw || canvasW * 0.8;
            let rowY = ty;
            for (let rIdx = 0; rIdx < rows.length; rIdx++) {
              const row = rows[rIdx];
              const rowH = Math.max(24, Number(row.getAttribute('h') || 360000) * scaleY * txScaleY);
              const cells = directChildrenByLocalName(row, 'tc');
              let cellX = tx;
              for (let cIdx = 0; cIdx < cells.length; cIdx++) {
                const cell = cells[cIdx];
                const cellW = colWidths[cIdx] ? (colWidths[cIdx] / totalColW) * (tw || totalColW) : (tw || totalColW) / Math.max(1, cells.length);
                const tcPr = firstDirectChildByLocalName(cell, 'tcPr');
                const cFill = resolveContainerFill(ctx, tcPr, cellX, rowY, cellW, rowH, themeCtx);
                if (cFill && !cFill.explicitNoFill && cFill.style) {
                  ctx.fillStyle = cFill.style;
                  ctx.fillRect(cellX, rowY, cellW, rowH);
                } else {
                  ctx.fillStyle = rIdx === 0 ? 'rgba(37, 99, 235, 0.14)' : 'rgba(255,255,255,0.65)';
                  ctx.fillRect(cellX, rowY, cellW, rowH);
                }
                ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
                ctx.lineWidth = 1;
                ctx.strokeRect(cellX, rowY, cellW, rowH);

                const cText = Array.from(cell.getElementsByTagNameNS('*', 't')).map((n) => n.textContent || '').join(' ').trim();
                if (cText) {
                  const isAr = /[\u0600-\u06FF]/.test(cText);
                  const darkCell = cFill?.baseHex ? isHexDark(cFill.baseHex) : slideIsDark;
                  ctx.direction = isAr ? 'rtl' : 'ltr';
                  ctx.textAlign = 'center';
                  ctx.font = `${rIdx === 0 ? '800' : '600'} 14px Cairo, Segoe UI, sans-serif`;
                  ctx.fillStyle = darkCell ? '#ffffff' : '#0f172a';
                  ctx.fillText(cText.slice(0, 42), cellX + cellW / 2, rowY + rowH / 2 + 5, Math.max(20, cellW - 8));
                }
                cellX += cellW;
              }
              rowY += rowH;
            }
            if (rows.length > 0) anyDrawn = true;
          }
          continue;
        }

        // 4. Shape / TextBox (<p:sp>)
        if (tag !== 'sp') continue;

        const spPr = firstDirectChildByLocalName(el, 'spPr');
        const xfrm = firstDirectChildByLocalName(spPr, 'xfrm');
        const off = firstDirectChildByLocalName(xfrm, 'off');
        const ext = firstDirectChildByLocalName(xfrm, 'ext');

        const phNode = el.getElementsByTagNameNS('*', 'ph')[0];
        const phType = phNode?.getAttribute('type') || (phNode ? 'body' : '');
        const phIdx = phNode?.getAttribute('idx') || '';
        const matchedLayout = phNode
          ? layoutMetaList.find((m) => (phIdx && m.idx === phIdx) || m.type === phType) ||
            masterMetaList.find((m) => (phIdx && m.idx === phIdx) || m.type === phType)
          : undefined;

        const hasOwnBox = Boolean(off && ext && Number(ext.getAttribute('cx')) > 0 && Number(ext.getAttribute('cy')) > 0);
        const bx = hasOwnBox
          ? txOffsetX + Number(off!.getAttribute('x')) * scaleX * txScaleX
          : (matchedLayout?.x ?? 0);
        const by = hasOwnBox
          ? txOffsetY + Number(off!.getAttribute('y')) * scaleY * txScaleY
          : (matchedLayout?.y ?? 0);
        const bw = hasOwnBox
          ? Number(ext!.getAttribute('cx')) * scaleX * txScaleX
          : (matchedLayout?.w ?? 0);
        const bh = hasOwnBox
          ? Number(ext!.getAttribute('cy')) * scaleY * txScaleY
          : (matchedLayout?.h ?? 0);
        const hasBox = bw > 2 && bh > 2;

        // Paint shape fill / theme style fill / border
        let shapeFillRes = hasBox && spPr ? resolveContainerFill(ctx, spPr, bx, by, bw, bh, themeCtx) : null;
        if (hasBox && !shapeFillRes) {
          const styleEl = firstDirectChildByLocalName(el, 'style');
          const fillRef = firstDirectChildByLocalName(styleEl, 'fillRef');
          const fillIdx = Number(fillRef?.getAttribute('idx') || 0);
          if (fillRef && fillIdx > 0) {
            const refC = resolveColorFromNode(fillRef, themeCtx);
            if (refC) shapeFillRes = { style: refC.css, baseHex: refC.hex };
          }
        }
        const lnEl = spPr ? firstDirectChildByLocalName(spPr, 'ln') : null;
        const lnHasNoFill = Boolean(lnEl && firstDirectChildByLocalName(lnEl, 'noFill'));
        const lnFill = !lnHasNoFill && lnEl ? resolveContainerFill(ctx, lnEl, bx, by, bw, bh, themeCtx) : null;
        const lnWidth = Math.max(1, (Number(lnEl?.getAttribute('w') || 12700) * scaleX) || 1.5);
        const prstGeom = firstDirectChildByLocalName(spPr, 'prstGeom')?.getAttribute('prst') || 'rect';

        if (hasBox && ((shapeFillRes && !shapeFillRes.explicitNoFill && shapeFillRes.style) || (lnFill && lnFill.style))) {
          ctx.save();
          tracePresetGeometry(ctx, prstGeom, bx, by, bw, bh);
          if (shapeFillRes && !shapeFillRes.explicitNoFill && shapeFillRes.style) {
            ctx.fillStyle = shapeFillRes.style;
            ctx.fill();
            anyDrawn = true;
          }
          if (lnFill && lnFill.style && !lnFill.explicitNoFill) {
            ctx.strokeStyle = lnFill.style;
            ctx.lineWidth = Math.min(8, lnWidth);
            ctx.stroke();
            anyDrawn = true;
          }
          ctx.restore();
        }

        // Paint blipFill inside a shape if present
        if (hasBox && spPr) {
          const spBlipId = extractBlipEmbedId(firstDirectChildByLocalName(spPr, 'blipFill'));
          if (spBlipId) {
            const target = relMap.get(spBlipId)?.target;
            if (target) {
              const img = await loadImageFromZip(target);
              if (img) {
                ctx.save();
                tracePresetGeometry(ctx, prstGeom, bx, by, bw, bh);
                ctx.clip();
                ctx.drawImage(img, bx, by, bw, bh);
                ctx.restore();
                anyDrawn = true;
              }
            }
          }
        }

        const txBody = firstDirectChildByLocalName(el, 'txBody');
        if (!txBody || !hasBox) continue;

        const pNodes = directChildrenByLocalName(txBody, 'p');
        if (pNodes.length === 0) continue;

        const boxIsDark = shapeFillRes?.baseHex ? isHexDark(shapeFillRes.baseHex) : slideIsDark;
        const bodyPr = firstDirectChildByLocalName(txBody, 'bodyPr');
        const vAnchor = bodyPr?.getAttribute('anchor') || 't';
        const lIns = bodyPr?.hasAttribute('lIns') ? Number(bodyPr.getAttribute('lIns')) * scaleX : 10;
        const rIns = bodyPr?.hasAttribute('rIns') ? Number(bodyPr.getAttribute('rIns')) * scaleX : 10;
        const tIns = bodyPr?.hasAttribute('tIns') ? Number(bodyPr.getAttribute('tIns')) * scaleY : 8;
        const padLeft = Math.max(6, Math.min(28, lIns));
        const padRight = Math.max(6, Math.min(28, rIns));
        const usableW = Math.max(40, bw - padLeft - padRight);

        // Pre-measure paragraphs to support middle/bottom vertical anchoring cleanly
        interface MeasuredPara {
          lines: string[];
          pxSize: number;
          lineHeight: number;
          fontStr: string;
          fillColor: string;
          align: CanvasTextAlign;
          anchorX: number;
          isAr: boolean;
        }
        const measured: MeasuredPara[] = [];
        let totalTextHeight = 0;

        for (let pIdx = 0; pIdx < pNodes.length; pIdx++) {
          const pNode = pNodes[pIdx];
          const runs = directChildrenByLocalName(pNode, 'r');
          const pPr = firstDirectChildByLocalName(pNode, 'pPr');
          let rawText = Array.from(pNode.getElementsByTagNameNS('*', 't')).map((n) => n.textContent || '').join('');
          const buChar = pPr?.getElementsByTagNameNS('*', 'buChar')[0]?.getAttribute('char');
          const buAuto = pPr?.getElementsByTagNameNS('*', 'buAutoNum')[0];
          const hasNoBullet = Boolean(pPr?.getElementsByTagNameNS('*', 'buNone')[0]);
          rawText = rawText.replace(/\s+/g, ' ').trim();
          if (!rawText) continue;

          const text = !hasNoBullet && buChar
            ? `${buChar} ${rawText}`
            : !hasNoBullet && buAuto
            ? `${pIdx + 1}. ${rawText}`
            : rawText;

          const rPr = firstDirectChildByLocalName(runs[0], 'rPr') || firstDirectChildByLocalName(pPr, 'defRPr');
          const szAttr = Number(rPr?.getAttribute('sz'));
          const fallbackPx = matchedLayout?.defaultSzPx || (phType === 'ctrTitle' || phType === 'title' ? 34 : 21);
          const ptToPxScale = canvasW / (sldCx / 12700);
          const pxSize = Math.min(
            58,
            Math.max(
              14,
              Number.isFinite(szAttr) && szAttr > 0 ? Math.round((szAttr / 100) * ptToPxScale * txScaleX) : fallbackPx
            )
          );
          const isBold = rPr?.getAttribute('b') === '1' || phType === 'title' || phType === 'ctrTitle' || pxSize >= 30;
          const isItalic = rPr?.getAttribute('i') === '1';
          const runInk = resolveColorFromNode(rPr, themeCtx)?.css;
          const algn = pPr?.getAttribute('algn') || matchedLayout?.defaultAlgn || (phType === 'ctrTitle' ? 'ctr' : '');
          const isAr = /[\u0600-\u06FF]/.test(text) || pPr?.getAttribute('rtl') === '1';

          const fontStr = `${isItalic ? 'italic ' : ''}${isBold ? '800' : '600'} ${pxSize}px Cairo, Segoe UI, sans-serif`;
          ctx.font = fontStr;
          const lines = wrapCanvasTextLines(ctx, text, usableW, 8);
          const lineHeight = Math.round(pxSize * 1.32);

          let align: CanvasTextAlign = 'left';
          let anchorX = bx + padLeft;
          if (algn === 'ctr') {
            align = 'center';
            anchorX = bx + bw / 2;
          } else if (algn === 'r' || (!algn && isAr)) {
            align = 'right';
            anchorX = bx + bw - padRight;
          }

          measured.push({
            lines,
            pxSize,
            lineHeight,
            fontStr,
            fillColor: runInk || matchedLayout?.defaultColorHex || (boxIsDark ? '#ffffff' : '#0f172a'),
            align,
            anchorX,
            isAr
          });
          totalTextHeight += lines.length * lineHeight + 5;
        }

        if (measured.length > 0) {
          anyDrawn = true;
          let cursorY = by + Math.max(4, Math.min(24, tIns));
          if (vAnchor === 'ctr' && totalTextHeight < bh - 12) {
            cursorY = by + (bh - totalTextHeight) / 2;
          } else if (vAnchor === 'b' && totalTextHeight < bh - 12) {
            cursorY = by + bh - totalTextHeight - 8;
          }

          ctx.save();
          ctx.beginPath();
          ctx.rect(bx - 4, by - 4, bw + 8, bh + 12);
          ctx.clip();

          for (const m of measured) {
            ctx.direction = m.isAr ? 'rtl' : 'ltr';
            ctx.textAlign = m.align;
            ctx.font = m.fontStr;
            ctx.fillStyle = m.fillColor;
            for (const ln of m.lines) {
              if (cursorY > by + bh + 6) break;
              ctx.fillText(ln, m.anchorX, cursorY + m.pxSize * 0.84);
              cursorY += m.lineHeight;
            }
            cursorY += 5;
          }
          ctx.restore();
        }
      }

      return anyDrawn;
    };

    // 4. Render slides 1..N faithfully using theme, master, layout & exact XML z-order
    for (let i = 0; i < limit; i++) {
      if (i === 0 && pptThumbnailDataUrl) {
        slideImages.push(pptThumbnailDataUrl);
        continue;
      }

      const entry = slideEntries[i];
      const xmlText = await zip.file(entry.path)?.async('string');
      if (!xmlText) continue;

      const xmlDoc = parser.parseFromString(xmlText, 'application/xml');
      const relsPath = `ppt/slides/_rels/slide${entry.num}.xml.rels`;
      const relsXml = await zip.file(relsPath)?.async('string').catch(() => '');
      const relMap = parseSlideRelMap(relsXml, entry.path);

      const layoutRel = Array.from(relMap.values()).find((r) => r.type.includes('slideLayout'));
      const layoutData = layoutRel?.target ? await loadMasterOrLayout(layoutRel.target) : null;
      const masterRel = layoutData
        ? Array.from(layoutData.relMap.values()).find((r) => r.type.includes('slideMaster'))
        : null;
      const masterData = masterRel?.target ? await loadMasterOrLayout(masterRel.target) : null;

      const canvas = document.createElement('canvas');
      canvas.width = canvasW;
      canvas.height = canvasH;
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;

      // Background inheritance order: Slide -> SlideLayout -> SlideMaster -> Light Canvas (#ffffff)
      const slideCSld = firstDirectChildByLocalName(xmlDoc.documentElement, 'cSld');
      const slideBg = firstDirectChildByLocalName(slideCSld, 'bg');
      const showMasterSp =
        xmlDoc.documentElement.getAttribute('showMasterSp') !== '0' &&
        (layoutData ? layoutData.showMasterSp : true);

      let bgPainted = await paintBackgroundNode(ctx, slideBg, relMap);
      if (!bgPainted.painted && layoutData?.bgNode) {
        bgPainted = await paintBackgroundNode(ctx, layoutData.bgNode, layoutData.relMap);
      }
      if (!bgPainted.painted && masterData?.bgNode) {
        bgPainted = await paintBackgroundNode(ctx, masterData.bgNode, masterData.relMap);
      }
      if (!bgPainted.painted) {
        const defaultBg = themeCtx.clrScheme[themeCtx.clrMap.bg1 || 'lt1'] || '#ffffff';
        ctx.fillStyle = defaultBg;
        ctx.fillRect(0, 0, canvasW, canvasH);
        bgPainted = { painted: false, isDark: isHexDark(defaultBg) };
      }

      let paintedAnything = bgPainted.painted;

      // Paint Master non-placeholder decorative layers first
      if (showMasterSp && masterData && masterData.decorativeNodes.length > 0) {
        const mDrawn = await renderElementList(
          ctx,
          masterData.decorativeNodes,
          masterData.relMap,
          bgPainted.isDark,
          [],
          []
        );
        if (mDrawn) paintedAnything = true;
      }

      // Paint Layout non-placeholder decorative layers next
      if (layoutData && layoutData.decorativeNodes.length > 0) {
        const lDrawn = await renderElementList(
          ctx,
          layoutData.decorativeNodes,
          layoutData.relMap,
          bgPainted.isDark,
          [],
          masterData?.placeholders || []
        );
        if (lDrawn) paintedAnything = true;
      }

      // Paint Slide spTree in exact DOM stacking order
      const spTree = slideCSld ? firstDirectChildByLocalName(slideCSld, 'spTree') : null;
      if (spTree) {
        const slideElements = Array.from(spTree.children).filter(
          (c) => c.localName !== 'nvGrpSpPr' && c.localName !== 'grpSpPr'
        );
        const sDrawn = await renderElementList(
          ctx,
          slideElements,
          relMap,
          bgPainted.isDark,
          layoutData?.placeholders || [],
          masterData?.placeholders || []
        );
        if (sDrawn) paintedAnything = true;
      }

      if (!paintedAnything && i === 0) {
        slideImages.push(renderFallbackPptCard(file.name, `${totalSlides} Ø´Ø±ÙŠØ­Ø©`));
      } else {
        slideImages.push(canvasToCompactDataUrl(canvas, 0.8, 175_000));
      }
    }

    return {
      pageCount: totalSlides,
      slideImages: slideImages.length > 0 ? slideImages : [renderFallbackPptCard(file.name, `${totalSlides} Ø´Ø±ÙŠØ­Ø©`)]
    };
  } catch {
    const cover = renderFallbackPptCard(file.name, 'Ø¹Ø±Ø¶ ØªÙ‚Ø¯ÙŠÙ…ÙŠ PowerPoint');
    return { pageCount: 1, slideImages: cover ? [cover] : [] };
  }
}

const MEDIA_PART_CHARS = 540000;

function resolveWallUploadExt(fileName: string, mimeType: string): string {
  const nameExt = (fileName.split('.').pop() || '').toLowerCase();
  const allowed = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif', 'mp4', 'webm', 'mov', 'pdf', 'ppt', 'pptx']);
  if (allowed.has(nameExt)) return nameExt;
  const m = String(mimeType || '').toLowerCase();
  if (m.includes('mp4')) return 'mp4';
  if (m.includes('webm')) return 'webm';
  if (m.includes('quicktime')) return 'mov';
  if (m.includes('pdf')) return 'pdf';
  if (m.includes('presentationml')) return 'pptx';
  if (m.includes('powerpoint')) return 'ppt';
  if (m.includes('png')) return 'png';
  if (m.includes('webp')) return 'webp';
  if (m.includes('gif')) return 'gif';
  return 'jpg';
}

async function computeSha256Hex24(file: File): Promise<string | null> {
  try {
    if (!globalThis.crypto?.subtle) return null;
    const buf = await file.arrayBuffer();
    const digest = await globalThis.crypto.subtle.digest('SHA-256', buf);
    const bytes = new Uint8Array(digest);
    let hex = '';
    for (let i = 0; i < bytes.length; i++) {
      hex += bytes[i].toString(16).padStart(2, '0');
    }
    return hex.slice(0, 24);
  } catch {
    return null;
  }
}

export async function uploadWallMediaFile(file: File): Promise<UploadedWallMediaResult> {
  if (file.size > 18 * 1024 * 1024) {
    throw new Error('Ø­Ø¬Ù… Ø§Ù„Ù…Ù„Ù Ø£ÙƒØ¨Ø± Ù…Ù† 18 Ù…ÙŠØ¬Ø§Ø¨Ø§ÙŠØª â€” ÙŠØ±Ø¬Ù‰ Ø¶ØºØ· Ø§Ù„ÙÙŠØ¯ÙŠÙˆ Ø£Ùˆ Ø§Ù„Ù…Ù„Ù Ø£ÙˆÙ„Ø§Ù‹');
  }
  const cleanName = file.name || `upload-${Date.now()}`;
  const dataUrl = await readFileAsDataUrl(file);

  // Use stateless chunked upload for files > 2.2MB (works seamlessly on both Cloud 4.5MB limit & Cloud Run up to 18MB)
  // If Firestore quota is temporarily full (503), fall back automatically to /api/wall/upload-media local disk storage.
  if (file.size > 2.2 * 1024 * 1024) {
    try {
      const hash = await computeSha256Hex24(file);
      const commaIdx = dataUrl.indexOf(',');
      if (hash && commaIdx > 0) {
        const b64 = dataUrl.slice(commaIdx + 1).replace(/\s+/g, '');
        const ext = resolveWallUploadExt(cleanName, file.type || '');
        const totalParts = Math.ceil(b64.length / MEDIA_PART_CHARS);
        if (totalParts >= 1 && totalParts <= 48) {
          for (let i = 0; i < totalParts; i += 2) {
            const batch = [i, i + 1].filter((idx) => idx < totalParts);
            await Promise.all(
              batch.map(async (idx) => {
                const partNumber = idx + 1;
                const chunkBase64 = b64.slice(idx * MEDIA_PART_CHARS, (idx + 1) * MEDIA_PART_CHARS);
                const partRes = await fetch('/api/wall/upload-media-part', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ hash, ext, partNumber, totalParts, chunkBase64 })
                });
                const partData = await partRes.json().catch(() => null);
                if (!partRes.ok || !partData?.success) {
                  throw new Error(partData?.error || `ØªØ¹Ø°Ø± Ø±ÙØ¹ Ø¬Ø²Ø¡ (${partNumber}/${totalParts})`);
                }
              })
            );
          }
          const finRes = await fetch('/api/wall/upload-media-finalize', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              hash,
              ext,
              fileName: cleanName,
              mimeType: file.type || '',
              totalParts,
              fileSize: file.size
            })
          });
          const finData = await finRes.json().catch(() => null);
          if (!finRes.ok || !finData?.success || !finData?.url) {
            throw new Error(finData?.error || 'ØªØ¹Ø°Ø± ØªØ£ÙƒÙŠØ¯ Ø­ÙØ¸ Ø§Ù„Ù…Ù„Ù ÙÙŠ Ø§Ù„Ø³Ø­Ø§Ø¨Ø©');
          }
          return {
            url: finData.url,
            mediaType: finData.mediaType,
            fileName: finData.fileName || cleanName,
            fileSize: finData.fileSize || file.size,
            mimeType: finData.mimeType || file.type,
            cloudSaved: Boolean(finData.cloudSaved)
          };
        }
      }
    } catch {
      // Fallback to direct /api/wall/upload-media below
    }
  }

  const res = await fetch('/api/wall/upload-media', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      dataUrl,
      fileName: cleanName,
      mimeType: file.type || ''
    })
  });
  const data = await res.json();
  if (!res.ok || !data?.success || !data?.url) {
    throw new Error(data?.error || 'ØªØ¹Ø°Ø± Ø±ÙØ¹ Ø§Ù„Ù…Ù„Ù Ø¥Ù„Ù‰ Ø§Ù„Ø®Ø§Ø¯Ù…');
  }
  return {
    url: data.url,
    mediaType: data.mediaType,
    fileName: data.fileName || cleanName,
    fileSize: data.fileSize || file.size,
    mimeType: data.mimeType || file.type,
    cloudSaved: Boolean(data.cloudSaved)
  };
}

export async function uploadWallDataUrlMedia(dataUrl: string, fileName = 'slide.webp'): Promise<string> {
  if (!dataUrl || !dataUrl.startsWith('data:')) return dataUrl;
  const mimeMatch = /^data:([^;]+);base64,/.exec(dataUrl);
  const detectedMime = mimeMatch?.[1] || 'image/jpeg';
  const ext = detectedMime.includes('webp') ? 'webp' : detectedMime.includes('png') ? 'png' : 'jpg';
  const finalName = fileName.includes('.') ? fileName.replace(/\.[^.]+$/, `.${ext}`) : `${fileName}.${ext}`;
  try {
    const res = await fetch('/api/wall/upload-media', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        dataUrl,
        fileName: finalName,
        mimeType: detectedMime
      })
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.success && data?.url) {
      return String(data.url);
    }
  } catch {}
  return dataUrl;
}
