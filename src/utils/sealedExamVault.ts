/**
 * Sealed Exam Vault & Instant Offline Answer-Key Grading
 *
 * Isomorphic (Node.js + Browser) helper:
 *  - Seals authoritative answer keys, keywords, explanations, and Arabic translations
 *    using an XOR stream + Base64 envelope (`sealed:v1:...`) so student clients carry
 *    encrypted answer payloads without exposing plaintext answers in visible DOM/state.
 *  - Caches complete exam bundles (questions, translations, wordBank, sealedAnswerBundle)
 *    in IndexedDB (`NagahExamBundleDB`) + compact localStorage fallback for zero-latency offline use.
 *  - Grades submitted student answers locally in <50ms via `evaluateAnswerByKeywords` and
 *    produces the full `answerReview` + `behavioralReport` immediately before async server sync.
 */

import { evaluateAnswerByKeywords } from './examAnswerEvaluator';
import {
  normBilingualStemKey,
  cleanRedundantExplanation,
  lookupPrebakedBilingual
} from '../data/prebakedBilingualExams';

export interface SealedAnswerEntry {
  id: string;
  questionType?: string;
  questionText?: string;
  questionTextAr?: string;
  questionTextEn?: string;
  correctAnswer: string;
  correctAnswerAr?: string;
  correctAnswerEn?: string;
  originalOptions?: string[];
  originalOptionsAr?: string[];
  originalOptionsEn?: string[];
  keywords?: string[];
  underlinedWord?: string;
  underlinedWordAr?: string;
  marks?: number;
  explanation?: string;
  questionTranslationAr?: string;
}

export interface OfflineExamBundleRecord {
  examId: string;
  exam: any;
  questions: any[];
  savedAt: string;
}

export interface OfflineExamDraftRecord {
  draftKey: string;
  examId: string;
  studentCode?: string;
  studentName?: string;
  answers: Record<string, string>;
  timeLeftSeconds: number;
  currentIndex: number;
  examViewMode?: 'paper' | 'step';
  examLang?: 'ar' | 'en';
  startTime: number;
  savedAt: number;
}

const BUNDLE_IDB_NAME = 'NagahExamBundleDB';
const BUNDLE_IDB_VERSION = 2;
const BUNDLE_STORE = 'bundles';
const DRAFT_STORE = 'drafts';
const LS_BUNDLE_INDEX_KEY = 'nagah_offline_exam_bundles_idx_v1';
const LS_BUNDLE_PREFIX = 'nagah_offline_exam_bundle_';

let bundleDbPromise: Promise<IDBDatabase | null> | null = null;

function isBrowserEnv(): boolean {
  return typeof window !== 'undefined';
}

function encodeBase64Bytes(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

function decodeBase64Bytes(b64: string): Uint8Array {
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(b64, 'base64'));
  }
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function hashSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) || 0x9e3779b9;
}

function xorTransformWithSeed(data: Uint8Array, seedKey: string): Uint8Array {
  let state = hashSeed(seedKey);
  const out = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i++) {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    const maskByte = (state >>> ((i & 3) * 8)) & 0xff;
    out[i] = data[i] ^ maskByte;
  }
  return out;
}

export function generateSealedSeed(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function resolveLetterOrIndexToOptionText(rawKey: string, options?: any[]): string {
  const key = String(rawKey ?? '').trim();
  if (!key || !Array.isArray(options) || options.length === 0) return key;
  const compact = key.replace(/[().:\-\s]/g, '').toLowerCase();
  const letterMap: Record<string, number> = {
    a: 0, b: 1, c: 2, d: 3, e: 4, f: 5,
    'أ': 0, 'ا': 0, 'ب': 1, 'ج': 2, 'د': 3, 'ه': 4, 'هـ': 4, 'و': 5
  };
  if (compact in letterMap && letterMap[compact] < options.length) {
    const resolved = String(options[letterMap[compact]] ?? '').trim();
    if (resolved) return resolved;
  }
  if (/^\d+$/.test(compact)) {
    const num = Number(compact);
    const literalMatch = options.find((o) => String(o ?? '').trim() === compact);
    if (!literalMatch) {
      if (num >= 0 && num < options.length) {
        const resolved = String(options[num] ?? '').trim();
        if (resolved) return resolved;
      } else if (num >= 1 && num <= options.length) {
        const resolved = String(options[num - 1] ?? '').trim();
        if (resolved) return resolved;
      }
    }
  }
  return key;
}

function extractBestAnswerKey(q: any): string {
  const opts = Array.isArray(q?.options) ? q.options : [];
  const candidates = [
    q?.correctAnswer,
    q?.modelAnswer,
    q?.answer,
    q?.correctOption,
    q?.expectedAnswer
  ];
  for (const c of candidates) {
    const s = String(c ?? '').trim();
    if (s) {
      return resolveLetterOrIndexToOptionText(s, opts);
    }
  }
  const rawIdx = q?.correctAnswerIndex ?? q?.correctIndex ?? q?.answerIndex;
  if (rawIdx !== undefined && rawIdx !== null && String(rawIdx).trim() !== '' && opts.length > 0) {
    const n = Number(rawIdx);
    if (Number.isInteger(n) && n >= 0 && n < opts.length) {
      const resolved = String(opts[n] ?? '').trim();
      if (resolved) return resolved;
    }
  }
  return '';
}

export function sealExamAnswerKeys(
  examId: string,
  sealedSeed: string,
  questions: any[]
): string {
  if (!examId || !sealedSeed || !Array.isArray(questions) || questions.length === 0) {
    return '';
  }
  const entries: SealedAnswerEntry[] = questions.slice(0, 120).map((q: any, idx: number) => {
    const opts = Array.isArray(q?.options) ? q.options.map((o: any) => String(o ?? '').trim()).filter(Boolean) : [];
    const optsAr = Array.isArray(q?.optionsAr) ? q.optionsAr.map((o: any) => String(o ?? '').trim()).filter(Boolean) : [];
    const optsEn = Array.isArray(q?.optionsEn) ? q.optionsEn.map((o: any) => String(o ?? '').trim()).filter(Boolean) : [];
    const bestKey = extractBestAnswerKey(q);
    let caAr = String(q?.correctAnswerAr || '').trim();
    let caEn = String(q?.correctAnswerEn || '').trim();
    if ((!caAr || !caEn) && opts.length > 0 && bestKey) {
      const bLow = bestKey.toLowerCase();
      const hitIdx = opts.findIndex((o) => o.toLowerCase() === bLow);
      if (hitIdx >= 0) {
        if (!caAr && optsAr[hitIdx]) caAr = optsAr[hitIdx];
        if (!caEn && optsEn[hitIdx]) caEn = optsEn[hitIdx];
      }
    }
    return {
      id: String(q?.id || `q-${idx + 1}`),
      questionType: q?.questionType || 'mcq',
      ...(q?.questionText ? { questionText: String(q.questionText).slice(0, 260) } : {}),
      ...(q?.questionTextAr ? { questionTextAr: String(q.questionTextAr).slice(0, 260) } : {}),
      ...(q?.questionTextEn ? { questionTextEn: String(q.questionTextEn).slice(0, 260) } : {}),
      correctAnswer: bestKey,
      ...(caAr ? { correctAnswerAr: caAr } : {}),
      ...(caEn ? { correctAnswerEn: caEn } : {}),
      ...(opts.length > 0 ? { originalOptions: opts } : {}),
      ...(optsAr.length > 0 ? { originalOptionsAr: optsAr } : {}),
      ...(optsEn.length > 0 ? { originalOptionsEn: optsEn } : {}),
      ...(Array.isArray(q?.keywords) && q.keywords.length > 0 ? { keywords: q.keywords.map((k: any) => String(k)) } : {}),
      ...(q?.underlinedWord ? { underlinedWord: String(q.underlinedWord) } : {}),
      ...(q?.underlinedWordAr ? { underlinedWordAr: String(q.underlinedWordAr) } : {}),
      marks: Number(q?.marks) || 10,
      ...(q?.explanation ? { explanation: String(q.explanation).slice(0, 900) } : {}),
      ...(q?.questionTranslationAr ? { questionTranslationAr: String(q.questionTranslationAr).slice(0, 900) } : {})
    };
  });
  const hasAnyKey = entries.some(
    (e) =>
      e.correctAnswer.length > 0 ||
      Boolean(e.correctAnswerAr) ||
      Boolean(e.correctAnswerEn) ||
      (e.keywords && e.keywords.length > 0)
  );
  if (!hasAnyKey) return '';

  const jsonBytes = new TextEncoder().encode(JSON.stringify(entries));
  const seedKey = `${String(examId)}::${String(sealedSeed)}::nagah-seal-v1`;
  const cipher = xorTransformWithSeed(jsonBytes, seedKey);
  return `sealed:v1:${encodeBase64Bytes(cipher)}`;
}

export function unsealExamAnswerKeys(
  examId: string,
  sealedSeed: string,
  sealedPayload?: string
): SealedAnswerEntry[] {
  if (!examId || !sealedSeed || !sealedPayload || !String(sealedPayload).startsWith('sealed:v1:')) {
    return [];
  }
  try {
    const b64 = String(sealedPayload).slice('sealed:v1:'.length);
    const cipher = decodeBase64Bytes(b64);
    const seedKey = `${String(examId)}::${String(sealedSeed)}::nagah-seal-v1`;
    const plainBytes = xorTransformWithSeed(cipher, seedKey);
    const parsed = JSON.parse(new TextDecoder().decode(plainBytes));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function openBundleDb(): Promise<IDBDatabase | null> {
  if (!isBrowserEnv() || typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  if (bundleDbPromise) return bundleDbPromise;
  bundleDbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(BUNDLE_IDB_NAME, BUNDLE_IDB_VERSION);
      req.onupgradeneeded = () => {
        try {
          const db = req.result;
          if (!db.objectStoreNames.contains(BUNDLE_STORE)) {
            db.createObjectStore(BUNDLE_STORE);
          }
          if (!db.objectStoreNames.contains(DRAFT_STORE)) {
            db.createObjectStore(DRAFT_STORE);
          }
        } catch {}
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return bundleDbPromise;
}

export async function saveOfflineExamDraft(record: OfflineExamDraftRecord): Promise<void> {
  if (!isBrowserEnv() || !record?.draftKey) return;
  try {
    const serialized = JSON.stringify(record);
    try { sessionStorage.setItem(record.draftKey, serialized); } catch {}
    try { localStorage.setItem(record.draftKey, serialized); } catch {}
    if (record.examId) {
      const latestKey = `nagah_exam_draft_latest_${record.examId}`;
      try { localStorage.setItem(latestKey, serialized); } catch {}
    }
  } catch {}
  const db = await openBundleDb();
  if (db && db.objectStoreNames.contains(DRAFT_STORE)) {
    try {
      await new Promise<void>((resolve) => {
        const tx = db.transaction(DRAFT_STORE, 'readwrite');
        const store = tx.objectStore(DRAFT_STORE);
        store.put(record, record.draftKey);
        if (record.examId) {
          store.put(record, `nagah_exam_draft_latest_${record.examId}`);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch {}
  }
}

export async function getOfflineExamDraft(
  draftKey: string,
  examId?: string
): Promise<OfflineExamDraftRecord | null> {
  if (!isBrowserEnv()) return null;
  const candidateKeys = [
    draftKey,
    examId ? `nagah_exam_draft_latest_${examId}` : ''
  ].filter(Boolean);

  for (const key of candidateKeys) {
    try {
      const raw = sessionStorage.getItem(key) || localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw) as OfflineExamDraftRecord;
        if (parsed && parsed.answers && typeof parsed.answers === 'object') {
          return parsed;
        }
      }
    } catch {}
  }

  const db = await openBundleDb();
  if (db && db.objectStoreNames.contains(DRAFT_STORE)) {
    for (const key of candidateKeys) {
      try {
        const hit = await new Promise<OfflineExamDraftRecord | null>((resolve) => {
          const tx = db.transaction(DRAFT_STORE, 'readonly');
          const store = tx.objectStore(DRAFT_STORE);
          const req = store.get(key);
          req.onsuccess = () => resolve((req.result as OfflineExamDraftRecord) || null);
          req.onerror = () => resolve(null);
        });
        if (hit && hit.answers && typeof hit.answers === 'object') return hit;
      } catch {}
    }
  }
  return null;
}

export async function clearOfflineExamDraft(draftKey: string, examId?: string): Promise<void> {
  if (!isBrowserEnv()) return;
  const candidateKeys = [
    draftKey,
    examId ? `nagah_exam_draft_latest_${examId}` : ''
  ].filter(Boolean);
  for (const key of candidateKeys) {
    try { sessionStorage.removeItem(key); } catch {}
    try { localStorage.removeItem(key); } catch {}
  }
  const db = await openBundleDb();
  if (db && db.objectStoreNames.contains(DRAFT_STORE)) {
    try {
      await new Promise<void>((resolve) => {
        const tx = db.transaction(DRAFT_STORE, 'readwrite');
        const store = tx.objectStore(DRAFT_STORE);
        candidateKeys.forEach((k) => store.delete(k));
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch {}
  }
}

export async function saveOfflineExamBundle(exam: any, questions: any[]): Promise<void> {
  if (!isBrowserEnv() || !exam || !exam.id) return;
  const examId = String(exam.id).trim();
  if (!examId) return;

  // Merge sealed bundle cleanly if existing record has one and incoming omits it
  let existing: OfflineExamBundleRecord | null = null;
  try {
    existing = await getOfflineExamBundle(examId);
  } catch {}

  const mergedExam = {
    ...(existing?.exam || {}),
    ...exam,
    sealedAnswerBundle: exam.sealedAnswerBundle || existing?.exam?.sealedAnswerBundle,
    sealedSeed: exam.sealedSeed || existing?.exam?.sealedSeed
  };

  // Also ensure cached questions preserve questionTranslationAr without exposing plaintext keys
  const existingQMap = new Map<string, any>();
  if (Array.isArray(existing?.questions)) {
    existing.questions.forEach((eq: any) => {
      if (eq?.id) existingQMap.set(String(eq.id), eq);
    });
  }

  const cleanQuestions = (Array.isArray(questions) && questions.length > 0 ? questions : existing?.questions || []).map(
    (q: any, idx: number) => {
      const qid = String(q?.id || `q-${idx + 1}`);
      const prev = existingQMap.get(qid);
      const { correctAnswer: _ca, modelAnswer: _ma, expectedAnswer: _ea, answer: _a, keywords: _kw, ...safePrompt } = q || {};
      return {
        ...safePrompt,
        id: qid,
        questionTranslationAr: q?.questionTranslationAr || prev?.questionTranslationAr || undefined
      };
    }
  );

  // If the caller supplied plaintext answer keys on `questions` and no sealed bundle yet, seal them automatically!
  if (!mergedExam.sealedAnswerBundle && Array.isArray(questions) && questions.some((q) => Boolean(extractBestAnswerKey(q)))) {
    const seed = mergedExam.sealedSeed || generateSealedSeed();
    const sealed = sealExamAnswerKeys(examId, seed, questions);
    if (sealed) {
      mergedExam.sealedSeed = seed;
      mergedExam.sealedAnswerBundle = sealed;
    }
  }

  const record: OfflineExamBundleRecord = {
    examId,
    exam: mergedExam,
    questions: cleanQuestions,
    savedAt: new Date().toISOString()
  };

  const keysToIndex = Array.from(
    new Set(
      [examId, exam.examCode, exam.pin, exam.shortCode]
        .map((k) => String(k || '').trim())
        .filter(Boolean)
    )
  );

  const db = await openBundleDb();
  if (db) {
    try {
      await new Promise<void>((resolve) => {
        const tx = db.transaction(BUNDLE_STORE, 'readwrite');
        const store = tx.objectStore(BUNDLE_STORE);
        keysToIndex.forEach((k) => store.put(record, k));
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch {}
  }

  try {
    localStorage.setItem(`${LS_BUNDLE_PREFIX}${examId}`, JSON.stringify(record));
    const rawIdx = localStorage.getItem(LS_BUNDLE_INDEX_KEY);
    const idxList: string[] = rawIdx ? JSON.parse(rawIdx) : [];
    const nextIdx = [examId, ...(Array.isArray(idxList) ? idxList.filter((id) => id !== examId) : [])].slice(0, 25);
    const evicted = (Array.isArray(idxList) ? idxList : []).slice(25);
    evicted.forEach((oldId) => {
      try {
        localStorage.removeItem(`${LS_BUNDLE_PREFIX}${oldId}`);
      } catch {}
    });
    localStorage.setItem(LS_BUNDLE_INDEX_KEY, JSON.stringify(nextIdx));
  } catch {}
}

export async function getOfflineExamBundle(examId: string): Promise<OfflineExamBundleRecord | null> {
  if (!isBrowserEnv() || !examId) return null;
  const cleanId = String(examId).trim();
  const db = await openBundleDb();
  if (db) {
    try {
      const hit = await new Promise<OfflineExamBundleRecord | null>((resolve) => {
        const tx = db.transaction(BUNDLE_STORE, 'readonly');
        const store = tx.objectStore(BUNDLE_STORE);
        const req = store.get(cleanId);
        req.onsuccess = () => resolve((req.result as OfflineExamBundleRecord) || null);
        req.onerror = () => resolve(null);
      });
      if (hit && hit.exam) return hit;
    } catch {}
  }

  try {
    const raw = localStorage.getItem(`${LS_BUNDLE_PREFIX}${cleanId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as OfflineExamBundleRecord;
      if (parsed && parsed.exam) return parsed;
    }
  } catch {}
  return null;
}

const PRECACHE_SESSION_KEY = 'nagah_revision_bundles_precached_v1';

export async function precacheAllRevisionExamBundles(
  packs: any[],
  buildPayloadFn: (model: any, ctx: { courseId: string; branchId?: string }) => { exam: any; questions: any[] }
): Promise<number> {
  if (!isBrowserEnv() || !Array.isArray(packs) || packs.length === 0) return 0;
  try {
    if (sessionStorage.getItem(PRECACHE_SESSION_KEY) === '1') return 0;
  } catch {}

  let cachedCount = 0;
  try {
    for (const pack of packs) {
      if (!pack || !Array.isArray(pack.models)) continue;
      const safeGrade = String(pack.gradeKey || 'gen').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
      for (const model of pack.models) {
        const detId = `rev-${safeGrade}-model-${Number(model.modelNumber) || 1}`;
        const built = buildPayloadFn(model, {
          courseId: `course-${safeGrade}`,
          branchId: 'branch-1'
        });
        const fullQuestions = (built.questions || []).map((q: any, idx: number) => ({
          ...q,
          id: `${detId}-q-${idx + 1}`,
          examId: detId
        }));
        const sealedSeed = generateSealedSeed();
        const sealedAnswerBundle = sealExamAnswerKeys(detId, sealedSeed, fullQuestions);
        await saveOfflineExamBundle(
          {
            ...built.exam,
            id: detId,
            grade: pack.gradeLabel,
            gradeLabel: pack.gradeLabel,
            gradeKey: pack.gradeKey,
            sealedSeed,
            sealedAnswerBundle
          },
          fullQuestions
        );
        cachedCount++;
      }
    }
    try {
      sessionStorage.setItem(PRECACHE_SESSION_KEY, '1');
    } catch {}
  } catch {}
  return cachedCount;
}

export function gradeExamLocallyFromSealedBundle(
  examData: any,
  clientQuestions: any[],
  studentAnswers: Record<string, string>,
  meta?: {
    traineeCode?: string;
    traineeName?: string;
    timeSpentSeconds?: number;
    cheatWarningsCount?: number;
    rawAnswers?: Record<string, string>;
    answersByIndex?: Record<string, string>;
    answersByText?: Record<string, string>;
    selectedOptionIndices?: Record<string, number>;
  }
): any | null {
  if (!examData || !Array.isArray(clientQuestions) || clientQuestions.length === 0) return null;

  const examId = String(examData.id || '');
  let sealedEntries: SealedAnswerEntry[] = [];
  if (examData.sealedAnswerBundle && examData.sealedSeed) {
    sealedEntries = unsealExamAnswerKeys(examId, String(examData.sealedSeed), String(examData.sealedAnswerBundle));
  }

  const sealedById = new Map<string, SealedAnswerEntry>();
  const sealedByStem = new Map<string, SealedAnswerEntry>();
  sealedEntries.forEach((e) => {
    if (e?.id) sealedById.set(String(e.id), e);
    [e?.questionText, e?.questionTextEn, e?.questionTextAr, e?.questionTranslationAr].forEach((cand) => {
      const stem = normBilingualStemKey(cand);
      if (stem && !sealedByStem.has(stem)) sealedByStem.set(stem, e);
    });
  });

  // Deduplicate questions by normalized stem/id so stale duplicate payloads never double-count score
  const seenQStems = new Set<string>();
  const dedupedClientQuestions = clientQuestions.filter((q: any) => {
    const stemKey = normBilingualStemKey(q?.questionText) || String(q?.id || '');
    if (!stemKey) return true;
    if (seenQStems.has(stemKey)) return false;
    seenQStems.add(stemKey);
    return true;
  });

  // Merge sealed entries and pre-baked bilingual packs safely (never blindly substitute wrong question by index when shuffled!)
  const resolvedQuestions = dedupedClientQuestions.map((q: any, idx: number) => {
    const stemHit =
      sealedByStem.get(normBilingualStemKey(q?.questionText)) ||
      sealedByStem.get(normBilingualStemKey(q?.questionTextEn)) ||
      sealedByStem.get(normBilingualStemKey(q?.questionTextAr)) ||
      sealedByStem.get(normBilingualStemKey(q?.questionTranslationAr));
    const posCandidate =
      dedupedClientQuestions.length === sealedEntries.length ? sealedEntries[idx] : undefined;
    const posSafe =
      posCandidate &&
      (!q?.questionText ||
        !posCandidate?.questionText ||
        normBilingualStemKey(q?.questionText) === normBilingualStemKey(posCandidate?.questionText) ||
        /[\u0600-\u06FF]/.test(String(q?.questionText || '')) !== /[\u0600-\u06FF]/.test(String(posCandidate?.questionText || '')))
        ? posCandidate
        : undefined;
    const sealed = sealedById.get(String(q?.id || '')) || stemHit || posSafe;
    const pb = lookupPrebakedBilingual(q);
    const unshuffledOpts =
      Array.isArray(sealed?.originalOptions) && sealed!.originalOptions!.length > 0
        ? sealed!.originalOptions!
        : Array.isArray(q?.options)
        ? q.options
        : [];
    const unshuffledOptsAr =
      Array.isArray(sealed?.originalOptionsAr) && sealed!.originalOptionsAr!.length > 0
        ? sealed!.originalOptionsAr!
        : Array.isArray(q?.optionsAr)
        ? q.optionsAr
        : [];
    const unshuffledOptsEn =
      Array.isArray(sealed?.originalOptionsEn) && sealed!.originalOptionsEn!.length > 0
        ? sealed!.originalOptionsEn!
        : Array.isArray(q?.optionsEn)
        ? q.optionsEn
        : [];

    const rawBestKey = sealed?.correctAnswer || extractBestAnswerKey(q) || pb?.correctAnswerEn || pb?.correctAnswerAr || '';
    const correctAnswer = resolveLetterOrIndexToOptionText(rawBestKey, unshuffledOpts);
    const correctAnswerAr = resolveLetterOrIndexToOptionText(
      sealed?.correctAnswerAr || q?.correctAnswerAr || pb?.correctAnswerAr || '',
      unshuffledOptsAr
    );
    const correctAnswerEn = resolveLetterOrIndexToOptionText(
      sealed?.correctAnswerEn || q?.correctAnswerEn || pb?.correctAnswerEn || '',
      unshuffledOptsEn
    );
    const allCandidateKeys = Array.from(
      new Set([correctAnswer, correctAnswerAr, correctAnswerEn, rawBestKey].map((s) => String(s || '').trim()).filter(Boolean))
    );
    const rawExp = sealed?.explanation || q?.explanationAr || pb?.explanationAr || q?.explanation || pb?.explanationEn || '';
    const cleanedExp = cleanRedundantExplanation(rawExp, pb?.questionTextAr || q?.questionTextAr, pb?.questionTextEn || q?.questionTextEn);
    return {
      ...q,
      options: unshuffledOpts,
      optionsAr: unshuffledOptsAr,
      optionsEn: unshuffledOptsEn,
      correctAnswer,
      correctAnswerAr: correctAnswerAr || undefined,
      correctAnswerEn: correctAnswerEn || undefined,
      _allCandidateKeys: allCandidateKeys,
      keywords: sealed?.keywords || q?.keywords,
      explanation: cleanedExp,
      explanationAr: cleanRedundantExplanation(q?.explanationAr || pb?.explanationAr || cleanedExp, pb?.questionTextAr || q?.questionTextAr, pb?.questionTextEn || q?.questionTextEn),
      explanationEn: cleanRedundantExplanation(q?.explanationEn || pb?.explanationEn || '', pb?.questionTextAr || q?.questionTextAr, pb?.questionTextEn || q?.questionTextEn),
      questionTranslationAr: sealed?.questionTranslationAr || q?.questionTranslationAr || pb?.questionTextAr || q?.questionTextAr,
      marks: Number(q?.marks) || Number(sealed?.marks) || 10
    };
  });

  const hasAuthoritativeKeys = resolvedQuestions.some(
    (q) =>
      String(q.correctAnswer || '').trim().length > 0 ||
      (Array.isArray(q._allCandidateKeys) && q._allCandidateKeys.length > 0) ||
      (Array.isArray(q.keywords) && q.keywords.length > 0)
  );
  if (!hasAuthoritativeKeys) {
    // Zero-score protection: never fake a local score when answer keys aren't present
    return null;
  }

  let earnedScore = 0;
  const rawQuestionsSum = resolvedQuestions.reduce((acc, q) => acc + (Number(q.marks) || 10), 0);
  let totalMarks = rawQuestionsSum > 0 ? rawQuestionsSum : (Number(examData.totalMarks) || 100);
  if (totalMarks === 0) totalMarks = 100;

  const answerReview = resolvedQuestions.map((q: any, idx: number) => {
    const canonicalStu = String(studentAnswers?.[q.id] ?? '').trim();
    const rawStu = String(meta?.rawAnswers?.[q.id] ?? '').trim();
    const idxStu = String(meta?.answersByIndex?.[String(idx)] ?? '').trim();
    const normStemForMap = String(q?.questionText || '').toLowerCase().replace(/[\s\-_.,:;()'"`?؟]+/g, '');
    const textStu = normStemForMap ? String(meta?.answersByText?.[normStemForMap] ?? '').trim() : '';
    const selOptIdx = meta?.selectedOptionIndices?.[String(q.id)];
    const optIdxResolvedText =
      typeof selOptIdx === 'number' && Number.isInteger(selOptIdx) && selOptIdx >= 0 && Array.isArray(q.options) && q.options[selOptIdx]
        ? String(q.options[selOptIdx]).trim()
        : '';
    const candidateAnswers = Array.from(new Set([canonicalStu, rawStu, textStu, optIdxResolvedText, idxStu].filter(Boolean)));
    const stuVal = rawStu || canonicalStu || textStu || optIdxResolvedText || idxStu;

    const candidateKeys: string[] =
      Array.isArray(q._allCandidateKeys) && q._allCandidateKeys.length > 0
        ? q._allCandidateKeys
        : [String(q.correctAnswer || '').trim()].filter(Boolean);

    let evalRes = evaluateAnswerByKeywords(q, candidateAnswers[0] || '');
    for (const ansCand of candidateAnswers) {
      for (const keyCand of candidateKeys) {
        const trial = evaluateAnswerByKeywords({ ...q, correctAnswer: keyCand }, ansCand);
        if (
          (trial.isCorrect && !evalRes.isCorrect) ||
          Number(trial.marksEarned) > Number(evalRes.marksEarned)
        ) {
          evalRes = trial;
        }
        if (evalRes.isCorrect && evalRes.marksEarned >= evalRes.marksTotal) break;
      }
      if (evalRes.isCorrect && evalRes.marksEarned >= evalRes.marksTotal) break;
    }

    const boundedMarksEarned = Math.min(evalRes.marksTotal, Math.max(0, Number(evalRes.marksEarned) || 0));
    earnedScore += boundedMarksEarned;
    const cleanExp = cleanRedundantExplanation(q.explanation, q.questionTranslationAr || q.questionTextAr, q.questionTextEn);
    const finalExp = evalRes.feedback && !evalRes.isCorrect
      ? `${cleanExp ? cleanExp + ' — ' : ''}${evalRes.feedback}`
      : cleanExp;
    return {
      questionId: q.id,
      questionNumber: idx + 1,
      questionText: q.questionText,
      questionTranslationAr: q.questionTranslationAr,
      questionType: q.questionType || 'mcq',
      studentAnswer: stuVal || 'لم تتم الإجابة',
      correctAnswer: q.correctAnswer,
      ...(q.correctAnswerAr ? { correctAnswerAr: q.correctAnswerAr } : {}),
      ...(q.correctAnswerEn ? { correctAnswerEn: q.correctAnswerEn } : {}),
      keywords: Array.isArray(q.keywords) ? q.keywords : undefined,
      ...(q.underlinedWord ? { underlinedWord: q.underlinedWord } : {}),
      ...(q.underlinedWordAr ? { underlinedWordAr: q.underlinedWordAr } : {}),
      explanation: finalExp,
      explanationAr: q.explanationAr || cleanExp,
      explanationEn: q.explanationEn || '',
      isCorrect: evalRes.isCorrect,
      marksEarned: boundedMarksEarned,
      marksTotal: evalRes.marksTotal
    };
  });

  earnedScore = Math.min(totalMarks, Math.round(earnedScore * 10) / 10);
  const percentage = Math.min(100, Math.round((earnedScore / Math.max(totalMarks, 1)) * 100));
  const passingMarks = Math.min(totalMarks, Number(examData.passingMarks) || Math.round(totalMarks * 0.6));
  const passed = earnedScore >= passingMarks;

  let rating: 'ممتاز' | 'جيد جداً' | 'جيد' | 'مقبول' | 'راسب' = 'راسب';
  if (percentage >= 90) rating = 'ممتاز';
  else if (percentage >= 80) rating = 'جيد جداً';
  else if (percentage >= 65) rating = 'جيد';
  else if (percentage >= 50) rating = 'مقبول';

  const totalTimeSec = Math.max(1, Math.round(Number(meta?.timeSpentSeconds) || 1));
  const qCount = Math.max(answerReview.length, 1);
  const avgSecPerQ = Math.round((totalTimeSec / qCount) * 10) / 10;
  const correctCount = answerReview.filter((r) => r.isCorrect).length;
  const wrongCount = Math.max(0, answerReview.length - correctCount);
  const focusWarnings = Math.max(0, Math.round(Number(meta?.cheatWarningsCount) || 0));

  let speedRating: 'فائق السرعة والتركيز' | 'سريع ومتزن' | 'متأني ومنظم' | 'يحتاج مزيداً من التدريب على إدارة الوقت' = 'متأني ومنظم';
  if (avgSecPerQ <= 22 && percentage >= 75) speedRating = 'فائق السرعة والتركيز';
  else if (avgSecPerQ <= 45) speedRating = 'سريع ومتزن';
  else if (avgSecPerQ > 85) speedRating = 'يحتاج مزيداً من التدريب على إدارة الوقت';

  const speedBonus = avgSecPerQ <= 25 ? 24 : avgSecPerQ <= 45 ? 18 : avgSecPerQ <= 75 ? 12 : 6;
  const focusPenalty = Math.min(25, focusWarnings * 8);
  const intuitionScore = Math.min(100, Math.max(10, Math.round(percentage * 0.76 + speedBonus - focusPenalty)));

  const strengths: string[] = [];
  const improvements: string[] = [];
  if (percentage >= 85) strengths.push('دقة معرفية عالية واستيعاب ممتاز للمفاهيم');
  else if (percentage >= 65) strengths.push('إلمام جيد بالأساسيات مع قابلية سريعة للتطور');
  if (avgSecPerQ <= 35) strengths.push('سرعة بديهة واستجابة ذهنية مميزة في الحل');
  if (focusWarnings === 0) strengths.push('انضباط وتركيز كامل داخل شاشة الاختبار دون تشتت');
  if (strengths.length === 0) strengths.push('المحاولة والمثابرة وإتمام جميع خطوات الاختبار');

  const weakTypes = new Set<string>();
  answerReview.forEach((r) => {
    if (!r.isCorrect) {
      if (r.questionType === 'mcq') weakTypes.add('الاختيار من متعدد');
      else if (r.questionType === 'true_false') weakTypes.add('أسئلة الصواب والخطأ');
      else if (r.questionType === 'scientific_term') weakTypes.add('المصطلح العلمي');
      else if (r.questionType === 'correct_underlined') weakTypes.add('تصحيح الكلمة التي تحتها خط');
      else if (r.questionType === 'fill_blanks') weakTypes.add('إكمال المفاهيم والمصطلحات');
      else weakTypes.add('الأسئلة المقالية والتفسيرية');
    }
  });
  if (weakTypes.size > 0) improvements.push(`مراجعة وتدريب إضافي في: ${Array.from(weakTypes).join('، ')}`);
  if (improvements.length === 0) improvements.push('الاستمرار على نفس المستوى والمنافسة على تحديات أعلى');

  const focusDiscipline =
    focusWarnings === 0
      ? 'التزام كامل وتركيز ممتاز داخل شاشة الاختبار ✅'
      : `رُصد ${focusWarnings} تنبيه مغادرة أو تشتت أثناء الاختبار ⚠️`;

  const behavioralReport = {
    totalTimeSeconds: totalTimeSec,
    avgSecondsPerQuestion: avgSecPerQ,
    speedRating,
    intuitionScore,
    accuracyPct: percentage,
    correctCount,
    wrongCount,
    focusWarnings,
    focusDiscipline,
    strengths,
    improvements,
    generatedAt: new Date().toISOString()
  };

  const traineeName = meta?.traineeName || 'طالب';
  const traineeCode = meta?.traineeCode || '';
  const submittedAt = new Date().toISOString();
  const localResultId = `res-local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  return {
    success: true,
    gradedLocally: true,
    score: earnedScore,
    totalMarks,
    percentage,
    passingMarks,
    passed,
    rating,
    traineeName,
    traineeCode,
    certificateEligible: passed && Boolean(examData?.policy?.issueCertificateOnPass ?? true),
    bonusMarks: passed ? (percentage >= 90 ? 25 : 15) : 5,
    answerReview,
    behavioralReport,
    result: {
      id: localResultId,
      examId,
      score: earnedScore,
      totalMarks,
      percentage,
      rating,
      submittedAt,
      traineeName,
      traineeCode,
      answerReview,
      behavioralReport
    }
  };
}
