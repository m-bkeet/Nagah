import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface ExtractedPdfPage {
  pageNumber: number;
  text: string;
}

export interface ExtractedPdfResult {
  totalPages: number;
  startPage: number;
  endPage: number;
  pages: ExtractedPdfPage[];
  combinedText: string;
  detectedHeadings: string[];
}

export async function extractPdfPagesFromBuffer(
  buffer: ArrayBuffer,
  options?: {
    startPage?: number;
    endPage?: number;
    maxPages?: number;
  }
): Promise<ExtractedPdfResult> {
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
  const pdfDoc = await loadingTask.promise;
  const totalPages = pdfDoc.numPages;

  const start = Math.max(1, Math.min(totalPages, options?.startPage || 1));
  const rawEnd = options?.endPage ? Math.min(totalPages, options.endPage) : totalPages;
  const maxSpan = options?.maxPages || 35;
  const end = Math.max(start, Math.min(rawEnd, start + maxSpan - 1));

  const pages: ExtractedPdfPage[] = [];
  const headingSet = new Set<string>();

  for (let pageNum = start; pageNum <= end; pageNum++) {
    const page = await pdfDoc.getPage(pageNum);
    const textContent = await page.getTextContent();
    const lines: string[] = [];
    let currentLine = '';

    for (const item of textContent.items as any[]) {
      const str = typeof item.str === 'string' ? item.str : '';
      if (!str) continue;
      currentLine += (currentLine && !currentLine.endsWith(' ') && !str.startsWith(' ') ? ' ' : '') + str;
      if (item.hasEOL) {
        const cleaned = currentLine.replace(/\s+/g, ' ').trim();
        if (cleaned) lines.push(cleaned);
        currentLine = '';
      }
    }
    if (currentLine.trim()) {
      lines.push(currentLine.replace(/\s+/g, ' ').trim());
    }

    for (const line of lines) {
      if (
        /^(Lesson|Unit|Chapter|Module|الدرس|الوحدة|الفصل)\s*[\d١-٩]/i.test(line) &&
        line.length < 110
      ) {
        headingSet.add(line);
      }
    }

    pages.push({
      pageNumber: pageNum,
      text: lines.join('\n')
    });
  }

  const combinedText = pages
    .map(p => `--- [صفحة ${p.pageNumber}] ---\n${p.text}`)
    .join('\n\n');

  return {
    totalPages,
    startPage: start,
    endPage: end,
    pages,
    combinedText,
    detectedHeadings: Array.from(headingSet)
  };
}

export async function renderPdfPageAsDataUrl(
  buffer: ArrayBuffer,
  pageNumber: number = 1,
  scale: number = 1.4
): Promise<string> {
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
  const pdfDoc = await loadingTask.promise;
  const targetPage = Math.max(1, Math.min(pdfDoc.numPages, pageNumber));
  const page = await pdfDoc.getPage(targetPage);
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  await page.render({ canvasContext: ctx, viewport, canvas } as any).promise;
  return canvas.toDataURL('image/jpeg', 0.88);
}
