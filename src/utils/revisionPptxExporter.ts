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

/**
 * Wraps text on an HTML5 canvas cleanly and returns the new Y coordinate.
 */
function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): number {
  const words = text.split(' ');
  let line = '';
  let curY = y;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, curY);
      line = words[i];
      curY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, curY);
    curY += lineHeight;
  }
  return curY;
}

/**
 * Renders a RevisionSlide into a crisp 16:9 JPEG data URL (ready for instant live broadcasting
 * or importing into LabPresentationStudio with Whiteboard drawing).
 */
export function renderRevisionSlideToDataUrl(
  slide: RevisionSlide,
  width = 1280,
  height = 720,
  annotationCanvas?: HTMLCanvasElement | null
): string {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Clean light canvas background
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, width, height);

  // Header band
  ctx.fillStyle = slide.themeColor || '#2563eb';
  ctx.fillRect(0, 0, width, 134);

  // Subtitle + Unit badge
  ctx.textAlign = 'left';
  ctx.fillStyle = '#e0e7ff';
  ctx.font = 'bold 18px system-ui, -apple-system, sans-serif';
  ctx.fillText(slide.subtitle || `Unit ${slide.unitNumber} · Lesson ${slide.lessonNumber}`, 44, 38);

  // English Title
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 32px system-ui, -apple-system, sans-serif';
  ctx.fillText(slide.titleEn, 44, 80);

  // Arabic Title (right aligned)
  ctx.textAlign = 'right';
  ctx.fillStyle = '#f1f5f9';
  ctx.font = 'bold 24px Cairo, Tajawal, system-ui, sans-serif';
  ctx.fillText(slide.titleAr, width - 44, 114);

  // Main Card
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(36, 152, width - 72, height - 246, 18);
  ctx.fill();
  ctx.stroke();

  // Body Sections
  let y = 192;
  ctx.textAlign = 'left';
  for (const sec of slide.sections) {
    ctx.fillStyle = slide.themeColor || '#2563eb';
    ctx.font = '800 22px system-ui, sans-serif';
    ctx.fillText(sec.heading, 64, y);
    if (sec.headingAr) {
      ctx.textAlign = 'right';
      ctx.font = '700 18px Cairo, system-ui, sans-serif';
      ctx.fillText(sec.headingAr, width - 64, y);
      ctx.textAlign = 'left';
    }
    y += 30;
    ctx.fillStyle = '#1e293b';
    ctx.font = '600 19px system-ui, sans-serif';
    for (const b of sec.bullets) {
      y = drawWrappedText(ctx, `•  ${b}`, 74, y, width - 148, 26);
      y += 4;
    }
    y += 10;
  }

  // Optional Table
  if (slide.table && slide.table.rows.length > 0 && y < height - 150) {
    const colCount = slide.table.headers.length;
    const tableW = width - 128;
    const colW = tableW / Math.max(1, colCount);
    const rowH = Math.min(38, Math.floor((height - 108 - y) / (slide.table.rows.length + 1)));

    // Header row
    ctx.fillStyle = slide.themeColor || '#2563eb';
    ctx.fillRect(64, y - 16, tableW, rowH);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 16px system-ui, sans-serif';
    slide.table.headers.forEach((h, ci) => {
      ctx.fillText(h, 74 + ci * colW, y + rowH - 26);
    });
    y += rowH - 16;

    // Data rows
    slide.table.rows.forEach((row, ri) => {
      ctx.fillStyle = ri % 2 === 0 ? '#f8fafc' : '#ffffff';
      ctx.fillRect(64, y, tableW, rowH);
      ctx.strokeStyle = '#e2e8f0';
      ctx.strokeRect(64, y, tableW, rowH);
      ctx.fillStyle = '#0f172a';
      ctx.font = '600 15px system-ui, sans-serif';
      row.forEach((cell, ci) => {
        const clipped = cell.length > 56 ? `${cell.slice(0, 53)}...` : cell;
        ctx.fillText(clipped, 74 + ci * colW, y + rowH - 12);
      });
      y += rowH;
    });
  }

  // Takeaway Footer
  ctx.fillStyle = '#eff6ff';
  ctx.strokeStyle = slide.themeColor || '#2563eb';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(36, height - 76, width - 72, 56, 14);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'right';
  ctx.fillStyle = '#1e3a8a';
  ctx.font = 'bold 20px Cairo, Tajawal, system-ui, sans-serif';
  ctx.fillText(`💡 خلاصة الدرس: ${slide.keyTakeawayAr}`, width - 58, height - 41);

  // Merge whiteboard annotations if supplied
  if (annotationCanvas && annotationCanvas.width > 0 && annotationCanvas.height > 0) {
    ctx.drawImage(annotationCanvas, 0, 0, width, height);
  }

  return canvas.toDataURL('image/jpeg', 0.84);
}
