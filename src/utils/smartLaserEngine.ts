import {
  DrawPoint,
  RecognizedShape,
  detectAndSnapShape,
  recognizeHandwrittenGlyph
} from './smartDrawEngine';
import { getStaffAuthHeaders } from './authHeaders';

export type LaserShape =
  | RecognizedShape
  | { type: 'arrow'; x1: number; y1: number; x2: number; y2: number };

export interface LaserQueueItem {
  id: number;
  kind: 'stroke' | 'shape' | 'text' | 'multi_stroke';
  color: string;
  lineWidth: number;
  createdAt: number;
  expireAt: number;
  fadeMs: number;
  points?: DrawPoint[];
  strokes?: DrawPoint[][];
  shape?: LaserShape;
  text?: string;
  x?: number;
  y?: number;
  fontSize?: number;
}

interface PendingStroke {
  id: number;
  points: DrawPoint[];
  color: string;
  lineWidth: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  width: number;
  height: number;
  snappedShape: LaserShape | null;
}

export interface SmartLaserOptions {
  maxItems?: number;
  ttlMs?: number;
  fadeMs?: number;
  overflowFadeMs?: number;
  digitPauseMs?: number;
  defaultColor?: string;
  lineWidth?: number;
  enableAiRecognition?: boolean;
  onFrameRendered?: () => void;
  onQueueChanged?: (activeCount: number) => void;
}

const TEMPLATE_SIZE = 28;
const DIGIT_CHARSET = '0123456789+-=';
let cachedDigitTemplates: Array<{ char: string; vec: Float32Array; norm: number }> | null = null;

function buildDigitVector(canvas: HTMLCanvasElement): { vec: Float32Array; norm: number } {
  const ctx = canvas.getContext('2d');
  const vec = new Float32Array(TEMPLATE_SIZE * TEMPLATE_SIZE);
  if (!ctx) return { vec, norm: 1 };
  const img = ctx.getImageData(0, 0, TEMPLATE_SIZE, TEMPLATE_SIZE).data;

  let minX = TEMPLATE_SIZE, minY = TEMPLATE_SIZE, maxX = -1, maxY = -1;
  for (let y = 0; y < TEMPLATE_SIZE; y++) {
    for (let x = 0; x < TEMPLATE_SIZE; x++) {
      if (img[(y * TEMPLATE_SIZE + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  let sumSq = 0;
  if (maxX >= minX && maxY >= minY && typeof document !== 'undefined') {
    const normCanvas = document.createElement('canvas');
    normCanvas.width = TEMPLATE_SIZE;
    normCanvas.height = TEMPLATE_SIZE;
    const nCtx = normCanvas.getContext('2d');
    if (nCtx) {
      const sw = maxX - minX + 1;
      const sh = maxY - minY + 1;
      const targetDim = TEMPLATE_SIZE - 4;
      const scale = Math.min(targetDim / sw, targetDim / sh);
      const dw = sw * scale;
      const dh = sh * scale;
      nCtx.drawImage(canvas, minX, minY, sw, sh, (TEMPLATE_SIZE - dw) / 2, (TEMPLATE_SIZE - dh) / 2, dw, dh);
      const nImg = nCtx.getImageData(0, 0, TEMPLATE_SIZE, TEMPLATE_SIZE).data;
      for (let i = 0; i < TEMPLATE_SIZE * TEMPLATE_SIZE; i++) {
        const val = nImg[i * 4 + 3] / 255;
        vec[i] = val;
        sumSq += val * val;
      }
    }
  }

  return { vec, norm: Math.sqrt(sumSq) || 1 };
}

function getDigitTemplates() {
  if (cachedDigitTemplates) return cachedDigitTemplates;
  if (typeof document === 'undefined') return [];

  const list: Array<{ char: string; vec: Float32Array; norm: number }> = [];
  const canvas = document.createElement('canvas');
  canvas.width = TEMPLATE_SIZE;
  canvas.height = TEMPLATE_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return [];

  const fonts = [
    `900 22px 'Cairo', 'Segoe UI', Arial, sans-serif`,
    `bold 22px Georgia, serif`
  ];

  for (const ch of DIGIT_CHARSET) {
    for (const font of fonts) {
      ctx.clearRect(0, 0, TEMPLATE_SIZE, TEMPLATE_SIZE);
      ctx.fillStyle = '#000000';
      ctx.font = font;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ch, TEMPLATE_SIZE / 2, TEMPLATE_SIZE / 2 + 1);
      const { vec, norm } = buildDigitVector(canvas);
      if (norm > 0.1) {
        list.push({ char: ch, vec, norm });
      }
    }
  }

  cachedDigitTemplates = list;
  return list;
}

function recognizeDigitCluster(strokes: DrawPoint[][]): { char: string; confidence: number } | null {
  if (!strokes.length || typeof document === 'undefined') return null;

  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  let totalPoints = 0;
  for (const st of strokes) {
    for (const p of st) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
      totalPoints++;
    }
  }
  if (totalPoints < 3) return null;

  const width = Math.max(6, maxX - minX);
  const height = Math.max(6, maxY - minY);
  const aspect = width / height;

  // Reject clearly wide cursive multi-letter strokes (e.g. Arabic connected words like "كوس")
  if (aspect > 1.38 && strokes.length === 1) {
    return null;
  }

  // Quick '-' recognition
  if (strokes.length === 1 && width > 14 && height < width * 0.24) {
    return { char: '-', confidence: 0.92 };
  }
  // Quick '1' recognition for tall slender upright vertical strokes (only when height is clear)
  if (strokes.length === 1 && height > 24 && width < height * 0.28) {
    return { char: '1', confidence: 0.86 };
  }

  const drawCanvas = document.createElement('canvas');
  drawCanvas.width = TEMPLATE_SIZE;
  drawCanvas.height = TEMPLATE_SIZE;
  const ctx = drawCanvas.getContext('2d');
  if (!ctx) return null;

  const targetDim = TEMPLATE_SIZE - 6;
  const scale = Math.min(targetDim / width, targetDim / height);
  const dw = width * scale;
  const dh = height * scale;
  const ox = (TEMPLATE_SIZE - dw) / 2;
  const oy = (TEMPLATE_SIZE - dh) / 2;

  ctx.clearRect(0, 0, TEMPLATE_SIZE, TEMPLATE_SIZE);
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const st of strokes) {
    if (!st.length) continue;
    ctx.beginPath();
    ctx.moveTo(ox + (st[0].x - minX) * scale, oy + (st[0].y - minY) * scale);
    if (st.length === 1) {
      ctx.lineTo(ox + (st[0].x - minX) * scale + 0.5, oy + (st[0].y - minY) * scale + 0.5);
    } else {
      for (let i = 1; i < st.length; i++) {
        ctx.lineTo(ox + (st[i].x - minX) * scale, oy + (st[i].y - minY) * scale);
      }
    }
    ctx.stroke();
  }

  const input = buildDigitVector(drawCanvas);
  const templates = getDigitTemplates();
  const scoreMap = new Map<string, number>();

  for (const tpl of templates) {
    let dot = 0;
    for (let i = 0; i < input.vec.length; i++) {
      dot += input.vec[i] * tpl.vec[i];
    }
    let cosine = dot / (input.norm * tpl.norm);
    const c = tpl.char;
    if (c === '0' && strokes.length === 1 && aspect >= 0.48 && aspect <= 0.92) cosine += 0.03;
    if (c === '+' && strokes.length === 2 && aspect > 0.65 && aspect < 1.35) cosine += 0.06;
    if (c === '=' && strokes.length === 2 && aspect > 1.1) cosine += 0.08;
    if (c === '1' && aspect > 0.52) cosine -= 0.14;

    const prev = scoreMap.get(c) ?? -Infinity;
    if (cosine > prev) scoreMap.set(c, cosine);
  }

  const ranked = Array.from(scoreMap.entries()).sort((a, b) => b[1] - a[1]);
  if (!ranked.length) return null;
  return { char: ranked[0][0], confidence: Math.max(0, Math.min(1, ranked[0][1])) };
}

/**
 * Counts horizontal & vertical direction reversals in a stroke to spot cursive/multi-letter writing (e.g. Arabic words).
 */
function hasCursiveOrArabicCues(strokes: PendingStroke[]): boolean {
  if (!strokes.length) return false;
  let hasSmallDot = false;
  let hasLongBaseStroke = false;

  for (const st of strokes) {
    const diag = Math.hypot(st.width, st.height);
    if (diag <= 20 && st.width <= 18 && st.height <= 18) {
      hasSmallDot = true;
    } else if (st.width >= 28) {
      hasLongBaseStroke = true;
    }

    // Wide cursive stroke (typical of Arabic connected words like "كوس" or cursive English)
    if (st.width > Math.max(70, st.height * 1.45) && !st.snappedShape) {
      return true;
    }

    // Complex multi-hump curve inside a single stroke
    if (st.points.length >= 14 && !st.snappedShape) {
      let xReversals = 0;
      let prevDx = 0;
      for (let i = 3; i < st.points.length; i += 3) {
        const dx = st.points[i].x - st.points[i - 3].x;
        if (Math.abs(dx) >= 3) {
          if (prevDx !== 0 && Math.sign(dx) !== Math.sign(prevDx)) {
            xReversals++;
          }
          prevDx = dx;
        }
      }
      if (xReversals >= 4) return true;
    }
  }

  // Arabic dots/hamzas sitting with a base word stroke
  if (hasSmallDot && hasLongBaseStroke) return true;
  return false;
}

/**
 * Renders a stroke group tightly onto a clean white PNG (max ~340x180) for Gemini AI handwriting/shape recognition.
 */
function renderStrokesToRecognitionPng(strokes: DrawPoint[][]): {
  dataUrl: string;
  aspectRatio: number;
} | null {
  if (typeof document === 'undefined' || !strokes.length) return null;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const st of strokes) {
    for (const p of st) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
  }
  if (!Number.isFinite(minX)) return null;

  const rawW = Math.max(18, maxX - minX);
  const rawH = Math.max(18, maxY - minY);
  const pad = 22;
  const maxW = 340;
  const maxH = 190;
  const scale = Math.min((maxW - pad * 2) / rawW, (maxH - pad * 2) / rawH, 2.5);
  const cw = Math.max(96, Math.round(rawW * scale + pad * 2));
  const ch = Math.max(72, Math.round(rawH * scale + pad * 2));

  const c = document.createElement('canvas');
  c.width = cw;
  c.height = ch;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, cw, ch);

  ctx.strokeStyle = '#0f172a';
  ctx.fillStyle = '#0f172a';
  ctx.lineWidth = Math.max(3.4, Math.min(5.5, 4.2));
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const st of strokes) {
    if (!st.length) continue;
    if (st.length === 1) {
      ctx.beginPath();
      ctx.arc(pad + (st[0].x - minX) * scale, pad + (st[0].y - minY) * scale, 2.5, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ctx.beginPath();
    ctx.moveTo(pad + (st[0].x - minX) * scale, pad + (st[0].y - minY) * scale);
    for (let i = 1; i < st.length; i++) {
      ctx.lineTo(pad + (st[i].x - minX) * scale, pad + (st[i].y - minY) * scale);
    }
    ctx.stroke();
  }

  return {
    dataUrl: c.toDataURL('image/png'),
    aspectRatio: rawW / rawH
  };
}

function perpDist(pt: DrawPoint, a: DrawPoint, b: DrawPoint): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(pt.x - a.x, pt.y - a.y);
  const t = Math.max(0, Math.min(1, ((pt.x - a.x) * dx + (pt.y - a.y) * dy) / lenSq));
  return Math.hypot(pt.x - (a.x + t * dx), pt.y - (a.y + t * dy));
}

/**
 * Detects a single-stroke arrow drawn as a shaft + barb turn at the tip.
 */
export function detectLaserArrow(points: DrawPoint[]): LaserShape | null {
  if (points.length < 8) return null;
  const start = points[0];
  let tipIdx = 0;
  let maxDist = 0;

  for (let i = 1; i < points.length; i++) {
    const d = Math.hypot(points[i].x - start.x, points[i].y - start.y);
    if (d > maxDist) {
      maxDist = d;
      tipIdx = i;
    }
  }

  if (maxDist < 42 || tipIdx < 3 || tipIdx >= points.length - 2) return null;
  const tip = points[tipIdx];
  const end = points[points.length - 1];
  const barbLen = Math.hypot(end.x - tip.x, end.y - tip.y);

  // Must have a clear arrowhead barb that turns back from the tip
  if (barbLen < 10 || barbLen > maxDist * 0.55) return null;

  // Verify the shaft itself is reasonably straight
  let maxShaftPerp = 0;
  for (let i = 0; i <= tipIdx; i++) {
    const d = perpDist(points[i], start, tip);
    if (d > maxShaftPerp) maxShaftPerp = d;
  }
  if (maxShaftPerp / maxDist > 0.14) return null;

  // Verify angle between backward shaft vector (tip -> start) and barb (tip -> end) is an acute barb (10°..78°)
  const sx = start.x - tip.x;
  const sy = start.y - tip.y;
  const bx = end.x - tip.x;
  const by = end.y - tip.y;
  const cosAngle = (sx * bx + sy * by) / Math.max(1e-4, Math.hypot(sx, sy) * Math.hypot(bx, by));
  if (cosAngle < 0.2 || cosAngle > 0.985) return null;

  return { type: 'arrow', x1: start.x, y1: start.y, x2: tip.x, y2: tip.y };
}

function drawGlowingStrokePath(ctx: CanvasRenderingContext2D, points: DrawPoint[]) {
  if (!points.length) return;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  if (points.length === 1) {
    ctx.lineTo(points[0].x + 0.5, points[0].y + 0.5);
  } else {
    for (let i = 1; i < points.length - 1; i++) {
      const mx = (points[i].x + points[i + 1].x) / 2;
      const my = (points[i].y + points[i + 1].y) / 2;
      ctx.quadraticCurveTo(points[i].x, points[i].y, mx, my);
    }
    const last = points[points.length - 1];
    ctx.lineTo(last.x, last.y);
  }
}

function drawLaserArrowPath(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, headSize: number) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - headSize * Math.cos(angle - Math.PI / 6), y2 - headSize * Math.sin(angle - Math.PI / 6));
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - headSize * Math.cos(angle + Math.PI / 6), y2 - headSize * Math.sin(angle + Math.PI / 6));
}

function drawLaserShape(ctx: CanvasRenderingContext2D, shape: LaserShape, color: string, lineWidth: number, alpha: number) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const trace = () => {
    if (shape.type === 'arrow') {
      drawLaserArrowPath(ctx, shape.x1, shape.y1, shape.x2, shape.y2, Math.max(16, lineWidth * 3.5));
    } else if (shape.type === 'line') {
      ctx.beginPath();
      ctx.moveTo(shape.x1, shape.y1);
      ctx.lineTo(shape.x2, shape.y2);
    } else if (shape.type === 'circle') {
      ctx.beginPath();
      ctx.arc(shape.cx, shape.cy, shape.r, 0, Math.PI * 2);
    } else if (shape.type === 'rect') {
      ctx.beginPath();
      ctx.roundRect(shape.x, shape.y, shape.w, shape.h, 8);
    } else if (shape.type === 'triangle') {
      ctx.beginPath();
      ctx.moveTo(shape.p1.x, shape.p1.y);
      ctx.lineTo(shape.p2.x, shape.p2.y);
      ctx.lineTo(shape.p3.x, shape.p3.y);
      ctx.closePath();
    }
  };

  // Pass 1: Neon outer glow
  ctx.shadowColor = color;
  ctx.shadowBlur = 18;
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth * 1.9;
  trace();
  ctx.stroke();

  // Pass 2: White-hot laser core
  ctx.shadowColor = color;
  ctx.shadowBlur = 6;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(2, lineWidth * 0.55);
  trace();
  ctx.stroke();
  ctx.restore();
}

function drawGlowingFreehand(ctx: CanvasRenderingContext2D, points: DrawPoint[], color: string, lineWidth: number, alpha: number) {
  if (!points.length) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Outer neon aura
  ctx.shadowColor = color;
  ctx.shadowBlur = 16;
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth * 1.85;
  drawGlowingStrokePath(ctx, points);
  ctx.stroke();

  // Crisp inner white-hot filament
  ctx.shadowBlur = 5;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(2, lineWidth * 0.52);
  drawGlowingStrokePath(ctx, points);
  ctx.stroke();
  ctx.restore();
}

function drawGlowingMultiFreehand(ctx: CanvasRenderingContext2D, strokes: DrawPoint[][], color: string, lineWidth: number, alpha: number) {
  for (const pts of strokes) {
    drawGlowingFreehand(ctx, pts, color, lineWidth, alpha);
  }
}

function drawGlowingText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  fontSize: number,
  color: string,
  alpha: number
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `900 ${Math.round(fontSize)}px 'Cairo', 'Plus Jakarta Sans', system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.shadowColor = color;
  ctx.shadowBlur = 20;
  ctx.lineWidth = Math.max(4, fontSize * 0.14);
  ctx.strokeStyle = color;
  ctx.strokeText(text, x, y);

  ctx.shadowBlur = 8;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, x, y);
  ctx.restore();
}

export class SmartLaserController {
  private getCtx: () => CanvasRenderingContext2D | null;
  private maxItems: number;
  private ttlMs: number;
  private fadeMs: number;
  private overflowFadeMs: number;
  private digitPauseMs: number;
  private color: string;
  private lineWidth: number;
  private enableAiRecognition: boolean;
  private onFrameRendered?: () => void;
  private onQueueChanged?: (activeCount: number) => void;

  private items: LaserQueueItem[] = [];
  private pendingStrokes: PendingStroke[] = [];
  private activeStroke: { points: DrawPoint[]; color: string; lineWidth: number } | null = null;
  private digitTimer: ReturnType<typeof setTimeout> | null = null;
  private rafId: number | null = null;
  private nextId = 1;
  private destroyed = false;

  constructor(getCtx: () => CanvasRenderingContext2D | null, opts: SmartLaserOptions = {}) {
    this.getCtx = getCtx;
    this.maxItems = Math.max(1, opts.maxItems ?? 4);
    this.ttlMs = opts.ttlMs ?? 5000;
    this.fadeMs = opts.fadeMs ?? 850;
    this.overflowFadeMs = opts.overflowFadeMs ?? 450;
    this.digitPauseMs = opts.digitPauseMs ?? 880;
    this.color = opts.defaultColor ?? '#ef4444';
    this.lineWidth = opts.lineWidth ?? 5;
    this.enableAiRecognition = opts.enableAiRecognition ?? true;
    this.onFrameRendered = opts.onFrameRendered;
    this.onQueueChanged = opts.onQueueChanged;
  }

  public setColor(hex: string) {
    this.color = hex || '#ef4444';
  }

  public setLineWidth(w: number) {
    if (Number.isFinite(w) && w > 1) this.lineWidth = w;
  }

  public hasVisibleContent(): boolean {
    return Boolean(this.activeStroke || this.pendingStrokes.length > 0 || this.items.length > 0);
  }

  public startStroke(pt: DrawPoint, colorOverride?: string) {
    if (this.digitTimer) {
      clearTimeout(this.digitTimer);
      this.digitTimer = null;
    }
    this.activeStroke = {
      points: [pt],
      color: colorOverride || this.color,
      lineWidth: this.lineWidth
    };
    this.ensureLoop();
  }

  public moveStroke(pt: DrawPoint) {
    if (!this.activeStroke) return;
    const pts = this.activeStroke.points;
    const last = pts[pts.length - 1];
    if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) >= 2.0) {
      pts.push(pt);
    }
  }

  public endStroke() {
    if (!this.activeStroke) return;
    const finished = this.activeStroke;
    this.activeStroke = null;

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const p of finished.points) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    const width = maxX - minX;
    const height = maxY - minY;
    const diag = Math.hypot(width, height);

    // Tiny tap/dot (e.g., Arabic diacritic dots on ت، ن، ي، ج، ش، ق): buffer with handwriting!
    if (finished.points.length < 2 || diag < 10) {
      this.pendingStrokes.push({
        id: this.nextId++,
        points: finished.points,
        color: finished.color,
        lineWidth: finished.lineWidth,
        minX,
        maxX,
        minY,
        maxY,
        width: Math.max(6, width),
        height: Math.max(6, height),
        snappedShape: null
      });
      this.scheduleFlushIfNeeded();
      this.ensureLoop();
      return;
    }

    const arrow = detectLaserArrow(finished.points);
    if (arrow) {
      this.flushPendingStrokes(true);
      this.pushItem({
        kind: 'shape',
        shape: arrow,
        color: finished.color,
        lineWidth: finished.lineWidth
      });
      return;
    }

    const snapped = detectAndSnapShape(finished.points);
    const isUnmistakableShape =
      Boolean(snapped) &&
      (snapped!.type === 'rect' ||
        snapped!.type === 'triangle' ||
        (snapped!.type === 'circle' && diag >= 72) ||
        (snapped!.type === 'line' && (width >= height * 1.25 || diag >= 72)));

    if (isUnmistakableShape && snapped) {
      this.flushPendingStrokes(true);
      this.pushItem({
        kind: 'shape',
        shape: snapped,
        color: finished.color,
        lineWidth: finished.lineWidth
      });
      return;
    }

    // Buffer handwriting strokes (Arabic words/letters, English words/letters, digits, or small circles)
    const isHandwritingCandidate = width < 560 && height < 260 && diag >= 10;
    if (isHandwritingCandidate) {
      this.pendingStrokes.push({
        id: this.nextId++,
        points: finished.points,
        color: finished.color,
        lineWidth: finished.lineWidth,
        minX,
        maxX,
        minY,
        maxY,
        width: Math.max(8, width),
        height: Math.max(8, height),
        snappedShape: snapped
      });
      this.scheduleFlushIfNeeded();
      this.ensureLoop();
      return;
    }

    // Very large freehand / shape fallback
    this.flushPendingStrokes(true);
    if (snapped) {
      this.pushItem({
        kind: 'shape',
        shape: snapped,
        color: finished.color,
        lineWidth: finished.lineWidth
      });
    } else {
      this.pushItem({
        kind: 'stroke',
        points: finished.points,
        color: finished.color,
        lineWidth: finished.lineWidth
      });
    }
  }

  public clearAll() {
    if (this.digitTimer) {
      clearTimeout(this.digitTimer);
      this.digitTimer = null;
    }
    this.activeStroke = null;
    this.pendingStrokes = [];
    this.items = [];
    const ctx = this.getCtx();
    if (ctx) {
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    }
    this.onQueueChanged?.(0);
    this.onFrameRendered?.();
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public destroy() {
    this.destroyed = true;
    this.clearAll();
  }

  private scheduleFlushIfNeeded() {
    if (this.digitTimer) {
      clearTimeout(this.digitTimer);
      this.digitTimer = null;
    }
    if (!this.pendingStrokes.length) return;
    this.digitTimer = setTimeout(() => {
      this.digitTimer = null;
      this.flushPendingStrokes(false);
    }, this.digitPauseMs);
  }

  private groupStrokesSpatially(strokes: PendingStroke[]): PendingStroke[][] {
    if (!strokes.length) return [];
    const remaining = [...strokes];
    const groups: PendingStroke[][] = [];

    while (remaining.length > 0) {
      const seed = remaining.shift()!;
      const group: PendingStroke[] = [seed];
      let changed = true;

      while (changed) {
        changed = false;
        const gMinX = Math.min(...group.map((s) => s.minX));
        const gMaxX = Math.max(...group.map((s) => s.maxX));
        const gMinY = Math.min(...group.map((s) => s.minY));
        const gMaxY = Math.max(...group.map((s) => s.maxY));
        const gHeight = Math.max(24, gMaxY - gMinY);

        for (let i = remaining.length - 1; i >= 0; i--) {
          const st = remaining[i];
          const horizGap =
            st.maxX < gMinX
              ? gMinX - st.maxX
              : st.minX > gMaxX
              ? st.minX - gMaxX
              : 0;
          const vertGap =
            st.maxY < gMinY
              ? gMinY - st.maxY
              : st.minY > gMaxY
              ? st.minY - gMaxY
              : 0;
          const avgH = Math.max(gHeight, st.height);
          const isSmallDot = st.width <= 20 && st.height <= 20;
          const maxHorizGap = isSmallDot ? Math.max(45, avgH * 0.9) : Math.max(58, avgH * 1.15);
          const maxVertGap = isSmallDot ? Math.max(48, avgH * 0.85) : Math.max(32, avgH * 0.55);

          if (horizGap <= maxHorizGap && vertGap <= maxVertGap) {
            group.push(st);
            remaining.splice(i, 1);
            changed = true;
          }
        }
      }

      groups.push(group);
    }

    return groups;
  }

  private flushPendingStrokes(immediate: boolean) {
    if (!this.pendingStrokes.length) return;
    const pending = [...this.pendingStrokes];
    this.pendingStrokes = [];

    const wordGroups = this.groupStrokesSpatially(pending);

    for (const group of wordGroups) {
      let gMinX = Infinity, gMaxX = -Infinity, gMinY = Infinity, gMaxY = -Infinity;
      for (const s of group) {
        if (s.minX < gMinX) gMinX = s.minX;
        if (s.maxX > gMaxX) gMaxX = s.maxX;
        if (s.minY < gMinY) gMinY = s.minY;
        if (s.maxY > gMaxY) gMaxY = s.maxY;
      }
      const gW = Math.max(12, gMaxX - gMinX);
      const gH = Math.max(12, gMaxY - gMinY);
      const baseColor = group[0].color;
      const baseLw = group[0].lineWidth;

      // 1. Standalone geometric shape snap (e.g. small circular ring, small rect, triangle, line)
      if (group.length === 1 && group[0].snappedShape) {
        const s = group[0].snappedShape;
        const aspect = Math.min(gW, gH) / Math.max(gW, gH);
        if (s.type !== 'circle' || aspect >= 0.72 || immediate) {
          this.pushItem({
            kind: 'shape',
            shape: s,
            color: baseColor,
            lineWidth: baseLw
          });
          continue;
        }
      }

      // 2. Check if this looks like Arabic/cursive word or letters (never force to digits!)
      const cursiveOrArabic = hasCursiveOrArabicCues(group);

      // 3. Offline fast check: ONLY convert offline when clean & unambiguous digits or isolated clear English letters
      if (!cursiveOrArabic && !immediate) {
        const offlineConverted = this.tryOfflineNonArabicRecognition(group);
        if (offlineConverted) {
          this.pushItem({
            kind: 'text',
            text: offlineConverted,
            x: (gMinX + gMaxX) / 2,
            y: (gMinY + gMaxY) / 2,
            fontSize: Math.min(84, Math.max(30, gH * 0.85)),
            color: baseColor,
            lineWidth: baseLw
          });
          continue;
        }
      }

      // 4. Emit cleanly as glowing freehand multi-stroke item first so teacher ink is immediately steady
      const itemId = this.pushItem({
        kind: group.length === 1 ? 'stroke' : 'multi_stroke',
        points: group.length === 1 ? group[0].points : undefined,
        strokes: group.length > 1 ? group.map((s) => s.points) : undefined,
        color: baseColor,
        lineWidth: baseLw
      });

      // 5. Async AI Vision Handwriting & Shape Recognizer (handles Arabic words like "كوس", English words like "cos", numbers, and shapes)
      if (this.enableAiRecognition && !immediate) {
        const allRawStrokes = group.map((s) => s.points);
        const meaningfulPointCount = allRawStrokes.reduce((sum, s) => sum + s.length, 0);
        if (meaningfulPointCount >= 4) {
          void this.recognizeViaServerAndUpgradeItem(itemId, allRawStrokes, {
            minX: gMinX,
            maxX: gMaxX,
            minY: gMinY,
            maxY: gMaxY,
            width: gW,
            height: gH
          });
        }
      }
    }
  }

  private tryOfflineNonArabicRecognition(group: PendingStroke[]): string | null {
    // Cluster horizontally overlapping strokes into glyphs (left to right)
    const sorted = [...group].sort((a, b) => a.minX - b.minX);
    const charClusters: PendingStroke[][] = [];

    for (const st of sorted) {
      const lastCluster = charClusters[charClusters.length - 1];
      if (!lastCluster) {
        charClusters.push([st]);
        continue;
      }
      const cMinX = Math.min(...lastCluster.map((s) => s.minX));
      const cMaxX = Math.max(...lastCluster.map((s) => s.maxX));
      const cMinY = Math.min(...lastCluster.map((s) => s.minY));
      const cMaxY = Math.max(...lastCluster.map((s) => s.maxY));
      const horizOverlap = Math.min(cMaxX, st.maxX) - Math.max(cMinX, st.minX);
      const minW = Math.min(cMaxX - cMinX, st.width);
      const vertGap = Math.max(0, Math.max(st.minY - cMaxY, cMinY - st.maxY));
      const avgH = ((cMaxY - cMinY) + st.height) / 2;

      if (horizOverlap > Math.max(4, minW * 0.28) && vertGap < avgH * 0.45) {
        lastCluster.push(st);
      } else {
        charClusters.push([st]);
      }
    }

    if (charClusters.length === 0 || charClusters.length > 8) return null;

    // Require VERY high confidence (>= 0.78) offline so ambiguous/Arabic shapes go to AI or stay ink
    const digitsOnly: string[] = [];
    const mixedGlyphs: string[] = [];
    let digitConfSum = 0;
    let letterConfSum = 0;
    let allDigitsStrong = true;
    let allGlyphsStrong = true;

    for (const cluster of charClusters) {
      const rawPts = cluster.map((s) => s.points);
      const dRes = recognizeDigitCluster(rawPts);
      const gRes = recognizeHandwrittenGlyph(rawPts);

      if (!dRes || dRes.confidence < 0.78) {
        allDigitsStrong = false;
      } else {
        digitsOnly.push(dRes.char);
        digitConfSum += dRes.confidence;
      }

      if (!gRes || gRes.confidence < 0.78) {
        allGlyphsStrong = false;
      } else {
        mixedGlyphs.push(gRes.char);
        letterConfSum += gRes.confidence;
      }
    }

    if (allDigitsStrong && digitsOnly.length > 0) {
      const avgD = digitConfSum / digitsOnly.length;
      const avgG = allGlyphsStrong && mixedGlyphs.length > 0 ? letterConfSum / mixedGlyphs.length : 0;
      const hasLetters = mixedGlyphs.some((c) => /[A-Za-z]/.test(c));
      // If a Latin letter strongly won over digits, prefer letters
      if (hasLetters && avgG > avgD + 0.03) {
        return mixedGlyphs.join('');
      }
      return digitsOnly.join('');
    }

    if (allGlyphsStrong && mixedGlyphs.length > 0 && letterConfSum / mixedGlyphs.length >= 0.8) {
      return mixedGlyphs.join('');
    }

    return null;
  }

  private async recognizeViaServerAndUpgradeItem(
    itemId: number,
    strokes: DrawPoint[][],
    box: { minX: number; maxX: number; minY: number; maxY: number; width: number; height: number }
  ) {
    try {
      const rendered = renderStrokesToRecognitionPng(strokes);
      if (!rendered) return;

      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), 2600) : null;

      const res = await fetch('/api/smartlaser/recognize', {
        method: 'POST',
        headers: getStaffAuthHeaders(true),
        body: JSON.stringify({
          imageBase64: rendered.dataUrl,
          strokeCount: strokes.length,
          aspectRatio: rendered.aspectRatio
        }),
        signal: controller?.signal
      });
      if (timer) clearTimeout(timer);
      if (!res.ok) return;

      const data = await res.json().catch(() => null);
      if (!data || this.destroyed) return;

      const item = this.items.find((it) => it.id === itemId);
      if (!item) return;

      const cat = String(data.category || 'freehand');
      const conf = Number(data.confidence) || 0;
      const recognizedText = typeof data.text === 'string' ? data.text.trim() : '';
      const shapeType = String(data.shapeType || 'none');

      if ((cat === 'word' || cat === 'letters' || cat === 'number') && recognizedText && conf >= 0.62) {
        const now = Date.now();
        item.kind = 'text';
        item.text = recognizedText;
        item.x = (box.minX + box.maxX) / 2;
        item.y = (box.minY + box.maxY) / 2;
        item.fontSize = Math.min(82, Math.max(30, box.height * 0.78));
        item.points = undefined;
        item.strokes = undefined;
        item.expireAt = Math.max(item.expireAt, now + Math.min(this.ttlMs, 4600));
        this.ensureLoop();
        this.onFrameRendered?.();
        return;
      }

      if (cat === 'shape' && conf >= 0.72) {
        const cx = (box.minX + box.maxX) / 2;
        const cy = (box.minY + box.maxY) / 2;
        let nextShape: LaserShape | null = null;
        if (shapeType === 'circle') {
          nextShape = { type: 'circle', cx, cy, r: Math.max(16, (box.width + box.height) / 4) };
        } else if (shapeType === 'rect') {
          nextShape = { type: 'rect', x: box.minX, y: box.minY, w: box.width, h: box.height };
        } else if (shapeType === 'triangle') {
          nextShape = {
            type: 'triangle',
            p1: { x: cx, y: box.minY },
            p2: { x: box.minX, y: box.maxY },
            p3: { x: box.maxX, y: box.maxY }
          };
        } else if (shapeType === 'line') {
          nextShape = { type: 'line', x1: box.minX, y1: cy, x2: box.maxX, y2: cy };
        } else if (shapeType === 'arrow') {
          nextShape = { type: 'arrow', x1: box.minX, y1: cy, x2: box.maxX, y2: cy };
        }
        if (nextShape) {
          const now = Date.now();
          item.kind = 'shape';
          item.shape = nextShape;
          item.points = undefined;
          item.strokes = undefined;
          item.expireAt = Math.max(item.expireAt, now + Math.min(this.ttlMs, 4600));
          this.ensureLoop();
          this.onFrameRendered?.();
        }
      }
    } catch {
      // Keep crisp glowing freehand stroke silently if offline/timeout
    }
  }

  private pushItem(
    partial: Omit<LaserQueueItem, 'id' | 'createdAt' | 'expireAt' | 'fadeMs'>
  ): number {
    const now = Date.now();
    const id = this.nextId++;
    const item: LaserQueueItem = {
      id,
      createdAt: now,
      expireAt: now + this.ttlMs,
      fadeMs: this.fadeMs,
      ...partial
    };
    this.items.push(item);

    // FIFO cap: keep at most maxItems steady; smoothly accelerate fade-out of oldest excess items (~450ms)
    const activeNonAccelerating = this.items.filter((x) => x.expireAt > now + this.overflowFadeMs);
    if (activeNonAccelerating.length > this.maxItems) {
      const excessCount = activeNonAccelerating.length - this.maxItems;
      for (let i = 0; i < excessCount; i++) {
        const victim = activeNonAccelerating[i];
        victim.fadeMs = Math.min(victim.fadeMs, this.overflowFadeMs);
        victim.expireAt = Math.min(victim.expireAt, now + this.overflowFadeMs);
      }
    }

    this.onQueueChanged?.(this.items.length);
    this.ensureLoop();
    return id;
  }

  private ensureLoop() {
    if (this.rafId !== null || typeof requestAnimationFrame === 'undefined') return;
    const step = () => {
      this.rafId = null;
      this.renderFrame();
      if (this.hasVisibleContent()) {
        this.rafId = requestAnimationFrame(step);
      }
    };
    this.rafId = requestAnimationFrame(step);
  }

  private renderFrame() {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = Date.now();
    const prevCount = this.items.length;

    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);

    // Prune expired items
    this.items = this.items.filter((it) => now < it.expireAt);
    if (this.items.length !== prevCount) {
      this.onQueueChanged?.(this.items.length);
    }

    // Draw FIFO queue items with smooth fade envelope
    for (const it of this.items) {
      const remaining = it.expireAt - now;
      const alpha = remaining >= it.fadeMs ? 1 : Math.max(0, remaining / Math.max(1, it.fadeMs));
      if (alpha <= 0.01) continue;

      if (it.kind === 'shape' && it.shape) {
        drawLaserShape(ctx, it.shape, it.color, it.lineWidth, alpha);
      } else if (it.kind === 'stroke' && it.points) {
        drawGlowingFreehand(ctx, it.points, it.color, it.lineWidth, alpha);
      } else if (it.kind === 'multi_stroke' && it.strokes) {
        drawGlowingMultiFreehand(ctx, it.strokes, it.color, it.lineWidth, alpha);
      } else if (it.kind === 'text' && it.text && typeof it.x === 'number' && typeof it.y === 'number') {
        drawGlowingText(ctx, it.text, it.x, it.y, it.fontSize || 40, it.color, alpha);
      }
    }

    // Draw pending handwriting strokes softly glowing while awaiting brief pause
    for (const pd of this.pendingStrokes) {
      drawGlowingFreehand(ctx, pd.points, pd.color, pd.lineWidth, 0.92);
    }

    // Draw live stroke under the pointer right now
    if (this.activeStroke && this.activeStroke.points.length > 0) {
      drawGlowingFreehand(ctx, this.activeStroke.points, this.activeStroke.color, this.activeStroke.lineWidth, 1);
    }

    this.onFrameRendered?.();
  }
}
