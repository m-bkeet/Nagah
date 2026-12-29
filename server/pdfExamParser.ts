import type { ExtractedExamData, ExtractedQuestion } from './gemini';

let pdfjsLibPromise: Promise<any> | null = null;

async function getPdfJs() {
  if (!pdfjsLibPromise) {
    pdfjsLibPromise = import('pdfjs-dist/legacy/build/pdf.mjs');
  }
  return pdfjsLibPromise;
}

/**
 * Extracts readable lines from a PDF Buffer while preserving visual line breaks and page order.
 */
export async function extractTextFromPdfBuffer(pdfBuffer: Buffer): Promise<{
  fullText: string;
  pageCount: number;
  lines: string[];
}> {
  const pdfjs = await getPdfJs();
  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(pdfBuffer),
    verbosity: 0,
    isEvalSupported: false,
    useSystemFonts: true
  });

  try {
    const doc = await loadingTask.promise;
    const pageCount = doc.numPages || 0;
    const allLines: string[] = [];

    for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
      const page = await doc.getPage(pageNum);
      const content = await page.getTextContent();
      const items = (content.items || []) as Array<{
        str: string;
        transform?: number[];
        hasEOL?: boolean;
      }>;

      // Group items into horizontal rows by Y coordinate (within ~4.5pt tolerance)
      interface RowBucket {
        y: number;
        chunks: Array<{ x: number; text: string }>;
      }
      const rows: RowBucket[] = [];

      for (const item of items) {
        const str = (item.str || '').replace(/\u0000/g, '');
        if (!str.trim() && !item.hasEOL) continue;

        const x = Array.isArray(item.transform) ? item.transform[4] : 0;
        const y = Array.isArray(item.transform) ? item.transform[5] : 0;

        let bucket = rows.find((r) => Math.abs(r.y - y) <= 4.5);
        if (!bucket) {
          bucket = { y, chunks: [] };
          rows.push(bucket);
        }
        if (str.trim()) {
          bucket.chunks.push({ x, text: str });
        }
      }

      // Sort top-to-bottom (higher Y first in PDF coordinates)
      rows.sort((a, b) => b.y - a.y);

      for (const row of rows) {
        if (row.chunks.length === 0) continue;
        // Check if line contains predominantly Arabic to sort RTL vs LTR safely
        const combinedSample = row.chunks.map((c) => c.text).join(' ');
        const hasArabic = /[\u0600-\u06FF]/.test(combinedSample);
        const hasStrongLatin = /[a-zA-Z]{3,}/.test(combinedSample);

        if (hasArabic && !hasStrongLatin) {
          row.chunks.sort((a, b) => b.x - a.x);
        } else {
          row.chunks.sort((a, b) => a.x - b.x);
        }

        const line = row.chunks
          .map((c) => c.text.trim())
          .filter(Boolean)
          .join(' ')
          .replace(/\s{2,}/g, ' ')
          .trim();

        if (line) {
          allLines.push(line);
        }
      }
    }

    return {
      fullText: allLines.join('\n'),
      pageCount,
      lines: allLines
    };
  } finally {
    await loadingTask.destroy().catch(() => {});
  }
}

type SectionType = 'true_false' | 'mcq' | 'fill_blanks' | 'short_answer' | 'answer_key' | 'unknown';

function detectSectionHeader(line: string): SectionType | null {
  const clean = line.trim();
  const lower = clean.toLowerCase();

  // Answer key headers
  if (
    /^(model\s*answers?|answer\s*key|answers\s*:?|key\s*answers?|نموذج\s*الإجاب[ةه]|الإجابات\s*(النموذجية)?)/i.test(clean) &&
    clean.length < 75
  ) {
    return 'answer_key';
  }

  // Individual numbered questions like "6. Explain why..." or "7. Define LAN" should NOT be treated as section headers
  // unless they contain explicit section-heading directives.
  const startsWithBareNumber = /^\s*\d{1,3}\s*[.):\-–]\s+/.test(clean);

  // Must look like a section heading (or explicit instruction line, e.g. Question 1: Put True or False)
  const looksLikeHeading =
    clean.length < 150 &&
    (/^(question|sec|section|part|i|ii|iii|iv|v|first|second|third|fourth|fifth)\b/i.test(clean) ||
      /^(?:أولا[ً]?|أولاً|ثانيا[ً]?|ثانياً|ثالثا[ً]?|ثالثاً|رابعا[ً]?|رابعاً|خامسا[ً]?|خامساً|السؤال|س\s*\d+)(?:\s|[:.):\-–]|$)/i.test(clean) ||
      /^Q\s*\d+\s*[.):\-–]/i.test(clean) ||
      /^[a-e]\s*[.):\-]\s*(put|mark|write|read|choose|select|circle|pick|complete|fill|answer|true)/i.test(clean) ||
      /^(put|mark|write|read|choose|select|circle|pick|complete|fill|answer|أكمل|اكمل|اختر|ضع\s*علامة|أجب\s*(عن|على))/i.test(clean) ||
      (startsWithBareNumber &&
        /(true\s*(&|and|or|\/)\s*false|multiple\s*choice|choose\s*(the\s*)?(correct|right)|complete\s*(the\s*)?following|fill\s*in\s*(the\s*)?blanks?|answer\s*(the\s*)?following|صح\s*(أم|أو|و)\s*خطأ|اختر\s*الإجابة|أكمل\s*العبارات|أجب\s*(عن|على)\s*الأسئلة)/i.test(
          lower
        )));

  if (!looksLikeHeading && !/(true\s*(&|and|or|\/)\s*false|multiple\s*choice|fill\s*in\s*(the\s*)?blanks|صح\s*(أم|أو|و)\s*خطأ)/i.test(lower)) {
    return null;
  }

  if (
    /(true\s*(&|and|or|\/)\s*false|put\s*\(?\s*(✓|✔|√|t|true)\s*\)?\s*(or|\/)?\s*\(?\s*(✗|✘|×|x|f|false)\s*\)?|mark\s+t\s+or\s+f|صح\s*(أم|أو|و)\s*خطأ|صواب\s*(أم|أو|و)\s*خطأ|علامة\s*\(?\s*صح|ضع\s*علامة)/i.test(
      lower
    )
  ) {
    return 'true_false';
  }

  if (
    /(choose\s*(the\s*)?(correct|right)|multiple\s*choice|circle\s*(the\s*)?correct|select\s*(the\s*)?correct|mcq|اختر\s*(الإجابة|الاجابة|الصواب))/i.test(
      lower
    ) &&
    !/from\s+the\s+(box|brackets|list|words)|من\s*بين\s*القوسين|من\s*الكلمات/i.test(lower)
  ) {
    return 'mcq';
  }

  if (
    /(complete(\s+the\s+following)?|fill\s*in\s*(the\s*)?blanks?|use\s+words\s+from\s+the\s+box|choose\s+from\s+the\s+(box|brackets|list)|أكمل(\s*العبارات|\s*الجمل|\s*ما\s*يلي)?|اكمل)/i.test(
      lower
    )
  ) {
    return 'fill_blanks';
  }

  if (
    /(answer\s*(the\s*following)?|short\s*answer|essay|أجب\s*(عن|على)\s*(الأسئلة|ما\s*يلي)|سؤال\s*مقالي|أسئلة\s*مقالية)/i.test(lower) ||
    (!startsWithBareNumber && /(explain|why\s+do|what\s+is\s+meant|give\s+reason|write\s+(a\s+)?(short|brief)|compare|define|علل|ما\s*المقصود|بم\s*تفسر|اذكر|قارن)/i.test(lower))
  ) {
    return 'short_answer';
  }

  return null;
}

function splitInlineMcqOptions(text: string): { stem: string; options: string[]; inlineAnswer?: string } | null {
  // Match patterns like: a) opt1 b) opt2 c) opt3 d) opt4  OR  A. opt1 B. opt2 ...  OR  (a) ... (b) ...
  const optRegex = /(?:^|\s)(\(?([a-dA-D]|[أبجد])\s*[).:\-])\s+/g;
  const matches: Array<{ index: number; label: string; fullMatchLen: number }> = [];
  let m: RegExpExecArray | null;
  while ((m = optRegex.exec(text)) !== null) {
    matches.push({
      index: m.index,
      label: (m[2] || '').toLowerCase(),
      fullMatchLen: m[0].length
    });
  }

  // Require >= 2 distinct option markers (prevents false match on regular prose)
  const distinctLabels = new Set(matches.map((item) => item.label));
  if (matches.length >= 2 && distinctLabels.size >= 2) {
    const firstOptStart = matches[0].index;
    const stem = text.slice(0, firstOptStart).trim();
    const options: string[] = [];
    for (let i = 0; i < matches.length; i++) {
      const start = matches[i].index + matches[i].fullMatchLen;
      const end = i + 1 < matches.length ? matches[i + 1].index : text.length;
      const opt = text.slice(start, end).trim().replace(/^[\-:]+/, '').trim();
      if (opt) options.push(opt);
    }
    if (options.length >= 2) {
      return { stem, options };
    }
  }
  return null;
}

function cleanQuestionPrefix(line: string): { num?: number; text: string } {
  const m = line.match(/^\s*(?:Q|S|س)?\s*(\d{1,3})\s*[.):\-–]\s*(.+)$/i) || line.match(/^\s*\((\d{1,3})\)\s*(.+)$/);
  if (m) {
    return { num: Number(m[1]), text: m[2].trim() };
  }
  const bulletMatch = line.match(/^\s*[•\-–*▪●]\s+(.+)$/);
  if (bulletMatch) {
    return { text: bulletMatch[1].trim() };
  }
  return { text: line.trim() };
}

function isStandaloneOptionLine(line: string): { label: string; text: string } | null {
  const m = line.match(/^\s*\(?([a-dA-D]|[أبجد])\s*[).:\-–]\s*(.+)$/);
  if (m) {
    return { label: m[1].toLowerCase(), text: m[2].trim() };
  }
  return null;
}

function detectLanguageFromText(text: string): 'ar' | 'en' {
  const arabicChars = (text.match(/[\u0600-\u06FF]/g) || []).length;
  const latinChars = (text.match(/[a-zA-Z]/g) || []).length;
  return latinChars > arabicChars * 1.1 ? 'en' : 'ar';
}

function normalizeAnswerHint(raw: string, lang: 'ar' | 'en', qType: ExtractedQuestion['questionType']): string {
  const clean = raw.trim();
  if (qType === 'true_false') {
    if (/^(t|true|✓|✔|√|ص|صح|صواب)$/i.test(clean)) {
      return lang === 'en' ? 'True' : 'صح';
    }
    if (/^(f|false|✗|✘|×|x|خ|خطأ|غلط)$/i.test(clean)) {
      return lang === 'en' ? 'False' : 'خطأ';
    }
  }
  return clean;
}

function matchAnswerToMcqOption(rawAnswer: string, options: string[]): string | null {
  if (!rawAnswer || !Array.isArray(options) || options.length === 0) return null;
  const trimmed = rawAnswer.trim().replace(/[،,;]+$/, '').trim();
  if (!trimmed) return null;

  // 1. Exact match
  if (options.includes(trimmed)) return trimmed;

  // 2. Case-insensitive / trailing-period-insensitive match
  const normalizedTarget = trimmed.replace(/\.+$/, '').toLowerCase();
  const ciMatch = options.find((opt) => opt.trim().replace(/\.+$/, '').toLowerCase() === normalizedTarget);
  if (ciMatch) return ciMatch;

  // 3. Option letter reference: "c", "(c)", "c)", "c. <h1>"
  const idxMap: Record<string, number> = { a: 0, b: 1, c: 2, d: 3, أ: 0, ب: 1, ج: 2, د: 3 };
  const letterPrefix = trimmed.match(/^\(?([a-dA-D]|[أبجد])\)?\s*(?:[).:\-–]\s*(.*))?$/);
  if (letterPrefix) {
    const letterIdx = idxMap[letterPrefix[1].toLowerCase()];
    const remainder = (letterPrefix[2] || '').trim();
    if (remainder) {
      const remainderMatch = options.find((opt) => opt.trim().toLowerCase() === remainder.toLowerCase());
      if (remainderMatch) return remainderMatch;
    }
    if (letterIdx !== undefined && options[letterIdx]) {
      return options[letterIdx];
    }
  }

  return null;
}

/**
 * Parses extracted exam text (from PDF or pasted text) into structured interactive questions
 * covering True & False, Multiple Choice (Choose), Complete (Fill in blanks), and Essay/Answer.
 */
export function parseExamTextIntoQuestions(rawText: string, options?: {
  courseName?: string;
  targetLanguage?: 'auto' | 'ar' | 'en';
}): ExtractedExamData | null {
  const normalized = (rawText || '')
    .replace(/\r\n/g, '\n')
    .replace(/\u200f|\u200e/g, '')
    .trim();

  if (normalized.length < 15) return null;

  const rawLines = normalized
    .split('\n')
    .map((l) => l.replace(/\s{2,}/g, ' ').trim())
    .filter(Boolean);

  if (rawLines.length === 0) return null;

  const detectedLang: 'ar' | 'en' =
    options?.targetLanguage === 'en'
      ? 'en'
      : options?.targetLanguage === 'ar'
      ? 'ar'
      : detectLanguageFromText(normalized);

  let examTitle = '';
  let currentSection: SectionType = 'unknown';
  let currentWordBank: string[] = [];
  const allCollectedWordBank: string[] = [];
  const extractedQuestions: ExtractedQuestion[] = [];
  const answerKeyMap = new Map<number, string>();
  let globalQCounter = 0;

  const pushQuestion = (q: ExtractedQuestion) => {
    // Normalize blanks
    if (q.questionType === 'fill_blanks') {
      q.questionText = q.questionText.replace(/\.{3,}|_{2,}/g, '_____');
      if ((!q.options || q.options.length === 0) && currentWordBank.length > 0) {
        q.options = [...currentWordBank];
      }
      if (!q.correctAnswer && q.options && q.options.length > 0) {
        q.correctAnswer = q.options[0];
      }
    }

    if (q.questionType === 'true_false') {
      q.options = detectedLang === 'en' ? ['True', 'False'] : ['صح', 'خطأ'];
      if (!q.correctAnswer || !q.options.includes(q.correctAnswer)) {
        q.correctAnswer = q.options[0];
      }
    }

    if (q.questionType === 'mcq' && Array.isArray(q.options) && q.options.length > 0) {
      const matchedOpt = matchAnswerToMcqOption(q.correctAnswer, q.options);
      q.correctAnswer = matchedOpt || q.options[0];
    }

    if (!q.correctAnswer) {
      q.correctAnswer =
        q.questionType === 'true_false'
          ? detectedLang === 'en'
            ? 'True'
            : 'صح'
          : q.questionType === 'short_answer'
          ? detectedLang === 'en'
            ? 'Model answer reviewed by instructor'
            : 'إجابة مقالية تقبل التصحيح النموذجي من المدرب'
          : '—';
    }

    extractedQuestions.push(q);
  };

  let pendingQuestion: ExtractedQuestion | null = null;

  const flushPending = () => {
    if (!pendingQuestion) return;
    // Refine type if section was unknown
    if (currentSection === 'unknown' || pendingQuestion.questionType === 'short_answer') {
      if (pendingQuestion.options && pendingQuestion.options.length >= 2) {
        pendingQuestion.questionType = 'mcq';
      } else if (/(\.{3,}|_{2,}|\[?\s*\.{2,}\s*\]?)/.test(pendingQuestion.questionText)) {
        pendingQuestion.questionType = 'fill_blanks';
      } else if (/\(\s*(✓|✔|✗|✘|t\s*\/\s*f|true\s*\/\s*false|صح\s*\/\s*خطأ)?\s*\)\s*$/i.test(pendingQuestion.questionText)) {
        pendingQuestion.questionType = 'true_false';
      }
    }
    pushQuestion(pendingQuestion);
    pendingQuestion = null;
  };

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i];

    // Capture title from top lines before first section/question
    if (i < 4 && !examTitle && currentSection === 'unknown' && !/^\d+[.)\-]/.test(line) && !detectSectionHeader(line)) {
      if (line.length >= 5 && line.length <= 110 && !/^(name|date|grade|class|time|marks|الاسم|التاريخ|الصف|الدرجة)/i.test(line)) {
        examTitle = line;
        continue;
      }
    }

    // Ignore metadata headers like Name: ____ Date: ____ Time: ____
    if (/^(name|student\s*name|date|class|grade|time|score|total\s*marks|الاسم|اسم\s*الطالب|الفصل|التاريخ|الزمن|الدرجة)\s*[:\-_.]*$/i.test(line)) {
      continue;
    }

    // Check section transition
    const detectedSec = detectSectionHeader(line);
    if (detectedSec) {
      flushPending();
      currentSection = detectedSec;
      if (detectedSec !== 'fill_blanks') {
        currentWordBank = [];
      }
      // Check if word bank is appended directly on the section header line inside parentheses/brackets or after last colon
      if (detectedSec === 'fill_blanks') {
        const bracketed = line.match(/\(([^)]{4,})\)|\[([^\]]{4,})\]/);
        const afterColon = !bracketed ? line.match(/.*:\s*([^:]{4,})$/) : null;
        const candidate = (bracketed?.[1] || bracketed?.[2] || afterColon?.[1] || '').trim();
        if (candidate) {
          const words = candidate.split(/[\-–,،/|•;\t]+|\s{2,}/).map((w) => w.trim()).filter((w) => w.length > 0 && w.length < 40);
          if (words.length >= 2) {
            currentWordBank = words;
            allCollectedWordBank.push(...words);
          }
        }
      }
      continue;
    }

    // If inside Answer Key section, collect answer mappings accurately without breaking digits/HTML tags (e.g. 3. <h1>, 5. 2FA)
    if (currentSection === 'answer_key') {
      const ansPairs = line.matchAll(/(?:^|\s)(?:Q|S|س)?(\d{1,3})\s*[.):\-–]\s*(.+?)(?=\s+(?:Q|S|س)?\d{1,3}\s*[.):\-–]|$)/gi);
      let matchedAny = false;
      for (const m of ansPairs) {
        matchedAny = true;
        const val = m[2].trim().replace(/[،,;]+$/, '').trim();
        if (val) {
          answerKeyMap.set(Number(m[1]), val);
        }
      }
      if (matchedAny) continue;
    }

    // Detect standalone Word Bank line right inside fill_blanks section: ( word1 - word2 - word3 ) or Word Bank: ...
    if (
      (currentSection === 'fill_blanks' || /^(?:word\s*(?:bank|box)|words|use\s+words?\s+from\s+the\s+box|الكلمات|بنك\s*الكلمات)\s*[:\-]/i.test(line)) &&
      (/^\s*[\(\[]([^)\]]{4,})[\)\]]\s*$/.test(line) ||
        /^(?:word\s*(?:bank|box)|words|use\s+words?\s+from\s+the\s+box|الكلمات|بنك\s*الكلمات)\s*[:\-]\s*(.+)$/i.test(line) ||
        (currentSection === 'fill_blanks' && currentWordBank.length === 0 && !/(\.{3,}|_{2,})/.test(line) && !/^\d+[.)\-]/.test(line) && /[\-–,،/|•;\t]/.test(line)))
    ) {
      const inner = line
        .replace(/^(?:word\s*(?:bank|box)|words|use\s+words?\s+from\s+the\s+box|الكلمات|بنك\s*الكلمات)\s*[:\-]\s*/i, '')
        .replace(/^[\s(\[]+|[\s)\]]+$/g, '');
      const words = inner.split(/[\-–,،/|•;\t]+|\s{2,}/).map((w) => w.trim()).filter((w) => w.length > 0 && w.length < 40 && !/^(complete|fill|choose|read|answer)/i.test(w));
      if (words.length >= 2) {
        currentWordBank = words;
        allCollectedWordBank.push(...words);
        // Backfill any already-parsed fill_blanks questions in this section that didn't receive options yet
        for (const eq of extractedQuestions) {
          if (eq.questionType === 'fill_blanks' && (!eq.options || eq.options.length === 0)) {
            eq.options = [...words];
          }
        }
        continue;
      }
    }

    // Check inline multi-option line FIRST (e.g. "a) <p> b) <h6> c) <h1> d) <a>" or "3. Question? a) x b) y c) z")
    const lineInlineMcq = splitInlineMcqOptions(line);
    if (lineInlineMcq && !lineInlineMcq.stem && pendingQuestion) {
      if (!pendingQuestion.options) pendingQuestion.options = [];
      pendingQuestion.options.push(...lineInlineMcq.options);
      pendingQuestion.questionType = 'mcq';
      continue;
    }

    // Check standalone single-option line (a) ... b) ... etc.) belonging to previous question
    const optLine = isStandaloneOptionLine(line);
    if (optLine && pendingQuestion) {
      if (!pendingQuestion.options) pendingQuestion.options = [];
      pendingQuestion.options.push(optLine.text);
      if (pendingQuestion.questionType === 'short_answer' || currentSection === 'unknown') {
        pendingQuestion.questionType = 'mcq';
      }
      continue;
    }

    // Check if line starts a new numbered/bulleted item OR looks like an individual question in a known section
    const { num, text } = cleanQuestionPrefix(line);
    const hasExplicitNumber = num !== undefined || /^\s*[•\-–*▪●]\s+/.test(line);

    // Inline answer extraction like "(Answer: True)" or "(True)" or "[✓]" or "Ans: ..."
    let inlineHint = '';
    let cleanBody = text;
    const inlineAnsMatch =
      cleanBody.match(/[\(\[]\s*(?:ans(?:wer)?\s*[:\-]?\s*)?(true|false|✓|✔|✗|✘|صح|خطأ)\s*[\)\]]\s*$/i) ||
      cleanBody.match(/(?:\bans(?:wer)?|\bالإجابة|(?:^|\s)الإجابة)\s*[:\-]\s*(.+)$/i);
    if (inlineAnsMatch) {
      inlineHint = inlineAnsMatch[1].trim();
      cleanBody = cleanBody.slice(0, inlineAnsMatch.index).trim();
    }

    // Check if question stem AND options are both on the same line
    const inlineMcq = splitInlineMcqOptions(cleanBody);
    if (inlineMcq) {
      flushPending();
      globalQCounter++;
      const qNum = num || globalQCounter;
      const qType: ExtractedQuestion['questionType'] = 'mcq';
      pendingQuestion = {
        questionNumber: qNum,
        questionType: qType,
        questionText: inlineMcq.stem || cleanBody,
        options: inlineMcq.options,
        correctAnswer: normalizeAnswerHint(inlineHint, detectedLang, qType),
        marks: 2
      };
      continue;
    }

    // If this is a continuation of a pending question (no explicit number, not a section header, short or wrapped line)
    const startsWithQuestionWord =
      /^(what|why|how|when|where|which|who|define|explain|write|compare|mention|list|is|are|do|does|can)\b/i.test(line) ||
      /^(?:ما|ماذا|لماذا|كيف|اذكر|علل|اشرح|قارن|عرف|هل)(?:\s|$)/i.test(line);
    const endsSentenceLikeItem =
      line.endsWith('?') ||
      line.endsWith('؟') ||
      /\(\s*\)\s*$/.test(line) ||
      /\.{3,}|_{2,}/.test(line);

    if (
      !hasExplicitNumber &&
      pendingQuestion &&
      !startsWithQuestionWord &&
      !(currentSection !== 'unknown' && (endsSentenceLikeItem || pendingQuestion.questionText.endsWith('?') || pendingQuestion.questionText.endsWith('؟') || pendingQuestion.questionText.endsWith('.')))
    ) {
      // Append continuation line to current question
      pendingQuestion.questionText = `${pendingQuestion.questionText} ${cleanBody}`.trim();
      if (inlineHint && !pendingQuestion.correctAnswer) {
        pendingQuestion.correctAnswer = normalizeAnswerHint(inlineHint, detectedLang, pendingQuestion.questionType);
      }
      continue;
    }

    // Skip single noisy tokens / page numbers ("Page 1", "1 / 2")
    if (/^(page\s*\d+(\s*of\s*\d+)?|\d+\s*\/\s*\d+|صفحة\s*\d+)$/i.test(line)) {
      continue;
    }

    // Start a brand-new question item
    if (hasExplicitNumber || currentSection !== 'unknown' || startsWithQuestionWord || endsSentenceLikeItem) {
      flushPending();
      globalQCounter++;
      const qNum = num || globalQCounter;

      let inferredType: ExtractedQuestion['questionType'] =
        currentSection !== 'unknown' && currentSection !== 'answer_key'
          ? currentSection
          : /(\.{3,}|_{2,})/.test(cleanBody)
          ? 'fill_blanks'
          : /\(\s*(✓|✔|✗|✘|t|f|true|false|صح|خطأ)?\s*\)\s*$/i.test(cleanBody)
          ? 'true_false'
          : 'short_answer';

      // Clean leading/trailing empty T/F brackets "(   )" from stem cleanly
      const cleanedStem = cleanBody
        .replace(/^\s*\(\s*\)\s*/, '')
        .replace(/\s*\(\s*\)\s*$/, '')
        .trim();
      if (!cleanedStem || cleanedStem.length < 3) continue;

      pendingQuestion = {
        questionNumber: qNum,
        questionType: inferredType,
        questionText: cleanedStem,
        options: inferredType === 'true_false' ? (detectedLang === 'en' ? ['True', 'False'] : ['صح', 'خطأ']) : [],
        correctAnswer: inlineHint ? normalizeAnswerHint(inlineHint, detectedLang, inferredType) : '',
        marks: inferredType === 'short_answer' ? 4 : 2
      };
    }
  }

  flushPending();

  if (extractedQuestions.length === 0) return null;

  // Apply collected answer key hints if present
  if (answerKeyMap.size > 0) {
    extractedQuestions.forEach((q, idx) => {
      const mapped = answerKeyMap.get(q.questionNumber || idx + 1) || answerKeyMap.get(idx + 1);
      if (mapped) {
        q.correctAnswer = normalizeAnswerHint(mapped, detectedLang, q.questionType);
        if (q.questionType === 'mcq' && q.options && q.options.length > 0) {
          const matchedOpt = matchAnswerToMcqOption(q.correctAnswer, q.options);
          if (matchedOpt) {
            q.correctAnswer = matchedOpt;
          }
        }
      }
    });
  }

  const totalMarks = extractedQuestions.reduce((sum, q) => sum + (Number(q.marks) || 2), 0);
  const passingMarks = Math.max(1, Math.round(totalMarks * 0.6));

  const defaultTitle =
    examTitle ||
    (detectedLang === 'en'
      ? `Interactive Exam${options?.courseName ? ` - ${options.courseName}` : ''}`
      : `اختبار تفاعلي${options?.courseName ? ` - ${options.courseName}` : ''}`);

  const uniqueWordBank = Array.from(new Set(allCollectedWordBank.map(w => w.trim()).filter(Boolean)));
  if (uniqueWordBank.length > 0) {
    extractedQuestions.forEach(q => {
      if (q.questionType === 'fill_blanks' && (!q.options || q.options.length === 0)) {
        q.options = [...uniqueWordBank];
      }
    });
  }

  return {
    title: defaultTitle,
    subject: options?.courseName || (detectedLang === 'en' ? 'ICT / Languages' : 'المادة التدريبية'),
    language: detectedLang,
    suggestedDurationMinutes: Math.max(15, Math.min(60, extractedQuestions.length * 2)),
    totalMarks,
    passingMarks,
    questions: extractedQuestions,
    ...(uniqueWordBank.length > 0 ? { wordBank: uniqueWordBank } : {}),
    summary:
      detectedLang === 'en'
        ? `Extracted ${extractedQuestions.length} interactive questions directly from the uploaded PDF.`
        : `تم استخراج ${extractedQuestions.length} سؤالاً بنجاح من ملف PDF المرفق.`
  } as any;
}
