import QRCode from 'qrcode';
import { normalizeSecretDigits } from './normalizeDigits';

/**
 * Synchronously generate a crisp vector SVG data URI for any QR payload.
 * Eliminates external dependencies (like api.qrserver.com) so QR codes render
 * instantaneously offline, in print windows, and inside exported PNGs/PDFs.
 */
export function generateQrSvgDataUri(
  value: string,
  darkColor: string = '#0f172a',
  lightColor: string = '#ffffff'
): string {
  const payload = String(value || '').trim() || 'NAGAH-CENTER';
  try {
    const qr = QRCode.create(payload, { errorCorrectionLevel: 'M' });
    const modules = qr.modules;
    const size = modules.size;
    const data = modules.data;
    const margin = 2;
    const fullSize = size + margin * 2;

    let pathD = '';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (data[r * size + c]) {
          pathD += `M${c + margin},${r + margin}h1v1h-1z`;
        }
      }
    }

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${fullSize} ${fullSize}" shape-rendering="crispEdges"><rect width="${fullSize}" height="${fullSize}" fill="${lightColor}"/><path d="${pathD}" fill="${darkColor}"/></svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  } catch {
    return '';
  }
}

/**
 * Asynchronously generate a PNG data URI for canvas/download compatibility.
 */
export async function generateQrPngDataUrl(
  value: string,
  width: number = 180,
  darkColor: string = '#0f172a',
  lightColor: string = '#ffffff'
): Promise<string> {
  const payload = String(value || '').trim() || 'NAGAH-CENTER';
  try {
    return await QRCode.toDataURL(payload, {
      width,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: darkColor,
        light: lightColor
      }
    });
  } catch {
    return generateQrSvgDataUri(payload, darkColor, lightColor);
  }
}

/**
 * Extract a clean student code from any scanned QR URL, JSON payload, or raw barcode string.
 * Supports:
 * - https://ngah.vercel.app/?view=student_portal&code=A001&action=checkin
 * - https://ngah.vercel.app/?view=smart_card&code=A001
 * - {"code":"A001"} or {"studentCode":"A001"}
 * - A001 / CODE:A001 / Arabic digits
 */
export function extractStudentCodeFromScan(rawInput: string): string {
  const trimmed = normalizeSecretDigits(String(rawInput || '')).trim();
  if (!trimmed) return '';

  // 1. URL parsing (?code= or ?studentCode= or ?traineeCode=)
  if (/^https?:\/\//i.test(trimmed) || trimmed.includes('code=') || trimmed.includes('?')) {
    try {
      const normalizedUrl = /^https?:\/\//i.test(trimmed)
        ? trimmed
        : `https://dummy.local/${trimmed.replace(/^\/+/, '')}`;
      const u = new URL(normalizedUrl);
      const fromUrl =
        u.searchParams.get('code') ||
        u.searchParams.get('studentCode') ||
        u.searchParams.get('traineeCode') ||
        u.searchParams.get('student');
      if (fromUrl) return normalizeSecretDigits(fromUrl).trim();
    } catch {}
  }

  // 2. JSON payload
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const obj = JSON.parse(trimmed);
      const candidate = obj.code || obj.studentCode || obj.traineeCode;
      if (candidate) return normalizeSecretDigits(String(candidate)).trim();
    } catch {}
  }

  // 3. Key:Value format like CODE:A001
  const kvMatch = trimmed.match(/^(?:code|id|student|trainee)\s*[:=-]\s*([^\s&]+)/i);
  if (kvMatch?.[1]) {
    return normalizeSecretDigits(kvMatch[1]).trim();
  }

  return trimmed;
}
