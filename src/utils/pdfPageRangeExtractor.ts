import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

if (typeof window !== 'undefined' && pdfjsLib.GlobalWorkerOptions) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
}

export interface PdfPageRangeExtraction {
  totalPages: number;
  pageFrom: number;
  pageTo: number;
  extractedText: string;
  pageImages: string[];
  hadSparseText: boolean;
}

async function sourceToUint8Array(source: Blob | File | string): Promise<Uint8Array> {
  if (typeof source === 'string') {
    const clean = source.replace(/^data:[^;]+;base64,/, '').trim();
    const binary = atob(clean);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }
  const buf = await source.arrayBuffer();
  return new Uint8Array(buf);
}

/**
 * Extracts text (and compressed JPEG page captures if pages are scanned/sparse)
 * ONLY for the user-specified page range [pageFrom .. pageTo] in the browser,
 * saving massive bandwidth & AI tokens instead of uploading a 150-page PDF.
 */
export async function extractPdfPageRange(
  source: Blob | File | string,
  requestedFrom: number,
  requestedTo: number,
  options?: { maxImages?: number }
): Promise<PdfPageRangeExtraction> {
  const bytes = await sourceToUint8Array(source);
  const loadingTask = pdfjsLib.getDocument({ data: bytes });
  const pdf = await loadingTask.promise;
  const totalPages = pdf.numPages || 1;

  const pageFrom = Math.max(1, Math.min(totalPages, Math.floor(Number(requestedFrom) || 1)));
  const pageTo = Math.max(pageFrom, Math.min(totalPages, Math.floor(Number(requestedTo) || pageFrom)));
  const maxImages = options?.maxImages ?? 5;

  const pageTextChunks: string[] = [];
  const pageImages: string[] = [];
  let sparseCount = 0;

  for (let pageNum = pageFrom; pageNum <= pageTo; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const rawItems = (content.items || [])
      .map((it: any) => (typeof it?.str === 'string' ? it.str : ''))
      .filter(Boolean);
    const pageText = rawItems.join(' ').replace(/\s+/g, ' ').trim();

    if (pageText.length > 0) {
      pageTextChunks.push(`[صفحة ${pageNum}]\n${pageText}`);
    }

    // If a page has sparse text (< 45 chars), render compressed JPEG for Gemini Vision
    if (pageText.length < 45 && pageImages.length < maxImages) {
      sparseCount++;
      try {
        const viewport = page.getViewport({ scale: 1.4 });
        const canvas = document.createElement('canvas');
        canvas.width = Math.min(1280, Math.round(viewport.width));
        canvas.height = Math.round((viewport.height / viewport.width) * canvas.width);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const renderViewport = page.getViewport({
            scale: canvas.width / viewport.width * 1.4
          });
          await page.render({ canvasContext: ctx, viewport: renderViewport, canvas } as any).promise;
          const jpegUrl = canvas.toDataURL('image/jpeg', 0.78);
          pageImages.push(jpegUrl);
        }
      } catch {
        // Skip image render if canvas fails in constrained env
      }
    }
  }

  return {
    totalPages,
    pageFrom,
    pageTo,
    extractedText: pageTextChunks.join('\n\n'),
    pageImages,
    hadSparseText: sparseCount > 0
  };
}
