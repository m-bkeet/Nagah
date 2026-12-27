export interface DrawPoint {
  x: number;
  y: number;
}

export type RecognizedShape =
  | { type: 'line'; x1: number; y1: number; x2: number; y2: number }
  | { type: 'circle'; cx: number; cy: number; r: number }
  | { type: 'rect'; x: number; y: number; w: number; h: number }
  | { type: 'triangle'; p1: DrawPoint; p2: DrawPoint; p3: DrawPoint };

export interface HighlighterColor {
  id: string;
  label: string;
  hex: string;
  rgba: string;
}

export const HIGHLIGHTER_OPACITY_PRESETS: Array<{ value: number; label: string }> = [
  { value: 0.15, label: '15%' },
  { value: 0.25, label: '25%' },
  { value: 0.35, label: '35%' },
  { value: 0.5, label: '50%' }
];

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean.slice(0, 6);
  const num = Number.parseInt(full, 16);
  if (!Number.isFinite(num)) return `rgba(253, 224, 71, ${Math.max(0.05, Math.min(1, alpha))})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  const a = Math.max(0.05, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

export const HIGHLIGHTER_COLORS: HighlighterColor[] = [
  { id: 'yellow', label: 'أصفر', hex: '#fde047', rgba: 'rgba(253, 224, 71, 0.25)' },
  { id: 'turquoise', label: 'تركواز', hex: '#67e8f9', rgba: 'rgba(103, 232, 249, 0.24)' },
  { id: 'rose', label: 'روز', hex: '#fda4af', rgba: 'rgba(253, 164, 175, 0.24)' },
  { id: 'green', label: 'أخضر', hex: '#86efac', rgba: 'rgba(134, 239, 172, 0.24)' }
];

function dist(a: DrawPoint, b: DrawPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function perpendicularDistance(pt: DrawPoint, a: DrawPoint, b: DrawPoint): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return dist(pt, a);
  const t = Math.max(0, Math.min(1, ((pt.x - a.x) * dx + (pt.y - a.y) * dy) / lenSq));
  return Math.hypot(pt.x - (a.x + t * dx), pt.y - (a.y + t * dy));
}

function rdpSimplify(points: DrawPoint[], epsilon: number): DrawPoint[] {
  if (points.length <= 2) return points;
  let maxDist = 0;
  let index = 0;
  const first = points[0];
  const last = points[points.length - 1];
  for (let i = 1; i < points.length - 1; i++) {
    const d = perpendicularDistance(points[i], first, last);
    if (d > maxDist) {
      maxDist = d;
      index = i;
    }
  }
  if (maxDist > epsilon) {
    const left = rdpSimplify(points.slice(0, index + 1), epsilon);
    const right = rdpSimplify(points.slice(index), epsilon);
    return [...left.slice(0, -1), ...right];
  }
  return [first, last];
}

/**
 * Snaps a stroke directly into a crisp ruler-straight line.
 * Auto-levels near-horizontal or near-vertical strokes for clean textbook highlighting.
 */
export function snapToStraightLine(
  points: DrawPoint[],
  levelRatio = 0.2
): { type: 'line'; x1: number; y1: number; x2: number; y2: number } | null {
  if (points.length < 2) return null;
  const first = points[0];
  const last = points[points.length - 1];
  const startEndDist = dist(first, last);
  if (startEndDist < 14) return null;

  let x1 = first.x;
  let y1 = first.y;
  let x2 = last.x;
  let y2 = last.y;
  const dx = Math.abs(x2 - x1);
  const dy = Math.abs(y2 - y1);

  if (dy < dx * levelRatio) {
    const avgY = (y1 + y2) / 2;
    y1 = avgY;
    y2 = avgY;
  } else if (dx < dy * levelRatio) {
    const avgX = (x1 + x2) / 2;
    x1 = avgX;
    x2 = avgX;
  }
  return { type: 'line', x1, y1, x2, y2 };
}

/**
 * Lightweight geometric recognizer: converts freehand stroke into crisp
 * straight line, circle, triangle, or rectangle when confidence is high.
 */
export function detectAndSnapShape(points: DrawPoint[]): RecognizedShape | null {
  if (points.length < 5) return null;

  const first = points[0];
  const last = points[points.length - 1];

  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }

  const width = maxX - minX;
  const height = maxY - minY;
  const diag = Math.hypot(width, height);
  if (diag < 32) return null;

  const startEndDist = dist(first, last);

  // 1. STRAIGHT LINE (also auto-levels nearly horizontal/vertical underlines!)
  if (startEndDist > 30) {
    let maxPerp = 0;
    for (const p of points) {
      const d = perpendicularDistance(p, first, last);
      if (d > maxPerp) maxPerp = d;
    }
    if (maxPerp / startEndDist < 0.11) {
      let x1 = first.x, y1 = first.y, x2 = last.x, y2 = last.y;
      const dx = Math.abs(x2 - x1);
      const dy = Math.abs(y2 - y1);
      if (dy < dx * 0.14) {
        const avgY = (y1 + y2) / 2;
        y1 = avgY;
        y2 = avgY;
      } else if (dx < dy * 0.14) {
        const avgX = (x1 + x2) / 2;
        x1 = avgX;
        x2 = avgX;
      }
      return { type: 'line', x1, y1, x2, y2 };
    }
  }

  // Closed shapes require start and end reasonably close
  const isClosed = startEndDist < diag * 0.42;
  if (!isClosed || width < 22 || height < 22) return null;

  // 2. CIRCLE / OVAL
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const avgR = (width + height) / 4;
  let sqDiffSum = 0;
  let rSum = 0;
  const radii: number[] = [];
  for (const p of points) {
    const r = Math.hypot(p.x - cx, p.y - cy);
    radii.push(r);
    rSum += r;
  }
  const meanR = rSum / radii.length;
  for (const r of radii) {
    sqDiffSum += (r - meanR) * (r - meanR);
  }
  const stdR = Math.sqrt(sqDiffSum / radii.length);
  const aspect = Math.min(width, height) / Math.max(width, height);
  if (aspect > 0.6 && stdR / Math.max(1, meanR) < 0.21) {
    return { type: 'circle', cx, cy, r: Math.max(14, (meanR + avgR) / 2) };
  }

  // 3. POLYGON SIMPLIFICATION (Triangle vs Rectangle)
  const simplified = rdpSimplify(points, Math.max(12, diag * 0.085));
  const verts = simplified.length > 2 && dist(simplified[0], simplified[simplified.length - 1]) < diag * 0.25
    ? simplified.slice(0, -1)
    : simplified;

  if (verts.length === 3) {
    return { type: 'triangle', p1: verts[0], p2: verts[1], p3: verts[2] };
  }

  if (verts.length === 4 || verts.length === 5) {
    let edgeDistSum = 0;
    for (const p of points) {
      const dEdge = Math.min(
        Math.abs(p.x - minX),
        Math.abs(p.x - maxX),
        Math.abs(p.y - minY),
        Math.abs(p.y - maxY)
      );
      edgeDistSum += dEdge;
    }
    const avgEdgeDist = edgeDistSum / points.length;
    if (avgEdgeDist < Math.min(width, height) * 0.16) {
      return { type: 'rect', x: minX, y: minY, w: width, h: height };
    }
  }

  return null;
}

export function drawRecognizedShape(
  ctx: CanvasRenderingContext2D,
  shape: RecognizedShape,
  color: string,
  lineWidth: number,
  options?: { isHighlighter?: boolean; compositeOverride?: GlobalCompositeOperation }
) {
  const isHL = Boolean(options?.isHighlighter);
  ctx.save();
  ctx.globalCompositeOperation = options?.compositeOverride ?? (isHL ? 'multiply' : 'source-over');
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = isHL ? 'butt' : 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (shape.type === 'line') {
    ctx.moveTo(shape.x1, shape.y1);
    ctx.lineTo(shape.x2, shape.y2);
  } else if (shape.type === 'circle') {
    ctx.arc(shape.cx, shape.cy, shape.r, 0, Math.PI * 2);
  } else if (shape.type === 'rect') {
    ctx.strokeRect(shape.x, shape.y, shape.w, shape.h);
    ctx.restore();
    return;
  } else if (shape.type === 'triangle') {
    ctx.moveTo(shape.p1.x, shape.p1.y);
    ctx.lineTo(shape.p2.x, shape.p2.y);
    ctx.lineTo(shape.p3.x, shape.p3.y);
    ctx.closePath();
  }
  ctx.stroke();
  ctx.restore();
}

// Smooth quadratic curve stroke rendering in a SINGLE pass (critical for true translucent highlighter!)
export function renderSmoothStroke(
  ctx: CanvasRenderingContext2D,
  points: DrawPoint[],
  color: string,
  lineWidth: number,
  isHighlighter: boolean,
  compositeOverride?: GlobalCompositeOperation
) {
  if (points.length === 0) return;
  ctx.save();
  ctx.lineCap = isHighlighter ? 'butt' : 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  if (compositeOverride) {
    ctx.globalCompositeOperation = compositeOverride;
  } else if (isHighlighter) {
    ctx.globalCompositeOperation = 'multiply';
  }
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  if (points.length === 1) {
    ctx.lineTo(points[0].x + 0.1, points[0].y + 0.1);
  } else {
    for (let i = 1; i < points.length - 1; i++) {
      const midX = (points[i].x + points[i + 1].x) / 2;
      const midY = (points[i].y + points[i + 1].y) / 2;
      ctx.quadraticCurveTo(points[i].x, points[i].y, midX, midY);
    }
    const last = points[points.length - 1];
    ctx.lineTo(last.x, last.y);
  }
  ctx.stroke();
  ctx.restore();
}

// =========================================================================
// OFFLINE 0ms / ZERO-QUOTA HANDWRITTEN CHARACTER RECOGNIZER
// Matches drawn strokes proportionally inside their exact bounding box
// against normalized 28x28 font templates + geometric heuristics.
// =========================================================================

export interface RecognizedGlyphResult {
  char: string;
  alternatives: string[];
  confidence: number;
  box: {
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
    width: number;
    height: number;
  };
}

const TEMPLATE_SIZE = 28;
const GLYPH_CHARSET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789abcdefghijklmnopqrstuvwxyz+-=?';
let cachedTemplates: Array<{ char: string; vec: Float32Array; norm: number; fillRatio: number }> | null = null;

function buildBitmapVector(canvas: HTMLCanvasElement): { vec: Float32Array; norm: number; fillRatio: number } {
  const ctx = canvas.getContext('2d');
  const vec = new Float32Array(TEMPLATE_SIZE * TEMPLATE_SIZE);
  if (!ctx) return { vec, norm: 1, fillRatio: 0 };
  const img = ctx.getImageData(0, 0, TEMPLATE_SIZE, TEMPLATE_SIZE).data;

  // Compute tight non-empty bounding box inside canvas and re-center/scale uniformly to fill 22x22
  let minX = TEMPLATE_SIZE, minY = TEMPLATE_SIZE, maxX = -1, maxY = -1;
  for (let y = 0; y < TEMPLATE_SIZE; y++) {
    for (let x = 0; x < TEMPLATE_SIZE; x++) {
      const alpha = img[(y * TEMPLATE_SIZE + x) * 4 + 3];
      if (alpha > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  let sumSq = 0;
  let fillCount = 0;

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
      const dx = (TEMPLATE_SIZE - dw) / 2;
      const dy = (TEMPLATE_SIZE - dh) / 2;
      nCtx.drawImage(canvas, minX, minY, sw, sh, dx, dy, dw, dh);
      const nImg = nCtx.getImageData(0, 0, TEMPLATE_SIZE, TEMPLATE_SIZE).data;
      for (let i = 0; i < TEMPLATE_SIZE * TEMPLATE_SIZE; i++) {
        const val = nImg[i * 4 + 3] / 255;
        vec[i] = val;
        sumSq += val * val;
        if (val > 0.15) fillCount++;
      }
    }
  }

  return {
    vec,
    norm: Math.sqrt(sumSq) || 1,
    fillRatio: fillCount / (TEMPLATE_SIZE * TEMPLATE_SIZE)
  };
}

function getGlyphTemplates() {
  if (cachedTemplates) return cachedTemplates;
  if (typeof document === 'undefined') return [];

  const list: Array<{ char: string; vec: Float32Array; norm: number; fillRatio: number }> = [];
  const canvas = document.createElement('canvas');
  canvas.width = TEMPLATE_SIZE;
  canvas.height = TEMPLATE_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return [];

  const fontVariants = [
    `bold 22px 'Cairo', 'Segoe UI', Arial, sans-serif`,
    `600 22px Georgia, serif`
  ];

  for (const ch of GLYPH_CHARSET) {
    for (const font of fontVariants) {
      ctx.clearRect(0, 0, TEMPLATE_SIZE, TEMPLATE_SIZE);
      ctx.fillStyle = '#000000';
      ctx.font = font;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ch, TEMPLATE_SIZE / 2, TEMPLATE_SIZE / 2 + 1);
      const { vec, norm, fillRatio } = buildBitmapVector(canvas);
      if (norm > 0.1) {
        list.push({ char: ch, vec, norm, fillRatio });
      }
    }
  }

  cachedTemplates = list;
  return list;
}

export function recognizeHandwrittenGlyph(strokes: DrawPoint[][]): RecognizedGlyphResult | null {
  if (!strokes || strokes.length === 0 || typeof document === 'undefined') return null;

  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  let totalPoints = 0;
  for (const stroke of strokes) {
    for (const p of stroke) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
      totalPoints++;
    }
  }

  if (totalPoints < 2) return null;
  const width = Math.max(8, maxX - minX);
  const height = Math.max(8, maxY - minY);
  const aspect = width / height;

  // Check if single horizontal short dash '-' or '+'
  if (strokes.length === 1 && width > 14 && height < width * 0.25) {
    return {
      char: '-',
      alternatives: ['=', 'I'],
      confidence: 0.9,
      box: { minX, minY, maxX, maxY, width, height }
    };
  }

  // Render normalized drawn strokes into 28x28 canvas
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
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const stroke of strokes) {
    if (stroke.length === 0) continue;
    ctx.beginPath();
    const p0x = ox + (stroke[0].x - minX) * scale;
    const p0y = oy + (stroke[0].y - minY) * scale;
    ctx.moveTo(p0x, p0y);
    if (stroke.length === 1) {
      ctx.lineTo(p0x + 0.5, p0y + 0.5);
    } else {
      for (let i = 1; i < stroke.length; i++) {
        ctx.lineTo(ox + (stroke[i].x - minX) * scale, oy + (stroke[i].y - minY) * scale);
      }
    }
    ctx.stroke();
  }

  const input = buildBitmapVector(drawCanvas);
  const templates = getGlyphTemplates();

  // Aggregate best score per unique character
  const scoreMap = new Map<string, number>();

  for (const tpl of templates) {
    let dot = 0;
    for (let i = 0; i < input.vec.length; i++) {
      dot += input.vec[i] * tpl.vec[i];
    }
    let cosine = dot / (input.norm * tpl.norm);

    // Light stroke-count & aspect priors for ultra-clean disambiguation
    const c = tpl.char;
    if (strokes.length === 1 && aspect > 0.75 && aspect < 1.35 && (c === 'O' || c === 'o' || c === '0')) {
      cosine += 0.04;
    }
    if (c === 'M' || c === 'W') {
      // M/W tend to be slightly wider than narrow I/1
      if (aspect > 0.75) cosine += 0.045;
    }
    if ((c === 'I' || c === '1' || c === 'l') && aspect > 0.48) {
      cosine -= 0.08;
    }
    if (c >= 'A' && c <= 'Z') {
      // Slightly prefer clear uppercase Latin letters when drawing board labels
      cosine += 0.025;
    }

    const prevBest = scoreMap.get(c) ?? -Infinity;
    if (cosine > prevBest) {
      scoreMap.set(c, cosine);
    }
  }

  const ranked = Array.from(scoreMap.entries()).sort((a, b) => b[1] - a[1]);
  if (ranked.length === 0) return null;

  const bestChar = ranked[0][0];
  const confidence = Math.max(0, Math.min(1, ranked[0][1]));
  const alternatives = ranked
    .slice(1, 5)
    .map(([ch]) => ch)
    .filter((ch) => ch !== bestChar);

  return {
    char: bestChar,
    alternatives,
    confidence,
    box: { minX, minY, maxX, maxY, width, height }
  };
}

// Smart Bilingual Autocomplete Dictionary for Teachers, English & ICT Curriculum
const SMART_DICTIONARY: string[] = [
  // English ICT, Programming & Computing Terms
  'Algorithm', 'Antivirus', 'Application', 'Architecture', 'Array', 'Artificial Intelligence', 'Assignment', 'Authentication',
  'Backup', 'Bandwidth', 'Binary', 'Bit', 'Bluetooth', 'Boolean', 'Branch', 'Browser', 'Bug', 'Button', 'Byte',
  'Cable', 'Cache', 'Calculate', 'Camera', 'Canvas', 'Central Processing Unit', 'Character', 'Chart', 'Class', 'Click',
  'Client', 'Cloud computing', 'Code', 'Command', 'Compiler', 'Component', 'Computer', 'Condition', 'Connect', 'Console',
  'Constant', 'Control', 'Copy', 'Copyright', 'CPU', 'Cyberbullying', 'Cybersecurity',
  'Data', 'Database', 'Debug', 'Decimal', 'Decode', 'Default', 'Delete', 'Design', 'Desktop', 'Detect', 'Developer',
  'Device', 'Diagram', 'Digital', 'Directory', 'Display', 'Document', 'Domain', 'Download', 'Driver',
  'Edit', 'Email', 'Encode', 'Encryption', 'Engine', 'Enter', 'Environment', 'Error', 'Ethernet', 'Evaluate', 'Event',
  'Example', 'Excel', 'Execute', 'Exercise', 'Export', 'Expression', 'Extension', 'External',
  'Feedback', 'File', 'Filter', 'Firewall', 'Firmware', 'Flash memory', 'Flowchart', 'Folder', 'Font', 'Format', 'Formula',
  'Framework', 'Function',
  'Gateway', 'Global Positioning System', 'Graphics', 'Grid', 'Ground Penetrating Radar',
  'Hacker', 'Hard disk', 'Hardware', 'HDMI', 'Header', 'History', 'Home', 'Host', 'HTML', 'HTTP', 'Hyperlink',
  'Icon', 'ICT', 'Identity', 'Image', 'Import', 'Index', 'Information', 'Input', 'Install', 'Integer', 'Interface',
  'Internet', 'Intranet', 'IP Address',
  'JavaScript', 'Join',
  'Keyboard', 'Keyword', 'Kilobyte',
  'LAN', 'Laptop', 'Laser', 'Layer', 'Layout', 'Lesson', 'Library', 'Line', 'Link', 'Linux', 'List', 'Local', 'Logic', 'Loop',
  'Machine', 'Magnetic field', 'Magnetometer', 'Main', 'Malware', 'Measure', 'Memory', 'Menu', 'Message', 'Metal', 'Method',
  'Microphone', 'Microsoft', 'Mind Map', 'Mobile', 'Model', 'Monitor', 'Motherboard', 'Mouse', 'Multimedia',
  'Navigation', 'Network', 'Node', 'Notification', 'Number',
  'Object', 'Offline', 'Online', 'Open', 'Operating system', 'Operator', 'Output', 'Overflow',
  'Package', 'Page', 'Parameter', 'Password', 'Paste', 'Path', 'Pattern', 'Performance', 'Permission', 'Phishing', 'Pixel',
  'Platform', 'Plug', 'Port', 'Power', 'PowerPoint', 'Practice', 'Presentation', 'Printer', 'Privacy', 'Problem', 'Process',
  'Processor', 'Program', 'Programming', 'Project', 'Protocol', 'Python',
  'Query', 'Question', 'Quiz',
  'RAM', 'Random', 'Range', 'Read', 'Record', 'Recycle Bin', 'Refresh', 'Register', 'Remember', 'Remote', 'Remove', 'Repeat',
  'Report', 'Request', 'Research', 'Reset', 'Resolution', 'Resource', 'Response', 'Restart', 'Result', 'Return', 'Robotics',
  'ROM', 'Root', 'Router', 'Row', 'Runtime',
  'Save', 'Scanner', 'Schedule', 'School', 'Scratch', 'Screen', 'Script', 'Search engine', 'Security', 'Select', 'Sensor',
  'Server', 'Session', 'Settings', 'Setup', 'Share', 'Shortcut', 'Signal', 'Simple', 'Simulation', 'Slide', 'Smart Board',
  'Software', 'Solution', 'Sort', 'Source', 'Speaker', 'Spreadsheet', 'Statement', 'Status', 'Storage', 'String', 'Student',
  'Study', 'Submit', 'Summary', 'Switch', 'Syntax', 'System',
  'Table', 'Tablet', 'Target', 'Task', 'Teacher', 'Technology', 'Template', 'Terminal', 'Test', 'Text', 'Theme', 'Tool',
  'Touchscreen', 'Transfer', 'Translate', 'Tree', 'Troubleshoot', 'True', 'Tutorial', 'Type',
  'Understand', 'Unit', 'Unwanted message', 'Update', 'Upload', 'URL', 'USB', 'User', 'Username', 'Utility',
  'Validation', 'Value', 'Variable', 'Vector', 'Verify', 'Version', 'Video', 'Virtual reality', 'Virus', 'Visual', 'Voice',
  'Warning', 'Website', 'Wi-Fi', 'Window', 'Windows', 'Wireless', 'Word', 'Workbook', 'Worksheet', 'World Wide Web', 'Write',
  'Zero', 'Zone', 'Zoom',
  // Common Classroom & Grammar Words
  'Answer', 'Because', 'Between', 'Compare', 'Complete', 'Conclusion', 'Correct', 'Definition', 'Difference', 'Explain',
  'False', 'Important', 'Introduction', 'Meaning', 'Method', 'Missing', 'Note', 'Objective', 'Output', 'Reason', 'Review',
  'Steps', 'Topic',
  // Arabic Classroom & Curriculum Terms
  'المغناطيسي', 'مقياس المغناطيسية', 'الرادار المخترق للأرض', 'الإنترنت', 'الإنترانت', 'الشبكة المحلية',
  'البرمجيات', 'الأجهزة المادية', 'وحدة المعالجة المركزية', 'الذاكرة العشوائية', 'كلمة المرور', 'كلمات مفتاحية',
  'رسائل مزعجة', 'الرسائل المزعجة', 'التصيد الاحتيالي', 'التنمر الإلكتروني', 'الأمان الرقمي', 'الخصوصية',
  'الذكاء الاصطناعي', 'خوارزمية', 'قاعدة بيانات', 'البرمجة', 'المتغير', 'الشرط', 'الحلقة التكرارية',
  'الدرس الأول', 'الدرس الثاني', 'الدرس الثالث', 'مراجعة نهائية', 'ملاحظة مهمة', 'سؤال امتحان',
  'تعريف', 'مثال', 'المقارنة', 'الفرق بين', 'مميزات', 'عيوب', 'الخطوات', 'الإجابة الصحيحة',
  'صح أم خطأ', 'اختر الإجابة', 'أكمل العبارة', 'توصيل', 'المنفذ', 'كابل الإيثرنت', 'البلوتوث',
  'المحول', 'الراوتر', 'محرك البحث', 'الموقع الإلكتروني', 'البريد الإلكتروني', 'تحميل', 'رفع ملف',
  'النسخ الاحتياطي', 'الملف', 'المجلد', 'الشاشة', 'لوحة المفاتيح', 'الفأرة', 'الطابعة', 'الماسح الضوئي',
  'السبورة الذكية', 'المعمل', 'التطبيق', 'النظام التشغيلي', 'المتصفح', 'الخادم', 'الأمن السيبراني',
  'تشفير', 'كلمة السر', 'حساب', 'مشاركة', 'ملخص', 'واجب', 'اختبار', 'تدريب', 'شرح'
];

function normalizeAutocompleteToken(text: string): string {
  return String(text || '')
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');
}

export function getWordSuggestions(input: string, maxResults = 8, allowSingleChar = false): string[] {
  const trimmed = String(input || '').trim();
  const minLen = allowSingleChar ? 1 : 2;
  if (trimmed.length < minLen) return [];
  const words = trimmed.split(/\s+/);
  const rawToken = words[words.length - 1];
  const currentWord = normalizeAutocompleteToken(rawToken);
  if (currentWord.length < minLen) return [];

  const exactPrefix: string[] = [];
  const secondWordPrefix: string[] = [];
  const contains: string[] = [];

  for (const term of SMART_DICTIONARY) {
    const low = normalizeAutocompleteToken(term);
    if (low === currentWord) continue;
    if (low.startsWith(currentWord)) {
      exactPrefix.push(term);
    } else if (low.split(/\s+/).some((part) => part.startsWith(currentWord))) {
      secondWordPrefix.push(term);
    } else if (currentWord.length >= 2 && low.includes(currentWord)) {
      contains.push(term);
    }
  }

  return [...exactPrefix, ...secondWordPrefix, ...contains].slice(0, maxResults);
}

export function applySuggestionToText(currentInput: string, suggestion: string): string {
  const parts = String(currentInput || '').trimEnd().split(/\s+/);
  parts.pop();
  return [...parts, suggestion].join(' ').trim() + ' ';
}
