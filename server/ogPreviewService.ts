import fs from 'fs';
import path from 'path';
import type express from 'express';
import { db } from './db';

let cachedResvgCtor: any = undefined;
async function getResvgCtor(): Promise<any | null> {
  if (cachedResvgCtor !== undefined) return cachedResvgCtor;
  try {
    const mod = await import('@resvg/resvg-js');
    cachedResvgCtor = mod?.Resvg || (mod as any)?.default?.Resvg || null;
  } catch (err) {
    console.warn('[OgPreview] Native @resvg/resvg-js unavailable, using fallback image:', err);
    cachedResvgCtor = null;
  }
  return cachedResvgCtor;
}

export interface OgMetadata {
  title: string;
  description: string;
  imageUrl: string;
  imageType: string;
  imageWidth: number;
  imageHeight: number;
  pageUrl: string;
  siteName: string;
}

const PNG_CACHE = new Map<string, { buf: Buffer; mime: string; expiresAt: number }>();
const MAX_CACHE_ENTRIES = 40;
const CACHE_TTL_MS = 10 * 60 * 1000;

let cachedFontFiles: string[] | null = null;
let cachedCenterLogoDataUri: string | null = null;

function getFontFiles(): string[] {
  if (cachedFontFiles) return cachedFontFiles;
  const candidates = [
    path.join(process.cwd(), 'server', 'assets', 'fonts', 'NotoKufiArabic-Bold.ttf'),
    path.join(process.cwd(), 'server', 'assets', 'fonts', 'NotoNaskhArabic-Bold.ttf'),
    path.join(process.cwd(), 'server', 'assets', 'fonts', 'NotoNaskhArabic-Regular.ttf'),
    path.join(process.cwd(), 'server', 'assets', 'fonts', 'NotoSans-Bold.ttf'),
    '/usr/share/fonts/truetype/noto/NotoKufiArabic-Bold.ttf',
    '/usr/share/fonts/truetype/noto/NotoNaskhArabic-Bold.ttf',
    '/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf'
  ];
  const found: string[] = [];
  for (const p of candidates) {
    try {
      if (fs.existsSync(p) && !found.includes(p)) {
        found.push(p);
      }
    } catch {}
  }
  cachedFontFiles = found;
  return found;
}

function getCenterLogoDataUri(): string {
  if (cachedCenterLogoDataUri !== null) return cachedCenterLogoDataUri;
  const logoCandidates = [
    path.join(process.cwd(), 'public', 'logo.png'),
    path.join(process.cwd(), 'dist', 'logo.png'),
    path.join(process.cwd(), 'public', 'icon-192.png')
  ];
  for (const p of logoCandidates) {
    try {
      if (fs.existsSync(p)) {
        const b64 = fs.readFileSync(p).toString('base64');
        cachedCenterLogoDataUri = `data:image/png;base64,${b64}`;
        return cachedCenterLogoDataUri;
      }
    } catch {}
  }
  cachedCenterLogoDataUri = '';
  return '';
}

function escapeXml(raw: unknown): string {
  return String(raw ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeHtmlAttr(raw: unknown): string {
  return escapeXml(raw).replace(/\r?\n/g, ' ').trim();
}

function cleanParam(raw: unknown, maxLen = 120): string {
  return String(raw ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

function truncateText(text: string, maxChars: number): string {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxChars) return clean;
  return clean.slice(0, maxChars - 1).trimEnd() + 'â€¦';
}

function wrapLines(text: string, maxCharsPerLine: number, maxLines: number): string[] {
  const words = String(text || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (candidate.length <= maxCharsPerLine) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = w.length > maxCharsPerLine ? w.slice(0, maxCharsPerLine - 1) + 'â€¦' : w;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
    lines[maxLines - 1] = truncateText(lines[maxLines - 1], maxCharsPerLine);
  }
  return lines;
}

function getCache(key: string): { buf: Buffer; mime: string } | null {
  const hit = PNG_CACHE.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    PNG_CACHE.delete(key);
    return null;
  }
  return { buf: hit.buf, mime: hit.mime };
}

function setCache(key: string, buf: Buffer, mime: string) {
  if (PNG_CACHE.size >= MAX_CACHE_ENTRIES) {
    const firstKey = PNG_CACHE.keys().next().value;
    if (firstKey) PNG_CACHE.delete(firstKey);
  }
  PNG_CACHE.set(key, { buf, mime, expiresAt: Date.now() + CACHE_TTL_MS });
}

async function renderSvgToPng(svg: string): Promise<Buffer> {
  const ResvgCtor = await getResvgCtor();
  if (!ResvgCtor) {
    const fallbackPath = path.join(process.cwd(), 'public', 'icon-512.png');
    if (fs.existsSync(fallbackPath)) {
      return fs.readFileSync(fallbackPath);
    }
    throw new Error('Resvg unavailable');
  }
  const fontFiles = getFontFiles();
  const resvg = new ResvgCtor(svg, {
    fitTo: { mode: 'width', value: 1200 },
    font: {
      fontFiles,
      loadSystemFonts: fontFiles.length === 0,
      defaultFontFamily: 'Noto Kufi Arabic'
    }
  });
  return Buffer.from(resvg.render().asPng());
}

/**
 * Safely decode an internal data:image/(png|jpeg|webp) URI (never allows svg+xml or arbitrary URLs).
 */
function tryExtractSafeDataImage(dataUri: unknown): { buf: Buffer; mime: string } | null {
  if (typeof dataUri !== 'string') return null;
  const match = dataUri.match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=\r\n]+)$/);
  if (!match) return null;
  const mime = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
  const rawB64 = match[2].replace(/\s+/g, '');
  // Cap at ~4 MB decoded to prevent memory spikes
  if (rawB64.length > 5_600_000) return null;
  try {
    const buf = Buffer.from(rawB64, 'base64');
    if (buf.length < 100) return null;
    return { buf, mime };
  } catch {
    return null;
  }
}

export function getPublicOriginFromReq(req: express.Request): string {
  const protoHeader = String(req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim();
  const hostHeader = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  const isLocalOrEphemeral = (h: string) =>
    !h ||
    /^(localhost|127\.0\.0\.1|0\.0\.0\.0|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(h) ||
    /ais-dev-|ais-pre-|ngah\.cloud\.app|nagah-ms\.cloud\.app/i.test(h);

  if (hostHeader && !isLocalOrEphemeral(hostHeader)) {
    return `${protoHeader === 'http' ? 'http' : 'https'}://${hostHeader}`;
  }
  const envUrl = String(process.env.PUBLIC_APP_URL || process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (envUrl && !isLocalOrEphemeral(envUrl.replace(/^https?:\/\//i, ''))) {
    return envUrl;
  }
  return 'https://t.nagah.workers.dev';
}

function findCertificateRecord(serialInput: string): {
  serialNumber: string;
  traineeName: string;
  courseName: string;
  grade: string;
  certificateTitle: string;
  issueDate: string;
  isMedal: boolean;
  centerName: string;
} | null {
  const clean = cleanParam(serialInput, 120);
  if (!clean) return null;
  const target = clean.toLowerCase();
  const data: any = db.getData() || {};
  const centerName = data.settings?.centerName || 'Ù…Ø±ÙƒØ² Ø§Ù„Ù†Ø¬Ø§Ø­ Ù„Ù„ØªØ¯Ø±ÙŠØ¨ ÙˆØ§Ù„Ø§Ø³ØªØ´Ø§Ø±Ø§Øª';

  // 1. Search official certificates table
  const certs: any[] = Array.isArray(data.certificates) ? data.certificates : [];
  const foundCert = certs.find((c: any) =>
    c && (
      String(c.serialNumber || '').trim().toLowerCase() === target ||
      String(c.certificateNumber || '').trim().toLowerCase() === target ||
      String(c.id || '').trim().toLowerCase() === target
    )
  );
  if (foundCert) {
    const trainee = (Array.isArray(data.trainees) ? data.trainees : []).find(
      (t: any) => t && (t.id === foundCert.traineeId || (foundCert.traineeCode && t.code === foundCert.traineeCode))
    );
    const title = foundCert.certificateTitle || foundCert.title || 'Ø´Ù‡Ø§Ø¯Ø© ØªÙ‚Ø¯ÙŠØ± Ù…Ø¹ØªÙ…Ø¯Ø©';
    const isMedal = foundCert.type === 'excellence' || String(title).includes('ÙˆØ³Ø§Ù…');
    return {
      serialNumber: foundCert.serialNumber || foundCert.certificateNumber || foundCert.id || clean,
      traineeName: foundCert.traineeName || trainee?.fullName || trainee?.name || 'Ù…ØªØ¯Ø±Ø¨ Ù…ØªÙ…ÙŠØ²',
      courseName: foundCert.courseName || 'Ø§Ù„Ø¯ÙˆØ±Ø© Ø§Ù„ØªØ¯Ø±ÙŠØ¨ÙŠØ© Ø§Ù„Ù…Ø¹ØªÙ…Ø¯Ø©',
      grade: foundCert.grade || 'Ù…Ù…ØªØ§Ø²',
      certificateTitle: title,
      issueDate: foundCert.issueDate || new Date().toISOString().slice(0, 10),
      isMedal,
      centerName
    };
  }

  // 2. Fallback: search wallPosts certificate cards
  const posts: any[] = Array.isArray(data.wallPosts) ? data.wallPosts : [];
  const foundPost = posts.find((p: any) => {
    const cd = p?.certificateData;
    if (!cd) return false;
    return (
      String(cd.serialNumber || '').trim().toLowerCase() === target ||
      String(cd.id || '').trim().toLowerCase() === target ||
      String(p.id || '').trim().toLowerCase() === target
    );
  });
  if (foundPost?.certificateData) {
    const cd = foundPost.certificateData;
    const title = cd.certificateTitle || cd.title || 'Ø´Ù‡Ø§Ø¯Ø© ØªÙ‚Ø¯ÙŠØ± Ù…Ø¹ØªÙ…Ø¯Ø©';
    const isMedal = cd.certificateType === 'excellence' || String(title).includes('ÙˆØ³Ø§Ù…');
    return {
      serialNumber: cd.serialNumber || clean,
      traineeName: cd.traineeName || foundPost.authorName || 'Ù…ØªØ¯Ø±Ø¨ Ù…ØªÙ…ÙŠØ²',
      courseName: cd.courseName || 'Ø§Ù„Ø¯ÙˆØ±Ø© Ø§Ù„ØªØ¯Ø±ÙŠØ¨ÙŠØ© Ø§Ù„Ù…Ø¹ØªÙ…Ø¯Ø©',
      grade: cd.grade || 'Ù…Ù…ØªØ§Ø²',
      certificateTitle: title,
      issueDate: cd.issueDate || new Date().toISOString().slice(0, 10),
      isMedal,
      centerName
    };
  }

  // 3. Fallback: trainer attestations
  const attestations: any[] = Array.isArray(data.trainerAttestations) ? data.trainerAttestations : [];
  const foundAtt = attestations.find((a: any) =>
    a && (
      String(a.attestationNumber || '').trim().toLowerCase() === target ||
      String(a.id || '').trim().toLowerCase() === target
    )
  );
  if (foundAtt) {
    return {
      serialNumber: foundAtt.attestationNumber || clean,
      traineeName: foundAtt.trainerName || 'Ù…Ø¯Ø±Ø¨ Ù…Ø¹ØªÙ…Ø¯',
      courseName: foundAtt.specialty || 'Ø´Ù‡Ø§Ø¯Ø© Ø®Ø¨Ø±Ø© ÙˆØ§Ø¹ØªÙ…Ø§Ø¯ ØªØ¯Ø±ÙŠØ¨',
      grade: 'Ù…Ø¹ØªÙ…Ø¯ Ø±Ø³Ù…ÙŠØ§Ù‹',
      certificateTitle: 'Ø¥ÙØ§Ø¯Ø© Ø§Ø¹ØªÙ…Ø§Ø¯ Ù…Ø¯Ø±Ø¨ Ø±Ø³Ù…ÙŠØ©',
      issueDate: foundAtt.issueDate || new Date().toISOString().slice(0, 10),
      isMedal: false,
      centerName
    };
  }

  return null;
}

function findWallPostRecord(postIdInput: string): any | null {
  const clean = cleanParam(postIdInput, 120);
  if (!clean) return null;
  const data: any = db.getData() || {};
  const posts: any[] = Array.isArray(data.wallPosts) ? data.wallPosts : [];
  return posts.find((p: any) => p && String(p.id || '').trim() === clean) || null;
}

function findReceiptRecord(receiptInput: string): any | null {
  const clean = cleanParam(receiptInput, 120);
  if (!clean) return null;
  const target = clean.toLowerCase();
  const data: any = db.getData() || {};
  const payments: any[] = Array.isArray(data.payments) ? data.payments : [];
  return payments.find((p: any) =>
    p && (
      String(p.receiptNumber || '').trim().toLowerCase() === target ||
      String(p.id || '').trim().toLowerCase() === target
    )
  ) || null;
}

function buildCertificateCardSvg(cert: {
  serialNumber: string;
  traineeName: string;
  courseName: string;
  grade: string;
  certificateTitle: string;
  issueDate: string;
  isMedal: boolean;
  centerName: string;
}): string {
  const logoUri = getCenterLogoDataUri();
  const accent = cert.isMedal ? '#b45309' : '#0f766e';
  const accentSoft = cert.isMedal ? '#fef3c7' : '#ccfbf1';
  const ribbonText = cert.isMedal ? 'ÙˆØ³Ø§Ù… ØªÙ…ÙŠØ² ÙˆØªÙÙˆÙ‚ Ù…Ø¹ØªÙ…Ø¯' : truncateText(cert.certificateTitle || 'Ø´Ù‡Ø§Ø¯Ø© ØªÙ‚Ø¯ÙŠØ± Ù…Ø¹ØªÙ…Ø¯Ø©', 42);
  const studentName = truncateText(cert.traineeName || 'Ù…ØªØ¯Ø±Ø¨ Ù…ØªÙ…ÙŠØ²', 36);
  const courseName = truncateText(cert.courseName || 'Ø§Ù„Ø¯ÙˆØ±Ø© Ø§Ù„ØªØ¯Ø±ÙŠØ¨ÙŠØ©', 54);
  const centerName = truncateText(cert.centerName || 'Ù…Ø±ÙƒØ² Ø§Ù„Ù†Ø¬Ø§Ø­ Ù„Ù„ØªØ¯Ø±ÙŠØ¨ ÙˆØ§Ù„Ø§Ø³ØªØ´Ø§Ø±Ø§Øª', 48);
  const gradeText = truncateText(cert.grade || 'Ù…Ù…ØªØ§Ø²', 28);
  const serialText = truncateText(cert.serialNumber || '', 34);
  const dateText = truncateText(cert.issueDate || '', 20);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#fffdf5"/>
      <stop offset="100%" stop-color="#fef7e0"/>
    </linearGradient>
    <linearGradient id="goldBar" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#b45309"/>
      <stop offset="50%" stop-color="#f59e0b"/>
      <stop offset="100%" stop-color="#b45309"/>
    </linearGradient>
    <linearGradient id="navyTop" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="100%" stop-color="#1e293b"/>
    </linearGradient>
  </defs>

  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect x="24" y="24" width="1152" height="582" rx="26" fill="none" stroke="url(#goldBar)" stroke-width="8"/>
  <rect x="42" y="42" width="1116" height="546" rx="18" fill="none" stroke="#f59e0b" stroke-width="2" stroke-dasharray="10 6" opacity="0.75"/>

  <!-- Top Header Ribbon -->
  <rect x="42" y="42" width="1116" height="116" rx="16" fill="url(#navyTop)"/>
  ${logoUri ? `<rect x="1034" y="58" width="84" height="84" rx="18" fill="#ffffff" stroke="#f59e0b" stroke-width="3"/>
  <image href="${logoUri}" x="1042" y="66" width="68" height="68" preserveAspectRatio="xMidYMid meet"/>` : ''}
  <text x="995" y="96" text-anchor="end" font-family="Noto Kufi Arabic, Noto Naskh Arabic, sans-serif" font-size="30" font-weight="700" fill="#ffffff">${escapeXml(centerName)}</text>
  <text x="995" y="133" text-anchor="end" font-family="Noto Kufi Arabic, Noto Naskh Arabic, sans-serif" font-size="19" fill="#fbbf24">ÙˆØ«ÙŠÙ‚Ø© Ø±Ø³Ù…ÙŠØ© Ù…ÙˆØ«Ù‚Ø© Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠØ§Ù‹</text>

  <!-- Verified Pill on Left -->
  <rect x="74" y="76" width="230" height="48" rx="24" fill="#10b981"/>
  <text x="189" y="108" text-anchor="middle" font-family="Noto Kufi Arabic, Noto Naskh Arabic, sans-serif" font-size="21" font-weight="700" fill="#ffffff">Ø´Ù‡Ø§Ø¯Ø© Ù…Ø¹ØªÙ…Ø¯Ø© âœ“</text>

  <!-- Certificate Ribbon Badge -->
  <rect x="360" y="182" width="480" height="56" rx="28" fill="${accentSoft}" stroke="${accent}" stroke-width="2.5"/>
  <text x="600" y="219" text-anchor="middle" font-family="Noto Kufi Arabic, Noto Naskh Arabic, sans-serif" font-size="28" font-weight="700" fill="${accent}">${escapeXml(ribbonText)}</text>

  <!-- Honoree Name -->
  <text x="600" y="280" text-anchor="middle" font-family="Noto Kufi Arabic, Noto Naskh Arabic, sans-serif" font-size="22" fill="#475569">ØªÙÙ…Ù†Ø­ Ø¨ÙƒÙ„ ÙØ®Ø± ÙˆØªÙ‚Ø¯ÙŠØ± Ø¥Ù„Ù‰ Ø§Ù„Ù…ØªØ¯Ø±Ø¨ / Ø§Ù„Ù…ØªØ¯Ø±Ø¨Ø©</text>
  <text x="600" y="346" text-anchor="middle" font-family="Noto Kufi Arabic, Noto Naskh Arabic, sans-serif" font-size="48" font-weight="700" fill="#0f172a">${escapeXml(studentName)}</text>
  <rect x="340" y="366" width="520" height="4" rx="2" fill="url(#goldBar)"/>

  <!-- Course & Grade -->
  <text x="600" y="424" text-anchor="middle" font-family="Noto Kufi Arabic, Noto Naskh Arabic, sans-serif" font-size="28" font-weight="700" fill="#1e293b">${escapeXml(courseName)}</text>
  <text x="600" y="468" text-anchor="middle" font-family="Noto Kufi Arabic, Noto Naskh Arabic, sans-serif" font-size="23" font-weight="700" fill="${accent}">Ø§Ù„ØªÙ‚Ø¯ÙŠØ±: ${escapeXml(gradeText)}</text>

  <!-- Bottom Metadata Strip -->
  <rect x="72" y="502" width="1056" height="62" rx="14" fill="#ffffff" stroke="#e2e8f0" stroke-width="2"/>
  <text x="1095" y="541" text-anchor="end" font-family="Noto Kufi Arabic, Noto Naskh Arabic, sans-serif" font-size="20" font-weight="700" fill="#334155">Ø±Ù‚Ù… Ø§Ù„ØªÙˆØ«ÙŠÙ‚: ${escapeXml(serialText)}</text>
  <text x="105" y="541" text-anchor="start" font-family="Noto Kufi Arabic, Noto Naskh Arabic, sans-serif" font-size="20" font-weight="700" fill="#475569">Ø§Ù„ØªØ§Ø±ÙŠØ®: ${escapeXml(dateText)}</text>
</svg>`;
}

function buildWallPostCardSvg(post: {
  authorName: string;
  content: string;
  tag?: string;
  centerName: string;
}): string {
  const logoUri = getCenterLogoDataUri();
  const centerName = truncateText(post.centerName || 'Ø§Ù„Ù†Ø¬Ø§Ø­ Ù„Ù„ØªØ¯Ø±ÙŠØ¨ ÙˆØ§Ù„Ø§Ø³ØªØ´Ø§Ø±Ø§Øª', 44);
  const author = truncateText(post.authorName || centerName, 38);
  const tagText = truncateText(post.tag || 'Ø§Ù„Ù†Ø¬Ø§Ø­ Ø¨ÙˆÙƒ', 24);
  const lines = wrapLines(post.content || 'Ù…Ù†Ø´ÙˆØ± Ø¬Ø¯ÙŠØ¯ Ø¹Ù„Ù‰ Ù…Ù†ØµØ© Ø§Ù„Ù†Ø¬Ø§Ø­ Ø¨ÙˆÙƒ Ù„Ù„ØªÙÙˆÙ‚ ÙˆØ§Ù„Ø£Ù†Ø´Ø·Ø© Ø§Ù„ØªØ¯Ø±ÙŠØ¨ÙŠØ©', 44, 4);

  const linesSvg = lines
    .map(
      (line, i) =>
        `<text x="1100" y="${308 + i * 54}" text-anchor="end" font-family="Noto Kufi Arabic, Noto Naskh Arabic, sans-serif" font-size="33" font-weight="700" fill="#0f172a">${escapeXml(line)}</text>`
    )
    .join('\n  ');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="postBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f0fdf4"/>
      <stop offset="100%" stop-color="#ffffff"/>
    </linearGradient>
    <linearGradient id="emeraldHead" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#047857"/>
      <stop offset="100%" stop-color="#059669"/>
    </linearGradient>
  </defs>

  <rect width="1200" height="630" fill="url(#postBg)"/>
  <rect x="28" y="28" width="1144" height="574" rx="28" fill="#ffffff" stroke="#a7f3d0" stroke-width="4"/>

  <rect x="28" y="28" width="1144" height="126" rx="26" fill="url(#emeraldHead)"/>
  ${logoUri ? `<rect x="1044" y="48" width="86" height="86" rx="20" fill="#ffffff"/>
  <image href="${logoUri}" x="1052" y="56" width="70" height="70" preserveAspectRatio="xMidYMid meet"/>` : ''}
  <text x="1010" y="90" text-anchor="end" font-family="Noto Kufi Arabic, Noto Naskh Arabic, sans-serif" font-size="31" font-weight="700" fill="#ffffff">${escapeXml(author)}</text>
  <text x="1010" y="128" text-anchor="end" font-family="Noto Kufi Arabic, Noto Naskh Arabic, sans-serif" font-size="20" fill="#d1fae5">${escapeXml(centerName)} â€¢ ${escapeXml(tagText)}</text>

  <rect x="64" y="66" width="184" height="48" rx="24" fill="#fbbf24"/>
  <text x="156" y="98" text-anchor="middle" font-family="Noto Kufi Arabic, Noto Naskh Arabic, sans-serif" font-size="22" font-weight="700" fill="#0f172a">Ø§Ù„Ù†Ø¬Ø§Ø­ Ø¨ÙˆÙƒ</text>

  <rect x="64" y="190" width="1072" height="316" rx="20" fill="#f8fafc" stroke="#e2e8f0" stroke-width="2"/>
  ${linesSvg}

  <text x="1100" y="564" text-anchor="end" font-family="Noto Kufi Arabic, Noto Naskh Arabic, sans-serif" font-size="21" font-weight="700" fill="#047857">Ø§Ø¶ØºØ· Ø¹Ù„Ù‰ Ø§Ù„Ø±Ø§Ø¨Ø· Ù„Ø¹Ø±Ø¶ Ø§Ù„Ù…Ù†Ø´ÙˆØ± ÙƒØ§Ù…Ù„Ø§Ù‹ ÙˆØ§Ù„ØªÙØ§Ø¹Ù„ Ù…Ø¹Ù‡</text>
</svg>`;
}

function buildReceiptCardSvg(receipt: {
  receiptNumber: string;
  traineeName: string;
  amount: number;
  date: string;
  centerName: string;
}): string {
  const logoUri = getCenterLogoDataUri();
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#f8fafc"/>
  <rect x="32" y="32" width="1136" height="566" rx="28" fill="#ffffff" stroke="#10b981" stroke-width="6"/>
  <rect x="32" y="32" width="1136" height="120" rx="24" fill="#0f172a"/>
  ${logoUri ? `<rect x="1040" y="50" width="84" height="84" rx="18" fill="#ffffff"/>
  <image href="${logoUri}" x="1048" y="58" width="68" height="68" preserveAspectRatio="xMidYMid meet"/>` : ''}
  <text x="1005" y="94" text-anchor="end" font-family="Noto Kufi Arabic, Noto Naskh Arabic, sans-serif" font-size="30" font-weight="700" fill="#ffffff">${escapeXml(truncateText(receipt.centerName, 44))}</text>
  <text x="1005" y="130" text-anchor="end" font-family="Noto Kufi Arabic, Noto Naskh Arabic, sans-serif" font-size="20" fill="#34d399">Ø¥ÙŠØµØ§Ù„ Ø³Ø¯Ø§Ø¯ Ø±Ø³Ù…ÙŠ Ù…ÙˆØ«Ù‚ Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠØ§Ù‹ âœ“</text>

  <text x="600" y="250" text-anchor="middle" font-family="Noto Kufi Arabic, Noto Naskh Arabic, sans-serif" font-size="34" font-weight="700" fill="#0f172a">${escapeXml(truncateText(receipt.traineeName, 40))}</text>
  <rect x="380" y="290" width="440" height="90" rx="20" fill="#ecfdf5" stroke="#10b981" stroke-width="3"/>
  <text x="600" y="349" text-anchor="middle" font-family="Noto Kufi Arabic, Noto Naskh Arabic, sans-serif" font-size="42" font-weight="700" fill="#047857">${escapeXml(String(receipt.amount || 0))} Ø¬.Ù…</text>

  <text x="600" y="454" text-anchor="middle" font-family="Noto Kufi Arabic, Noto Naskh Arabic, sans-serif" font-size="24" font-weight="700" fill="#334155">Ø±Ù‚Ù… Ø§Ù„Ø¥ÙŠØµØ§Ù„: ${escapeXml(truncateText(receipt.receiptNumber, 36))}</text>
  <text x="600" y="510" text-anchor="middle" font-family="Noto Kufi Arabic, Noto Naskh Arabic, sans-serif" font-size="21" fill="#64748b">ØªØ§Ø±ÙŠØ® Ø§Ù„Ø¥ØµØ¯Ø§Ø±: ${escapeXml(truncateText(receipt.date, 24))}</text>
</svg>`;
}

function buildDefaultCardSvg(centerName: string): string {
  const logoUri = getCenterLogoDataUri();
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="defBg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="100%" stop-color="#1e293b"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#defBg)"/>
  <rect x="28" y="28" width="1144" height="574" rx="28" fill="none" stroke="#f59e0b" stroke-width="5"/>
  ${logoUri ? `<rect x="520" y="96" width="160" height="160" rx="34" fill="#ffffff" stroke="#f59e0b" stroke-width="4"/>
  <image href="${logoUri}" x="536" y="112" width="128" height="128" preserveAspectRatio="xMidYMid meet"/>` : ''}
  <text x="600" y="346" text-anchor="middle" font-family="Noto Kufi Arabic, Noto Naskh Arabic, sans-serif" font-size="46" font-weight="700" fill="#ffffff">${escapeXml(truncateText(centerName, 44))}</text>
  <text x="600" y="416" text-anchor="middle" font-family="Noto Kufi Arabic, Noto Naskh Arabic, sans-serif" font-size="26" fill="#fbbf24">Ù…Ù†ØµØ© Ø§Ù„ØªØ¯Ø±ÙŠØ¨ ÙˆØªÙƒÙ†ÙˆÙ„ÙˆØ¬ÙŠØ§ Ø§Ù„Ù…Ø¹Ù„ÙˆÙ…Ø§Øª ÙˆØ§Ù„Ø´Ù‡Ø§Ø¯Ø§Øª Ø§Ù„Ù…ÙˆØ«Ù‚Ø©</text>
  <rect x="350" y="472" width="500" height="58" rx="29" fill="#f59e0b"/>
  <text x="600" y="510" text-anchor="middle" font-family="Noto Kufi Arabic, Noto Naskh Arabic, sans-serif" font-size="24" font-weight="700" fill="#0f172a">Ø§Ù„Ù†Ø¬Ø§Ø­ Ø¨ÙˆÙƒ â€¢ Ø¨ÙˆØ§Ø¨Ø§Øª Ø§Ù„Ø·Ù„Ø§Ø¨ ÙˆØ£ÙˆÙ„ÙŠØ§Ø¡ Ø§Ù„Ø£Ù…ÙˆØ±</text>
</svg>`;
}

export async function generateOgImageBuffer(
  kind: 'cert' | 'post' | 'receipt' | 'default',
  idParam: string
): Promise<{ buf: Buffer; mime: string }> {
  const cleanId = cleanParam(idParam, 120);
  const cacheKey = `${kind}:${cleanId}`;
  const cached = getCache(cacheKey);
  if (cached) return cached;

  const data: any = db.getData() || {};
  const centerName = data.settings?.centerName || 'Ø§Ù„Ù†Ø¬Ø§Ø­ Ù„Ù„ØªØ¯Ø±ÙŠØ¨ ÙˆØ§Ù„Ø§Ø³ØªØ´Ø§Ø±Ø§Øª';

  let result: { buf: Buffer; mime: string };

  if (kind === 'cert') {
    const cert = findCertificateRecord(cleanId);
    const svg = buildCertificateCardSvg(
      cert || {
        serialNumber: cleanId || 'CERT-NAGAH',
        traineeName: 'Ø´Ù‡Ø§Ø¯Ø© ØªÙ‚Ø¯ÙŠØ± Ù…Ø¹ØªÙ…Ø¯Ø©',
        courseName: 'Ù…Ø±ÙƒØ² Ø§Ù„Ù†Ø¬Ø§Ø­ Ù„Ù„ØªØ¯Ø±ÙŠØ¨ ÙˆØ§Ù„Ø§Ø³ØªØ´Ø§Ø±Ø§Øª',
        grade: 'Ù…ÙˆØ«Ù‚Ø© Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠØ§Ù‹',
        certificateTitle: 'Ø´Ù‡Ø§Ø¯Ø© ØªÙ‚Ø¯ÙŠØ± Ù…Ø¹ØªÙ…Ø¯Ø©',
        issueDate: new Date().toISOString().slice(0, 10),
        isMedal: false,
        centerName
      }
    );
    result = { buf: await renderSvgToPng(svg), mime: 'image/png' };
  } else if (kind === 'post') {
    const post = findWallPostRecord(cleanId);
    if (post) {
      // 1. If post has a real uploaded image (PNG/JPEG/WebP), stream the actual image directly!
      const rawImg = post.imageUrl || (post.attachment?.mimeType?.startsWith('image/') ? post.attachment?.url : '');
      const decodedImg = tryExtractSafeDataImage(rawImg);
      if (decodedImg) {
        result = decodedImg;
      } else if (post.type === 'certificate' && post.certificateData) {
        // 2. If post is a certificate card on Nagah Book, render the certificate PNG!
        const cd = post.certificateData;
        const title = cd.certificateTitle || cd.title || 'Ø´Ù‡Ø§Ø¯Ø© ØªÙ‚Ø¯ÙŠØ± Ù…Ø¹ØªÙ…Ø¯Ø©';
        const svg = buildCertificateCardSvg({
          serialNumber: cd.serialNumber || cleanId,
          traineeName: cd.traineeName || post.authorName || 'Ù…ØªØ¯Ø±Ø¨ Ù…ØªÙ…ÙŠØ²',
          courseName: cd.courseName || 'Ø§Ù„Ø¯ÙˆØ±Ø© Ø§Ù„ØªØ¯Ø±ÙŠØ¨ÙŠØ© Ø§Ù„Ù…Ø¹ØªÙ…Ø¯Ø©',
          grade: cd.grade || 'Ù…Ù…ØªØ§Ø²',
          certificateTitle: title,
          issueDate: cd.issueDate || new Date().toISOString().slice(0, 10),
          isMedal: cd.certificateType === 'excellence' || String(title).includes('ÙˆØ³Ø§Ù…'),
          centerName
        });
        result = { buf: await renderSvgToPng(svg), mime: 'image/png' };
      } else {
        // 3. Render branded Nagah Book post card PNG
        const svg = buildWallPostCardSvg({
          authorName: post.authorName || centerName,
          content: post.content || post.title || 'Ù…Ù†Ø´ÙˆØ± Ù…Ù…ÙŠØ² Ø¹Ù„Ù‰ Ø§Ù„Ù†Ø¬Ø§Ø­ Ø¨ÙˆÙƒ',
          tag: post.tag || 'Ø§Ù„Ù†Ø¬Ø§Ø­ Ø¨ÙˆÙƒ',
          centerName
        });
        result = { buf: await renderSvgToPng(svg), mime: 'image/png' };
      }
    } else {
      result = { buf: await renderSvgToPng(buildDefaultCardSvg(centerName)), mime: 'image/png' };
    }
  } else if (kind === 'receipt') {
    const rec = findReceiptRecord(cleanId);
    const trainee = rec
      ? (Array.isArray(data.trainees) ? data.trainees : []).find((t: any) => t && t.id === rec.traineeId)
      : null;
    const svg = buildReceiptCardSvg({
      receiptNumber: rec?.receiptNumber || cleanId || 'REC',
      traineeName: rec?.traineeName || trainee?.fullName || 'Ù…ØªØ¯Ø±Ø¨ Ø¨Ø§Ù„Ù…Ø±ÙƒØ²',
      amount: Number(rec?.amount || 0),
      date: rec?.date || new Date().toISOString().slice(0, 10),
      centerName
    });
    result = { buf: await renderSvgToPng(svg), mime: 'image/png' };
  } else {
    result = { buf: await renderSvgToPng(buildDefaultCardSvg(centerName)), mime: 'image/png' };
  }

  setCache(cacheKey, result.buf, result.mime);
  return result;
}

export function resolveOgMetaForRequest(req: express.Request): OgMetadata | null {
  const origin = getPublicOriginFromReq(req);
  const data: any = db.getData() || {};
  const centerName = data.settings?.centerName || 'Ø§Ù„Ù†Ø¬Ø§Ø­ Ù„Ù„ØªØ¯Ø±ÙŠØ¨ ÙˆØ§Ù„Ø§Ø³ØªØ´Ø§Ø±Ø§Øª';

  const qVerify = cleanParam(req.query?.verify || req.query?.serial || req.query?.attestation, 120);
  const qReceipt = cleanParam(req.query?.verifyReceipt, 120);
  const qPost = cleanParam(req.query?.post, 120);

  const shareCertMatch = req.path.match(/^\/share\/cert\/([^/]+)$/i);
  const sharePostMatch = req.path.match(/^\/share\/post\/([^/]+)$/i);
  const shareReceiptMatch = req.path.match(/^\/share\/receipt\/([^/]+)$/i);

  const certSerial = qVerify || (shareCertMatch ? cleanParam(decodeURIComponent(shareCertMatch[1]), 120) : '');
  const postId = qPost || (sharePostMatch ? cleanParam(decodeURIComponent(sharePostMatch[1]), 120) : '');
  const receiptNo = qReceipt || (shareReceiptMatch ? cleanParam(decodeURIComponent(shareReceiptMatch[1]), 120) : '');

  if (certSerial) {
    const cert = findCertificateRecord(certSerial);
    const title = cert
      ? `${cert.isMedal ? 'ÙˆØ³Ø§Ù… ØªÙ…ÙŠØ²' : 'Ø´Ù‡Ø§Ø¯Ø© ØªÙ‚Ø¯ÙŠØ±'}: ${cert.traineeName} â€” ${centerName}`
      : `ØªÙˆØ«ÙŠÙ‚ Ø´Ù‡Ø§Ø¯Ø© Ø±Ø³Ù…ÙŠØ© (${certSerial}) â€” ${centerName}`;
    const description = cert
      ? `Ø´Ù‡Ø§Ø¯Ø© Ù…Ø¹ØªÙ…Ø¯Ø© ÙˆÙ…ÙˆØ«Ù‚Ø© Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠØ§Ù‹ ÙÙŠ ${cert.courseName} Ø¨ØªÙ‚Ø¯ÙŠØ± (${cert.grade}) â€¢ Ø§Ù„Ø±Ù‚Ù… Ø§Ù„Ù…Ø±Ø¬Ø¹ÙŠ: ${cert.serialNumber}`
      : `Ø§Ø¶ØºØ· Ù„Ù„ØªØ­Ù‚Ù‚ Ø§Ù„Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠ Ø§Ù„Ø±Ø³Ù…ÙŠ Ù…Ù† ØµØ­Ø© Ø§Ù„Ø´Ù‡Ø§Ø¯Ø© Ø§Ù„ØµØ§Ø¯Ø±Ø© Ù…Ù† ${centerName}.`;
    return {
      title,
      description,
      imageUrl: `${origin}/api/og/image/cert/${encodeURIComponent(certSerial)}.png`,
      imageType: 'image/png',
      imageWidth: 1200,
      imageHeight: 630,
      pageUrl: `${origin}${req.originalUrl || req.url}`,
      siteName: centerName
    };
  }

  if (postId) {
    const post = findWallPostRecord(postId);
    const isCertPost = post?.type === 'certificate' && post?.certificateData;
    const title = isCertPost
      ? `Ø´Ù‡Ø§Ø¯Ø© ØªÙ‚Ø¯ÙŠØ±: ${post.certificateData.traineeName} â€” Ø§Ù„Ù†Ø¬Ø§Ø­ Ø¨ÙˆÙƒ`
      : post
      ? `${post.authorName || centerName} Ø¹Ù„Ù‰ Ø§Ù„Ù†Ø¬Ø§Ø­ Ø¨ÙˆÙƒ`
      : `Ø§Ù„Ù†Ø¬Ø§Ø­ Ø¨ÙˆÙƒ â€” ${centerName}`;
    const description = isCertPost
      ? `ØªÙ‡Ù†Ø¦Ø© Ø¨ØªÙÙˆÙ‚ ${post.certificateData.traineeName} ÙÙŠ ${post.certificateData.courseName || 'Ø§Ù„Ø¯ÙˆØ±Ø© Ø§Ù„ØªØ¯Ø±ÙŠØ¨ÙŠØ©'} â€” ${centerName}`
      : truncateText(post?.content || `Ø´Ø§Ù‡Ø¯ Ø£Ø­Ø¯Ø« Ø¥Ù†Ø¬Ø§Ø²Ø§Øª ÙˆÙ…Ù†Ø´ÙˆØ±Ø§Øª Ø·Ù„Ø§Ø¨ ${centerName} Ø¹Ù„Ù‰ Ø§Ù„Ù†Ø¬Ø§Ø­ Ø¨ÙˆÙƒ.`, 155);
    return {
      title,
      description,
      imageUrl: `${origin}/api/og/image/post/${encodeURIComponent(postId)}.png`,
      imageType: 'image/png',
      imageWidth: 1200,
      imageHeight: 630,
      pageUrl: `${origin}${req.originalUrl || req.url}`,
      siteName: centerName
    };
  }

  if (receiptNo) {
    const rec = findReceiptRecord(receiptNo);
    const title = `Ø¥ÙŠØµØ§Ù„ Ø³Ø¯Ø§Ø¯ Ù…ÙˆØ«Ù‚ (${receiptNo}) â€” ${centerName}`;
    const description = rec
      ? `Ø¥ÙŠØµØ§Ù„ Ø³Ø¯Ø§Ø¯ Ø±Ø³Ù…ÙŠ Ù…Ø¹ØªÙ…Ø¯ Ù„Ù„Ø·Ø§Ù„Ø¨ ${rec.traineeName || ''} Ø¨Ù…Ø¨Ù„Øº ${rec.amount || 0} Ø¬.Ù….`
      : `Ø§Ø¶ØºØ· Ù„Ù„ØªØ­Ù‚Ù‚ Ø§Ù„Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠ Ø§Ù„Ø±Ø³Ù…ÙŠ Ù…Ù† ØµØ­Ø© Ø¥ÙŠØµØ§Ù„ Ø§Ù„Ø³Ø¯Ø§Ø¯ Ø§Ù„ØµØ§Ø¯Ø± Ù…Ù† ${centerName}.`;
    return {
      title,
      description,
      imageUrl: `${origin}/api/og/image/receipt/${encodeURIComponent(receiptNo)}.png`,
      imageType: 'image/png',
      imageWidth: 1200,
      imageHeight: 630,
      pageUrl: `${origin}${req.originalUrl || req.url}`,
      siteName: centerName
    };
  }

  return null;
}

export function injectOgMetaIntoHtml(html: string, meta: OgMetadata): string {
  const safeTitle = escapeHtmlAttr(meta.title);
  const safeDesc = escapeHtmlAttr(meta.description);
  const safeImg = escapeHtmlAttr(meta.imageUrl);
  const safeUrl = escapeHtmlAttr(meta.pageUrl);
  const safeSite = escapeHtmlAttr(meta.siteName);

  const dynamicTags = `
    <title>${safeTitle}</title>
    <meta name="description" content="${safeDesc}" />
    <meta property="og:type" content="article" />
    <meta property="og:locale" content="ar_AR" />
    <meta property="og:url" content="${safeUrl}" />
    <meta property="og:site_name" content="${safeSite}" />
    <meta property="og:title" content="${safeTitle}" />
    <meta property="og:description" content="${safeDesc}" />
    <meta property="og:image" content="${safeImg}" />
    <meta property="og:image:secure_url" content="${safeImg}" />
    <meta property="og:image:type" content="${escapeHtmlAttr(meta.imageType)}" />
    <meta property="og:image:width" content="${meta.imageWidth}" />
    <meta property="og:image:height" content="${meta.imageHeight}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${safeTitle}" />
    <meta name="twitter:description" content="${safeDesc}" />
    <meta name="twitter:image" content="${safeImg}" />`;

  let out = html
    .replace(/<title>[\s\S]*?<\/title>/i, '')
    .replace(/<meta\s+name="description"[^>]*>/gi, '')
    .replace(/<meta\s+property="og:[^"]+"[^>]*>/gi, '')
    .replace(/<meta\s+name="twitter:[^"]+"[^>]*>/gi, '');

  return out.replace(/<head([^>]*)>/i, `<head$1>${dynamicTags}`);
}

export function buildShareLandingHtml(meta: OgMetadata, spaDestinationPath: string): string {
  const safeTitle = escapeHtmlAttr(meta.title);
  const safeDesc = escapeHtmlAttr(meta.description);
  const safeImg = escapeHtmlAttr(meta.imageUrl);
  const safeUrl = escapeHtmlAttr(meta.pageUrl);
  const safeSite = escapeHtmlAttr(meta.siteName);
  // Ensure destination stays strictly same-origin relative path
  const safeDest = spaDestinationPath.startsWith('/') && !spaDestinationPath.startsWith('//')
    ? spaDestinationPath
    : '/';

  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
  <meta name="description" content="${safeDesc}" />
  <meta property="og:type" content="article" />
  <meta property="og:locale" content="ar_AR" />
  <meta property="og:url" content="${safeUrl}" />
  <meta property="og:site_name" content="${safeSite}" />
  <meta property="og:title" content="${safeTitle}" />
  <meta property="og:description" content="${safeDesc}" />
  <meta property="og:image" content="${safeImg}" />
  <meta property="og:image:secure_url" content="${safeImg}" />
  <meta property="og:image:type" content="${escapeHtmlAttr(meta.imageType)}" />
  <meta property="og:image:width" content="${meta.imageWidth}" />
  <meta property="og:image:height" content="${meta.imageHeight}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${safeTitle}" />
  <meta name="twitter:description" content="${safeDesc}" />
  <meta name="twitter:image" content="${safeImg}" />
</head>
<body style="font-family:Tahoma,Arial,sans-serif;text-align:center;padding:40px;background:#f8fafc;color:#0f172a;">
  <img src="${safeImg}" alt="${safeTitle}" style="max-width:600px;width:100%;border-radius:16px;box-shadow:0 8px 30px rgba(0,0,0,0.12);margin-bottom:20px;" />
  <h1 style="font-size:20px;margin:0 0 8px;">${safeTitle}</h1>
  <p style="font-size:14px;color:#475569;margin:0 0 20px;">${safeDesc}</p>
  <a href="${escapeHtmlAttr(safeDest)}" style="display:inline-block;padding:12px 24px;border-radius:12px;background:#0f172a;color:#ffffff;text-decoration:none;font-weight:bold;">ÙØªØ­ Ø§Ù„ØµÙØ­Ø© Ø§Ù„Ø¢Ù†</a>
  <script>window.location.replace(${JSON.stringify(safeDest)});</script>
</body>
</html>`;
}

export function registerOgPreviewRoutes(app: express.Express) {
  // Public raster PNG/JPEG preview image endpoints for WhatsApp / Facebook / Telegram crawlers
  app.get(['/api/og/image/cert/:serial.png', '/api/og/image/cert/:serial'], async (req, res) => {
    try {
      await db.ensureHydrated(false).catch(() => {});
      const { buf, mime } = await generateOgImageBuffer('cert', req.params.serial || '');
      res.setHeader('Content-Type', mime);
      res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=3600');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
      res.send(buf);
    } catch {
      res.sendFile(path.join(process.cwd(), 'public', 'icon-512.png'));
    }
  });

  app.get(['/api/og/image/post/:postId.png', '/api/og/image/post/:postId'], async (req, res) => {
    try {
      await db.ensureHydrated(false).catch(() => {});
      const { buf, mime } = await generateOgImageBuffer('post', req.params.postId || '');
      res.setHeader('Content-Type', mime);
      res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=3600');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
      res.send(buf);
    } catch {
      res.sendFile(path.join(process.cwd(), 'public', 'icon-512.png'));
    }
  });

  app.get(['/api/og/image/receipt/:receiptNo.png', '/api/og/image/receipt/:receiptNo'], async (req, res) => {
    try {
      await db.ensureHydrated(false).catch(() => {});
      const { buf, mime } = await generateOgImageBuffer('receipt', req.params.receiptNo || '');
      res.setHeader('Content-Type', mime);
      res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=3600');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
      res.send(buf);
    } catch {
      res.sendFile(path.join(process.cwd(), 'public', 'icon-512.png'));
    }
  });

  app.get(['/api/og/image/default.png', '/api/og/image/default'], async (_req, res) => {
    try {
      const { buf, mime } = await generateOgImageBuffer('default', 'home');
      res.setHeader('Content-Type', mime);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
      res.send(buf);
    } catch {
      res.sendFile(path.join(process.cwd(), 'public', 'icon-512.png'));
    }
  });

  // Dedicated /share/* landing routes (works on BOTH Express server & Cloud serverless rewrites)
  app.get('/share/cert/:serial', async (req, res) => {
    await db.ensureHydrated(false).catch(() => {});
    const meta = resolveOgMetaForRequest(req);
    const serial = cleanParam(req.params.serial || '', 120);
    const code = cleanParam(req.query?.code || '', 60);
    const dest = `/?verify=${encodeURIComponent(serial)}${code ? `&code=${encodeURIComponent(code)}` : ''}`;
    if (!meta) return res.redirect(dest);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    return res.send(buildShareLandingHtml(meta, dest));
  });

  app.get('/share/post/:postId', async (req, res) => {
    await db.ensureHydrated(false).catch(() => {});
    const meta = resolveOgMetaForRequest(req);
    const postId = cleanParam(req.params.postId || '', 120);
    const dest = `/?post=${encodeURIComponent(postId)}`;
    if (!meta) return res.redirect(dest);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    return res.send(buildShareLandingHtml(meta, dest));
  });

  app.get('/share/receipt/:receiptNo', async (req, res) => {
    await db.ensureHydrated(false).catch(() => {});
    const meta = resolveOgMetaForRequest(req);
    const receiptNo = cleanParam(req.params.receiptNo || '', 120);
    const code = cleanParam(req.query?.code || '', 60);
    const dest = `/?verifyReceipt=${encodeURIComponent(receiptNo)}${code ? `&code=${encodeURIComponent(code)}` : ''}`;
    if (!meta) return res.redirect(dest);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    return res.send(buildShareLandingHtml(meta, dest));
  });
}
