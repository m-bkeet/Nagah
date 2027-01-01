import JSZip from 'jszip';
import { RevisionSlide } from '../data/grade6IctFinalRevision';

function escapeXml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function hexNoHash(hex: string, fallback = '2563EB'): string {
  const clean = String(hex || '').replace('#', '').trim().toUpperCase();
  return /^[0-9A-F]{6}$/.test(clean) ? clean : fallback;
}

function buildTextParagraphXml(
  text: string,
  fontSizePt: number,
  colorHex: string,
  bold = false,
  rtl = false,
  bullet = false
): string {
  const sz = Math.round(fontSizePt * 100);
  const algn = rtl ? 'r' : 'l';
  const rtlAttr = rtl ? ' rtl="1"' : '';
  const buXml = bullet ? '<a:buChar char="•"/>' : '<a:buNone/>';
  return `<a:p>
    <a:pPr algn="${algn}"${rtlAttr} marL="${bullet ? 228600 : 0}" indent="${bullet ? -171450 : 0}">
      <a:spcBef><a:spcPts val="400"/></a:spcBef>
      ${buXml}
    </a:pPr>
    <a:r>
      <a:rPr lang="${rtl ? 'ar-EG' : 'en-US'}" sz="${sz}" b="${bold ? 1 : 0}" dirty="0">
        <a:solidFill><a:srgbClr val="${colorHex}"/></a:solidFill>
        <a:latin typeface="Calibri"/>
        <a:cs typeface="Cairo"/>
      </a:rPr>
      <a:t>${escapeXml(text)}</a:t>
    </a:r>
  </a:p>`;
}

function buildSlideXml(slide: RevisionSlide, slideNumber: number, totalSlides: number): string {
  const accent = hexNoHash(slide.themeColor, '2563EB');

  // Build body lines from sections + table rows
  const bodyParagraphs: string[] = [];
  for (const sec of slide.sections) {
    const secTitle = sec.headingAr ? `${sec.heading} — ${sec.headingAr}` : sec.heading;
    bodyParagraphs.push(buildTextParagraphXml(secTitle, 17, accent, true, false, false));
    for (const b of sec.bullets) {
      bodyParagraphs.push(buildTextParagraphXml(b, 14, '1E293B', false, false, true));
    }
  }
  if (slide.table && slide.table.rows.length > 0) {
    bodyParagraphs.push(
      buildTextParagraphXml(slide.table.headers.join('  |  '), 14, accent, true, false, false)
    );
    for (const row of slide.table.rows) {
      bodyParagraphs.push(buildTextParagraphXml(row.join(' — '), 13, '334155', false, false, true));
    }
  }

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
       xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
       xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:bg>
      <p:bgPr>
        <a:solidFill><a:srgbClr val="F8FAFC"/></a:solidFill>
        <a:effectLst/>
      </p:bgPr>
    </p:bg>
    <p:spTree>
      <p:nvGrpSpPr>
        <p:cNvPr id="1" name=""/>
        <p:cNvGrpSpPr/>
        <p:nvPr/>
      </p:nvGrpSpPr>
      <p:grpSpPr>
        <a:xfrm>
          <a:off x="0" y="0"/>
          <a:ext cx="0" cy="0"/>
          <a:chOff x="0" y="0"/>
          <a:chExt cx="0" cy="0"/>
        </a:xfrm>
      </p:grpSpPr>

      <!-- Header Banner -->
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="2" name="HeaderBanner"/>
          <p:cNvSpPr/>
          <p:nvPr/>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="0" y="0"/>
            <a:ext cx="12192000" cy="1320000"/>
          </a:xfrm>
          <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
          <a:solidFill><a:srgbClr val="${accent}"/></a:solidFill>
          <a:ln><a:noFill/></a:ln>
        </p:spPr>
        <p:txBody>
          <a:bodyPr lIns="320000" rIns="320000" tIns="140000" bIns="100000" anchor="ctr"/>
          <a:lstStyle/>
          ${buildTextParagraphXml(`${slide.subtitle || `Unit ${slide.unitNumber} · Lesson ${slide.lessonNumber}`}   (${slideNumber}/${totalSlides})`, 12, 'E0E7FF', true, false, false)}
          ${buildTextParagraphXml(slide.titleEn, 24, 'FFFFFF', true, false, false)}
          ${buildTextParagraphXml(slide.titleAr, 16, 'F8FAFC', true, true, false)}
        </p:txBody>
      </p:sp>

      <!-- Main Content Card -->
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="3" name="ContentBody"/>
          <p:cNvSpPr/>
          <p:nvPr/>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="360000" y="1480000"/>
            <a:ext cx="11472000" cy="4360000"/>
          </a:xfrm>
          <a:prstGeom prst="roundRect"><a:avLst/></a:prstGeom>
          <a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill>
          <a:ln w="12700"><a:solidFill><a:srgbClr val="E2E8F0"/></a:solidFill></a:ln>
        </p:spPr>
        <p:txBody>
          <a:bodyPr wrap="square" lIns="240000" rIns="240000" tIns="160000" bIns="140000"/>
          <a:lstStyle/>
          ${bodyParagraphs.join('\n')}
        </p:txBody>
      </p:sp>

      <!-- Key Takeaway Footer Strip -->
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="4" name="TakeawayBar"/>
          <p:cNvSpPr/>
          <p:nvPr/>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm>
            <a:off x="360000" y="5960000"/>
            <a:ext cx="11472000" cy="720000"/>
          </a:xfrm>
          <a:prstGeom prst="roundRect"><a:avLst/></a:prstGeom>
          <a:solidFill><a:srgbClr val="EFF6FF"/></a:solidFill>
          <a:ln w="12700"><a:solidFill><a:srgbClr val="${accent}"/></a:solidFill></a:ln>
        </p:spPr>
        <p:txBody>
          <a:bodyPr wrap="square" lIns="200000" rIns="200000" tIns="80000" bIns="80000" anchor="ctr"/>
          <a:lstStyle/>
          ${buildTextParagraphXml(`خلاصة الدرس: ${slide.keyTakeawayAr}`, 14, '1E3A8A', true, true, false)}
        </p:txBody>
      </p:sp>
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sld>`;
}

/**
 * Generates a standards-compliant 16:9 PowerPoint (.pptx) file using JSZip and triggers download.
 */
export async function exportRevisionDeckToPptx(fileName: string, slides: RevisionSlide[]): Promise<void> {
  if (!slides.length) return;
  const zip = new JSZip();

  const slideOverrides = slides
    .map(
      (_, i) =>
        `<Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`
    )
    .join('\n  ');

  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
  <Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>
  <Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>
  <Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>
  ${slideOverrides}
</Types>`
  );

  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
</Relationships>`
  );

  const sldIdLst = slides
    .map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 2}"/>`)
    .join('\n    ');

  zip.file(
    'ppt/presentation.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
                xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
                xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>
  <p:sldIdLst>
    ${sldIdLst}
  </p:sldIdLst>
  <p:sldSz cx="12192000" cy="6858000"/>
  <p:notesSz cx="6858000" cy="9144000"/>
</p:presentation>`
  );

  const presRels = [
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>`,
    ...slides.map(
      (_, i) =>
        `<Relationship Id="rId${i + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${i + 1}.xml"/>`
    )
  ].join('\n  ');

  zip.file(
    'ppt/_rels/presentation.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${presRels}
</Relationships>`
  );

  zip.file(
    'ppt/slideMasters/slideMaster1.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
             xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
             xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>
    </p:spTree>
  </p:cSld>
  <p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>
  <p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>
</p:sldMaster>`
  );

  zip.file(
    'ppt/slideMasters/_rels/slideMaster1.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>
</Relationships>`
  );

  zip.file(
    'ppt/slideLayouts/slideLayout1.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
             xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
             xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank" preserve="1">
  <p:cSld name="Blank">
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sldLayout>`
  );

  zip.file(
    'ppt/slideLayouts/_rels/slideLayout1.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>
</Relationships>`
  );

  zip.file(
    'ppt/theme/theme1.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="NagahRevisionTheme">
  <a:themeElements>
    <a:clrScheme name="Nagah">
      <a:dk1><a:srgbClr val="0F172A"/></a:dk1><a:lt1><a:srgbClr val="FFFFFF"/></a:lt1>
      <a:dk2><a:srgbClr val="1E293B"/></a:dk2><a:lt2><a:srgbClr val="F8FAFC"/></a:lt2>
      <a:accent1><a:srgbClr val="2563EB"/></a:accent1><a:accent2><a:srgbClr val="10B981"/></a:accent2>
      <a:accent3><a:srgbClr val="F59E0B"/></a:accent3><a:accent4><a:srgbClr val="7C3AED"/></a:accent4>
      <a:accent5><a:srgbClr val="0284C7"/></a:accent5><a:accent6><a:srgbClr val="E11D48"/></a:accent6>
      <a:hlink><a:srgbClr val="2563EB"/></a:hlink><a:folHlink><a:srgbClr val="7C3AED"/></a:folHlink>
    </a:clrScheme>
    <a:fontScheme name="NagahFonts">
      <a:majorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface="Cairo"/></a:majorFont>
      <a:minorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface="Cairo"/></a:minorFont>
    </a:fontScheme>
    <a:fmtScheme name="NagahFmt">
      <a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst>
      <a:lnStyleLst><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst>
      <a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst>
      <a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst>
    </a:fmtScheme>
  </a:themeElements>
</a:theme>`
  );

  slides.forEach((slide, idx) => {
    const n = idx + 1;
    zip.file(`ppt/slides/slide${n}.xml`, buildSlideXml(slide, n, slides.length));
    zip.file(
      `ppt/slides/_rels/slide${n}.xml.rels`,
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
</Relationships>`
    );
  });

  const blob = await zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName.endsWith('.pptx') ? fileName : `${fileName}.pptx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2500);
}

const ACCENT_PALETTE: Record<string, { header: string; bg: string; border: string; badge: string; text: string }> = {
  indigo: { header: '#3730a3', bg: '#eef2ff', border: '#c7d2fe', badge: '#4f46e5', text: '#312e81' },
  emerald: { header: '#065f46', bg: '#ecfdf5', border: '#a7f3d0', badge: '#059669', text: '#064e3b' },
  amber: { header: '#92400e', bg: '#fffbeb', border: '#fde68a', badge: '#d97706', text: '#78350f' },
  rose: { header: '#9f1239', bg: '#fff1f2', border: '#fecdd3', badge: '#e11d48', text: '#881337' },
  sky: { header: '#075985', bg: '#f0f9ff', border: '#bae6fd', badge: '#0284c7', text: '#0c4a6e' },
  violet: { header: '#5b21b6', bg: '#f5f3ff', border: '#ddd6fe', badge: '#7c3aed', text: '#4c1d95' }
};

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Draws a bullet line with automatic bold colored key-term highlighting before the first colon `:`.
 */
function drawStyledBulletLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  fontSize: number,
  lineHeight: number,
  accentColor: string,
  dryRun = false
): number {
  const clean = String(text || '').trim();
  const colonIdx = clean.indexOf(':');
  const hasLead = colonIdx > 0 && colonIdx <= 42;
  const lead = hasLead ? clean.slice(0, colonIdx + 1) : '';

  ctx.font = `600 ${fontSize}px Plus Jakarta Sans, system-ui, -apple-system, sans-serif`;
  const words = clean.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);

  if (dryRun) {
    return y + lines.length * lineHeight;
  }

  let remainingLeadChars = lead.length;
  let curY = y;
  ctx.textAlign = 'left';
  for (const ln of lines) {
    if (remainingLeadChars > 0) {
      const splitAt = Math.min(ln.length, remainingLeadChars);
      const leadPart = ln.slice(0, splitAt);
      const restPart = ln.slice(splitAt);
      ctx.font = `800 ${fontSize}px Plus Jakarta Sans, system-ui, -apple-system, sans-serif`;
      ctx.fillStyle = accentColor;
      ctx.fillText(leadPart, x, curY);
      const leadW = ctx.measureText(leadPart).width;
      if (restPart) {
        ctx.font = `600 ${fontSize}px Plus Jakarta Sans, system-ui, -apple-system, sans-serif`;
        ctx.fillStyle = '#0f172a';
        ctx.fillText(restPart, x + leadW, curY);
      }
      remainingLeadChars = Math.max(0, remainingLeadChars - splitAt - 1);
    } else {
      ctx.font = `600 ${fontSize}px Plus Jakarta Sans, system-ui, -apple-system, sans-serif`;
      ctx.fillStyle = '#1e293b';
      ctx.fillText(ln, x, curY);
    }
    curY += lineHeight;
  }
  return curY;
}

/**
 * Expands crammed run-on bullets (e.g., "Benefits: a, b, c" or "5 Examples: a · b · c") into clean vertical items.
 */
function expandSmartBullets(bullets: string[]): string[] {
  const out: string[] = [];
  for (const raw of bullets) {
    const text = String(raw || '').trim();
    if (!text) continue;
    if (text.includes(' · ') && text.length > 70) {
      const colonIdx = text.indexOf(':');
      if (colonIdx > 0 && colonIdx < 36) {
        const prefix = text.slice(0, colonIdx + 1).trim();
        const parts = text.slice(colonIdx + 1).split(' · ').map((p) => p.trim()).filter(Boolean);
        if (parts.length >= 3) {
          out.push(prefix);
          parts.forEach((p) => out.push(p));
          continue;
        }
      }
    }
    out.push(text);
  }
  return out;
}

/**
 * Draws a full-height structured section card with auto-scaled typography so there is ZERO empty void.
 */
function drawSectionCard(
  ctx: CanvasRenderingContext2D,
  sec: RevisionSlide['sections'][number],
  x: number,
  y: number,
  w: number,
  h: number,
  themeColor: string
) {
  const pal = ACCENT_PALETTE[sec.accent || 'indigo'] || ACCENT_PALETTE.indigo;

  // Card shell
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 20);
  ctx.fill();
  ctx.stroke();

  // Header ribbon inside card
  const headerH = 54;
  ctx.fillStyle = pal.bg;
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 2, w - 4, headerH, [18, 18, 0, 0]);
  ctx.fill();
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x + 2, y + headerH + 2);
  ctx.lineTo(x + w - 2, y + headerH + 2);
  ctx.stroke();

  // Section English heading (left) + Arabic heading (right)
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = pal.header;
  const headingMaxW = sec.headingAr ? w * 0.62 : w - 40;
  let headFont = 22;
  ctx.font = `900 ${headFont}px Plus Jakarta Sans, system-ui, sans-serif`;
  while (headFont > 15 && ctx.measureText(sec.heading).width > headingMaxW) {
    headFont -= 1;
    ctx.font = `900 ${headFont}px Plus Jakarta Sans, system-ui, sans-serif`;
  }
  ctx.fillText(sec.heading, x + 22, y + headerH / 2 + 2);

  if (sec.headingAr) {
    ctx.textAlign = 'right';
    ctx.fillStyle = pal.text;
    ctx.font = '800 18px Cairo, Tajawal, system-ui, sans-serif';
    ctx.fillText(sec.headingAr, x + w - 22, y + headerH / 2 + 2);
  }

  // Body bullets with dynamic auto-scale to comfortably fill card height!
  const items = expandSmartBullets(sec.bullets);
  const bodyTop = y + headerH + 22;
  const availH = Math.max(80, h - headerH - 36);
  const textX = x + 56;
  const textMaxW = Math.max(140, w - 78);

  let chosenFont = 28;
  let chosenLineH = 38;
  let chosenGap = 20;
  let measuredTotalH = 0;

  for (const candidateFont of [34, 31, 28, 26, 24, 22, 20]) {
    const lh = Math.round(candidateFont * 1.36);
    const gap = Math.round(candidateFont * 0.58);
    let total = 0;
    for (const item of items) {
      const endY = drawStyledBulletLines(ctx, item, textX, 0, textMaxW, candidateFont, lh, pal.badge || themeColor, true);
      total += Math.max(lh, endY) + gap;
    }
    total = Math.max(0, total - gap);
    chosenFont = candidateFont;
    chosenLineH = lh;
    chosenGap = gap;
    measuredTotalH = total;
    if (total <= availH) break;
  }

  // Distribute extra vertical breathing room gently so card looks full & balanced (never jammed at top!)
  const extraSpace = Math.max(0, availH - measuredTotalH);
  const distributedGap = items.length > 1
    ? chosenGap + Math.min(34, Math.floor((extraSpace * 0.6) / (items.length - 1)))
    : chosenGap;
  const startOffset = items.length === 1 ? Math.min(48, Math.floor(extraSpace * 0.35)) : Math.min(28, Math.floor(extraSpace * 0.18));

  ctx.textBaseline = 'alphabetic';
  let curY = bodyTop + startOffset + chosenFont;

  items.forEach((item, idx) => {
    if (curY > y + h - 10) return;
    // Numbered circular badge
    const badgeR = Math.max(12, Math.min(15, Math.round(chosenFont * 0.62)));
    const badgeCx = x + 30;
    const badgeCy = curY - Math.round(chosenFont * 0.32);

    ctx.fillStyle = pal.badge || themeColor;
    ctx.beginPath();
    ctx.arc(badgeCx, badgeCy, badgeR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.max(12, Math.round(badgeR * 1.05))}px Plus Jakarta Sans, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(idx + 1), badgeCx, badgeCy + 1);
    ctx.textBaseline = 'alphabetic';

    const nextY = drawStyledBulletLines(ctx, item, textX, curY, textMaxW, chosenFont, chosenLineH, pal.header, false);
    curY = nextY + distributedGap;
  });

  ctx.restore();
}

/**
 * Draws a crisp Vector Circular Hub-and-Spoke Infographic inside the given bounding box.
 */
function drawRadialHubInfographic(
  ctx: CanvasRenderingContext2D,
  hub: NonNullable<RevisionSlide['radialHub']>,
  x: number,
  y: number,
  w: number,
  h: number,
  themeColor: string
) {
  ctx.save();
  // Clean soft container
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 22);
  ctx.fill();
  ctx.stroke();

  // Subtle top label ribbon
  if (hub.centerAr) {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, w - 4, 44, [20, 20, 0, 0]);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = themeColor || '#2563eb';
    ctx.font = '900 20px Cairo, Tajawal, system-ui, sans-serif';
    ctx.fillText(hub.centerAr, x + w / 2, y + 24);
  }

  const stageTop = hub.centerAr ? y + 48 : y + 12;
  const stageH = h - (stageTop - y) - 12;
  const cx = x + w / 2;
  const cy = stageTop + stageH / 2;

  const nodes = hub.nodes || [];
  const count = Math.max(1, nodes.length);
  const hubR = count >= 7 ? 74 : 84;
  const orbitRx = Math.min(w * 0.34, 215);
  const orbitRy = Math.min(stageH * 0.365, 205);

  // Decorative dashed orbit circle
  ctx.save();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  ctx.ellipse(cx, cy, orbitRx * 0.78, orbitRy * 0.78, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  const nodeW = count >= 7 ? 176 : count >= 6 ? 186 : 204;
  const nodeH = count >= 7 ? 56 : 68;
  const fallbackColors = ['#2563eb', '#059669', '#d97706', '#7c3aed', '#e11d48', '#0284c7', '#ea580c', '#16a34a'];

  // Spokes first (behind center & nodes)
  nodes.forEach((node, i) => {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / count;
    const nx = cx + Math.cos(angle) * orbitRx;
    const ny = cy + Math.sin(angle) * orbitRy;
    const col = node.color || fallbackColors[i % fallbackColors.length];
    ctx.strokeStyle = `${col}88`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(nx, ny);
    ctx.stroke();
  });

  // Central Hub Circle
  const grad = ctx.createLinearGradient(cx - hubR, cy - hubR, cx + hubR, cy + hubR);
  grad.addColorStop(0, themeColor || '#2563eb');
  grad.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, hubR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.stroke();

  // Center Hub Text
  const hubLines = String(hub.centerEn || '').split('\n').filter(Boolean);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const hubFont = hubLines.length >= 3 ? 16 : 19;
  const hubLH = hubFont + 5;
  ctx.font = `900 ${hubFont}px Plus Jakarta Sans, system-ui, sans-serif`;
  hubLines.forEach((ln, li) => {
    const ly = cy + (li - (hubLines.length - 1) / 2) * hubLH;
    ctx.fillText(ln, cx, ly);
  });

  // Satellite Nodes arranged cleanly in a circle
  nodes.forEach((node, i) => {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / count;
    let nx = cx + Math.cos(angle) * orbitRx;
    let ny = cy + Math.sin(angle) * orbitRy;
    // Clamp inside container bounds so zero clipping!
    nx = Math.max(x + nodeW / 2 + 12, Math.min(x + w - nodeW / 2 - 12, nx));
    ny = Math.max(stageTop + nodeH / 2 + 6, Math.min(y + h - nodeH / 2 - 10, ny));

    const col = node.color || fallbackColors[i % fallbackColors.length];
    const rx = nx - nodeW / 2;
    const ry = ny - nodeH / 2;

    // Soft node card
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(rx, ry, nodeW, nodeH, 16);
    ctx.fill();
    ctx.stroke();

    // Colored number pill circle on left edge
    const numR = 14;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(rx + 20, ny, numR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 13px Plus Jakarta Sans, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(i + 1), rx + 20, ny + 1);

    // Node Title + Optional Subtitle
    ctx.textAlign = 'left';
    const textLeft = rx + 40;
    const maxTxtW = nodeW - 48;
    const titleFont = node.subtitle ? 18 : 19;
    ctx.font = `900 ${titleFont}px Plus Jakarta Sans, system-ui, sans-serif`;
    ctx.fillStyle = '#0f172a';
    const titleLines = wrapLines(ctx, node.title, maxTxtW).slice(0, 2);

    if (node.subtitle) {
      ctx.fillText(titleLines[0] || node.title, textLeft, ny - 11);
      ctx.font = '700 15px Plus Jakarta Sans, system-ui, sans-serif';
      ctx.fillStyle = '#334155';
      const subLines = wrapLines(ctx, node.subtitle, maxTxtW).slice(0, 1);
      ctx.fillText(subLines[0] || node.subtitle, textLeft, ny + 13);
    } else if (titleLines.length === 2) {
      ctx.fillText(titleLines[0], textLeft, ny - 10);
      ctx.fillText(titleLines[1], textLeft, ny + 12);
    } else {
      ctx.fillText(titleLines[0] || node.title, textLeft, ny + 1);
    }
  });

  ctx.restore();
}

/**
 * Single-Source-of-Truth 16:9 Vector Canvas Renderer used IDENTICALLY on BOTH
 * the Trainer's Interactive Stage AND the Broadcast Image pushed to Students!
 * Guarantees 100% identical layout and pixel-exact Pen/Highlighter/Laser alignment.
 */
export function drawRevisionSlideToCanvas(
  ctx: CanvasRenderingContext2D,
  slide: RevisionSlide,
  width = 1440,
  height = 810,
  slideIndex?: number,
  totalSlides?: number
): void {
  const theme = slide.themeColor || '#2563eb';
  ctx.save();

  // 1. Crisp bright off-white studio background
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, width, height);

  // 2. Crisp Gradient Header Banner (0 .. 104px)
  const headerH = 104;
  const hGrad = ctx.createLinearGradient(0, 0, width, 0);
  hGrad.addColorStop(0, theme);
  hGrad.addColorStop(1, '#1d4ed8');
  ctx.fillStyle = hGrad;
  ctx.fillRect(0, 0, width, headerH);

  // Subtitle (top-left)
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = '800 17px Plus Jakarta Sans, system-ui, sans-serif';
  ctx.fillText(
    (slide.subtitle || `Unit ${slide.unitNumber} · Lesson ${slide.lessonNumber}`).toUpperCase(),
    36,
    34
  );

  // Main English Title (left)
  ctx.fillStyle = '#ffffff';
  let titleSize = 42;
  ctx.font = `900 ${titleSize}px Plus Jakarta Sans, system-ui, sans-serif`;
  while (titleSize > 28 && ctx.measureText(slide.titleEn).width > width * 0.62) {
    titleSize -= 2;
    ctx.font = `900 ${titleSize}px Plus Jakarta Sans, system-ui, sans-serif`;
  }
  ctx.fillText(slide.titleEn, 36, 82);

  // Slide Index Pill + Arabic Title (right)
  ctx.textAlign = 'right';
  if (typeof slideIndex === 'number' && typeof totalSlides === 'number' && totalSlides > 0) {
    const pillText = `${slideIndex + 1} / ${totalSlides}`;
    ctx.font = '900 18px Plus Jakarta Sans, system-ui, sans-serif';
    const pw = ctx.measureText(pillText).width + 28;
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.roundRect(width - 36 - pw, 12, pw, 30, 15);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pillText, width - 36 - pw / 2, 27);
  }
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#f8fafc';
  let arSize = 30;
  ctx.font = `900 ${arSize}px Cairo, Tajawal, system-ui, sans-serif`;
  while (arSize > 20 && ctx.measureText(slide.titleAr).width > width * 0.36) {
    arSize -= 1;
    ctx.font = `900 ${arSize}px Cairo, Tajawal, system-ui, sans-serif`;
  }
  ctx.fillText(slide.titleAr, width - 36, 84);

  // 3. Main Content Area (118 .. 728px -> 610px FULL HEIGHT!)
  const padX = 28;
  const contentTop = headerH + 16;
  const footerH = 62;
  const footerTop = height - footerH - 14;
  const contentH = footerTop - contentTop - 14;
  const contentW = width - padX * 2;

  if (slide.radialHub && slide.radialHub.nodes?.length) {
    // INFOGRAPHIC SPLIT MODE: Structured Cards (Left 50%) + Circular Hub-and-Spoke Diagram (Right 48.5%)
    const gap = 20;
    const leftW = Math.round(contentW * 0.50);
    const rightW = contentW - leftW - gap;
    const leftX = padX;
    const rightX = padX + leftW + gap;

    const secs = slide.sections || [];
    if (secs.length >= 2) {
      // Split left column vertically proportionally by bullet count
      const weights = secs.map((s) => Math.max(2, s.bullets.length));
      const totalW = weights.reduce((a, b) => a + b, 0);
      const vGap = 16;
      const availV = contentH - vGap * (secs.length - 1);
      let cy = contentTop;
      secs.forEach((sec, idx) => {
        const sh =
          idx === secs.length - 1
            ? contentTop + contentH - cy
            : Math.round((availV * weights[idx]) / totalW);
        drawSectionCard(ctx, sec, leftX, cy, leftW, sh, theme);
        cy += sh + vGap;
      });
    } else if (secs.length === 1) {
      drawSectionCard(ctx, secs[0], leftX, contentTop, leftW, contentH, theme);
    }

    drawRadialHubInfographic(ctx, slide.radialHub, rightX, contentTop, rightW, contentH, theme);
  } else if (slide.table && slide.table.rows.length > 0) {
    // FULL-HEIGHT TABLE MODE (+ optional sleek top intro strip)
    let tableTop = contentTop;
    if (slide.sections.length > 0) {
      const introH = Math.min(265, Math.max(175, slide.sections[0].bullets.length * 56 + 76));
      drawSectionCard(ctx, slide.sections[0], padX, contentTop, contentW, introH, theme);
      tableTop = contentTop + introH + 16;
    }

    const tableH = Math.max(240, contentTop + contentH - tableTop);
    const colCount = Math.max(1, slide.table.headers.length);
    const colWidths =
      colCount === 2
        ? [Math.round(contentW * 0.34), contentW - Math.round(contentW * 0.34)]
        : Array.from({ length: colCount }, () => Math.floor(contentW / colCount));

    // Rounded table frame
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(padX, tableTop, contentW, tableH, 18);
    ctx.clip();

    const rowCount = slide.table.rows.length;
    const thH = Math.min(60, Math.max(46, Math.floor(tableH / (rowCount + 1.2))));
    const rowH = Math.floor((tableH - thH) / rowCount);

    // Table Header
    ctx.fillStyle = theme;
    ctx.fillRect(padX, tableTop, contentW, thH);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 24px Plus Jakarta Sans, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    let hx = padX;
    slide.table.headers.forEach((h, ci) => {
      ctx.fillText(h, hx + 22, tableTop + thH / 2);
      hx += colWidths[ci];
    });

    // Table Data Rows
    const cellFont = rowH >= 74 ? 26 : rowH >= 58 ? 23 : 20;
    slide.table.rows.forEach((row, ri) => {
      const ry = tableTop + thH + ri * rowH;
      ctx.fillStyle = ri % 2 === 0 ? '#f8fafc' : '#ffffff';
      ctx.fillRect(padX, ry, contentW, rowH);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(padX, ry);
      ctx.lineTo(padX + contentW, ry);
      ctx.stroke();

      let cx = padX;
      row.forEach((cell, ci) => {
        ctx.fillStyle = ci === 0 ? theme : '#0f172a';
        ctx.font = `${ci === 0 ? '900' : '600'} ${cellFont}px Plus Jakarta Sans, system-ui, sans-serif`;
        const lines = wrapLines(ctx, cell, colWidths[ci] - 40).slice(0, 2);
        const lh = cellFont + 5;
        lines.forEach((ln, li) => {
          const ly = ry + rowH / 2 + (li - (lines.length - 1) / 2) * lh;
          ctx.fillText(ln, cx + 22, ly);
        });
        cx += colWidths[ci];
      });
    });

    ctx.restore();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(padX, tableTop, contentW, tableH, 18);
    ctx.stroke();
  } else {
    // FULL-HEIGHT BALANCED 2-COLUMN OR 1-COLUMN STRUCTURED CARDS
    const secs = slide.sections || [];
    if (secs.length >= 2) {
      const gap = 22;
      const colW = Math.floor((contentW - gap) / 2);
      if (secs.length === 2) {
        drawSectionCard(ctx, secs[0], padX, contentTop, colW, contentH, theme);
        drawSectionCard(ctx, secs[1], padX + colW + gap, contentTop, contentW - colW - gap, contentH, theme);
      } else {
        const rows = Math.ceil(secs.length / 2);
        const rowH = Math.floor((contentH - gap * (rows - 1)) / rows);
        secs.forEach((sec, idx) => {
          const r = Math.floor(idx / 2);
          const c = idx % 2;
          const isLastOdd = idx === secs.length - 1 && secs.length % 2 === 1;
          const cardW = isLastOdd ? contentW : colW;
          drawSectionCard(ctx, sec, padX + c * (colW + gap), contentTop + r * (rowH + gap), cardW, rowH, theme);
        });
      }
    } else if (secs.length === 1) {
      drawSectionCard(ctx, secs[0], padX, contentTop, contentW, contentH, theme);
    }
  }

  // 4. Crisp High-Contrast Arabic Key Takeaway Strip (Bottom)
  ctx.fillStyle = '#fffbeb';
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(padX, footerTop, contentW, footerH, 16);
  ctx.fill();
  ctx.stroke();

  const takeawayText = `الخلاصة: ${slide.keyTakeawayAr}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#78350f';
  let tkFont = 27;
  ctx.font = `900 ${tkFont}px Cairo, Tajawal, system-ui, sans-serif`;
  while (tkFont > 19 && ctx.measureText(takeawayText).width > contentW - 56) {
    tkFont -= 1;
    ctx.font = `900 ${tkFont}px Cairo, Tajawal, system-ui, sans-serif`;
  }
  ctx.fillText(takeawayText, padX + contentW - 24, footerTop + footerH / 2 + 1);

  ctx.restore();
}

/**
 * Renders a RevisionSlide into a crisp 16:9 JPEG data URL (100% pixel-identical to Trainer Stage + Annotations).
 */
export function renderRevisionSlideToDataUrl(
  slide: RevisionSlide,
  width = 1440,
  height = 810,
  annotationCanvas?: HTMLCanvasElement | null,
  slideIndex?: number,
  totalSlides?: number,
  laserCanvas?: HTMLCanvasElement | null,
  options?: { broadcastScale?: number; quality?: number }
): string {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  drawRevisionSlideToCanvas(ctx, slide, width, height, slideIndex, totalSlides);

  // Composite trainer whiteboard annotations at 1:1 exact coordinates
  if (annotationCanvas && annotationCanvas.width > 0 && annotationCanvas.height > 0) {
    ctx.drawImage(annotationCanvas, 0, 0, width, height);
  }

  // Composite transient glowing Smart Laser ink at 1:1 exact coordinates
  if (laserCanvas && laserCanvas.width > 0 && laserCanvas.height > 0) {
    ctx.drawImage(laserCanvas, 0, 0, width, height);
  }

  const quality = typeof options?.quality === 'number' ? options.quality : 0.88;
  const scale = typeof options?.broadcastScale === 'number' && options.broadcastScale > 0 && options.broadcastScale < 1
    ? options.broadcastScale
    : 1;

  if (scale < 1) {
    const out = document.createElement('canvas');
    out.width = Math.max(640, Math.round(width * scale));
    out.height = Math.max(360, Math.round(height * scale));
    const outCtx = out.getContext('2d');
    if (outCtx) {
      outCtx.imageSmoothingEnabled = true;
      outCtx.imageSmoothingQuality = 'high';
      outCtx.drawImage(canvas, 0, 0, out.width, out.height);
      return out.toDataURL('image/jpeg', quality);
    }
  }

  return canvas.toDataURL('image/jpeg', quality);
}
