/**
 * Answer-Key & Keyword-Aware Exam Question Evaluator
 * Shared pure TypeScript helper for Preview Mode, Kiosk Mode, and Quick Lab Reviews.
 *
 * Key pedagogical rule:
 * For Complete (fill_blanks) and Answer (short_answer) questions, English sentence
 * phrasing, grammar, or spelling style MUST NOT penalize the student if the
 * core Answer Keys (keywords) or accepted model variants are present.
 */

import { localizeSingleQuestion } from './bilingualExamTranslator';

export interface EvaluatableQuestion {
  id?: string;
  questionType?: string;
  questionText?: string;
  options?: string[];
  optionsAr?: string[];
  optionsEn?: string[];
  correctAnswer?: string;
  correctAnswerAr?: string;
  correctAnswerEn?: string;
  keywords?: string[];
  marks?: number;
}

export interface EvaluatedAnswerResult {
  isCorrect: boolean;
  marksEarned: number;
  marksTotal: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  feedback: string;
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'are', 'is', 'in', 'on', 'to', 'of', 'a', 'an', 'it', 'its',
  'by', 'with', 'that', 'this', 'from', 'or', 'as', 'be', 'can', 'will', 'not',
  'very', 'more', 'most', 'into', 'about', 'also', 'many', 'such',
  'في', 'من', 'على', 'عن', 'إلى', 'الى', 'او', 'أو', 'ان', 'أن', 'ما', 'هو', 'هي', 'مع', 'التي', 'الذي'
]);

/**
 * Bilingual dictionary of synonymous words/concepts in ICT & school exams.
 * Whenever ANY keyword or model-answer token belongs to a concept group,
 * ANY equivalent synonym, translation, or close dictionary meaning in the student's
 * answer counts as matching!
 */
const ICT_SYNONYM_GROUPS: string[][] = [
  // Email & digital advantages
  ['free', 'no cost', 'without pay', 'gratis', 'مجانا', 'مجاني', 'بلاش', 'بدون تكلفة', 'بدون مقابل'],
  ['easy', 'ease', 'simple', 'user friendly', 'convenient', 'comfortable', 'سهل', 'سهلة', 'سهولة', 'بسيط', 'بسيطة', 'مريح'],
  ['fast', 'quick', 'rapid', 'instant', 'speed', 'speedy', 'سريع', 'سريعة', 'فوري', 'سرعة'],
  ['safe', 'secure', 'security', 'privacy', 'protect', 'protected', 'protection', 'امان', 'آمن', 'امنة', 'حماية', 'خصوصية'],
  ['anywhere', 'any place', 'anytime', 'any time', 'everywhere', 'remote', 'location', 'اي مكان', 'اي وقت', 'كل مكان', 'عن بعد'],
  ['attachment', 'attachments', 'attach', 'file', 'files', 'document', 'documents', 'photo', 'video', 'مرفق', 'مرفقات', 'ملف', 'ملفات'],
  ['communicate', 'communication', 'social', 'connect', 'send', 'receive', 'message', 'messages', 'تواصل', 'اتصال', 'ارسال', 'استقبال', 'رسالة', 'رسائل'],
  // Project stages (Prep 1 Lesson 10)
  ['initiation', 'initiate', 'intianation', 'intonation', 'italiation', 'initalization', 'start', 'begin', 'beginning', 'first step', 'idea', 'brainstorm', 'team idea', 'planning', 'plan', 'البدء', 'بدء', 'التخطيط', 'تخطيط', 'فكرة', 'الفكرة', 'بداية'],
  // Green Tech & Electric Vehicles
  ['green technology', 'green', 'eco friendly', 'environment', 'environmental', 'clean energy', 'sustainable', 'sustainability', 'تكنولوجيا خضراء', 'بيئة', 'صديقة للبيئة', 'طاقة نظيفة', 'مستدامة'],
  ['pollution', 'emissions', 'emission', 'carbon', 'co2', 'exhaust', 'smoke', 'gas', 'تلوث', 'انبعاثات', 'عادم', 'عوادم', 'كربون'],
  ['fuel', 'gasoline', 'petrol', 'oil', 'energy', 'وقود', 'بنزين', 'طاقة'],
  ['reduce', 'decrease', 'lower', 'less', 'minimize', 'cut', 'save', 'تقلل', 'تقليل', 'تخفض', 'خفض', 'ترشيد', 'توفير'],
  // Virtual Reality (VR) & Education
  ['learn', 'learning', 'study', 'education', 'educational', 'teach', 'training', 'تعلم', 'التعلم', 'دراسة', 'تعليم', 'تدريب'],
  ['explore', 'exploration', 'discover', 'visit', 'tour', 'museum', 'pyramids', 'historical', 'experience', '3d', 'virtual', 'simulate', 'simulation', 'استكشاف', 'زيارة', 'جولة', 'متحف', 'تجربة', 'ثلاثي الابعاد', 'محاكاة'],
  ['interactive', 'fun', 'engaging', 'immersive', 'realistic', 'تفاعلي', 'ممتع', 'واقعي'],
  // Assistive Technology
  ['determination', 'determinate', 'determine', 'disabled', 'disability', 'disabilities', 'special needs', 'blind', 'deaf', 'hearing', 'vision', 'handicapped', 'ذوي الهمم', 'ذوي الاحتياجات', 'إعاقة', 'مكفوفين', 'ضعاف البصر', 'صم'],
  ['help', 'assist', 'aid', 'support', 'empower', 'enable', 'independent', 'read', 'write', 'communicate', 'مساعدة', 'يساعد', 'تساعد', 'دعم', 'تمكين', 'قراءة', 'كتابة'],
  // Storage / Save / Cloud / Backup
  ['save', 'store', 'keep', 'preserve', 'backup', 'data backup', 'archive', 'cloud storage', 'google drive', 'onedrive', 'icloud', 'dropbox', 'حفظ', 'تخزين', 'احتفاظ', 'نسخ احتياطي', 'نسخة احتياطية', 'تخزين سحابي'],
  ['share', 'collaborate', 'teamwork', 'exchange', 'publish', 'share screen', 'present now', 'مشاركة', 'تعاون', 'نشر', 'تبادل', 'مشاركة الشاشة'],
  ['search', 'find', 'look up', 'research', 'query', 'filter', 'criteria', 'بحث', 'استعلام', 'ايجاد', 'معيار', 'معايير', 'شروط'],
  // Prep 1 Green Tech & Sustainability
  ['solar', 'solar energy', 'sunlight', 'sun', 'photovoltaic', 'panels', 'wind', 'wind energy', 'wind power', 'renewable', 'renewable energy', 'clean energy', 'طاقة شمسية', 'شمس', 'الواح شمسية', 'رياح', 'طاقة متجددة', 'متجددة'],
  ['green building', 'green buildings', 'insulation', 'ventilation', 'smart building', 'smart buildings', 'مباني خضراء', 'مبنى اخضر', 'عزل', 'تهوية'],
  ['smart transport', 'electric vehicle', 'electric vehicles', 'electric car', 'electric cars', 'ev', 'evs', 'نقل ذكي', 'سيارة كهربائية', 'سيارات كهربائية', 'مركبات كهربائية'],
  ['sensor', 'sensors', 'motion sensor', 'smart sensor', 'smart faucets', 'smart lamps', 'automatic', 'detect', 'detecting', 'مستشعر', 'مستشعرات', 'حساس', 'حساسات', 'تلقائي', 'اوتوماتيك'],
  ['recycle', 'recycling', 'reuse', 'reusing', 'repair', 'waste management', 'compost', 'reprocess', 'reprocessing', 'اعادة تدوير', 'إعادة تدوير', 'إدارة المخلفات', 'إعادة استخدام', 'سماد عضوي', 'تدوير'],
  ['precision agriculture', 'smart farming', 'smart agriculture', 'modern irrigation', 'drip irrigation', 'زراعة دقيقة', 'زراعة ذكية', 'ري حديث', 'ري بالتنقيط'],
  ['smart city', 'smart cities', 'مدن ذكية', 'مدينة ذكية'],
  ['rationalize', 'rationalizing', 'efficiency', 'efficient', 'optimize', 'conserve', 'conservation', 'ترشيد', 'كفاءة', 'توفير', 'خفض', 'تقليل', 'تحسين'],
  // Digital Transformation & Payments
  ['digital transformation', 'digitize', 'digitizing', 'digitalize', 'digital services', 'e services', 'e government', 'تحول رقمي', 'رقمنة', 'خدمات رقمية', 'حكومة إلكترونية'],
  ['digital egypt', 'مصر الرقمية', 'بوابة مصر الرقمية', 'منصة مصر الرقمية'],
  ['instapay', 'fawry', 'meeza', 'e wallet', 'e wallets', 'electronic payment', 'payment card', 'online payment', 'digital payment', 'انستاباي', 'إنستاباي', 'فوري', 'ميزة', 'محفظة إلكترونية', 'دفع إلكتروني'],
  ['efficiency', 'productivity', 'faster', 'lower cost', 'less cost', 'less paper', 'paperless', 'less error', 'reduce error', 'fewer errors', 'competitive', 'competitiveness', 'innovation', 'كفاءة', 'إنتاجية', 'أسرع', 'توفير وقت', 'تقليل التكلفة', 'تقليل الأخطاء', 'ابتكار', 'منافسة'],
  // Operating Systems, Software & Peripherals
  ['operating system', 'os', 'windows', 'linux', 'ubuntu', 'macos', 'android', 'ios', 'tizen', 'webos', 'android tv', 'نظام تشغيل', 'نظام التشغيل', 'ويندوز', 'لينكس', 'اندرويد', 'أندرويد'],
  ['open source', 'free source', 'editable code', 'modifiable', 'مفتوح المصدر'],
  ['closed source', 'proprietary', 'cannot modify', 'مغلق المصدر'],
  ['driver', 'device driver', 'wizard', 'plug and play', 'configure', 'configuration', 'setup', 'تعريف', 'برنامج تشغيل', 'مشغل', 'توصيل وتشغيل', 'إعداد'],
  ['peripheral', 'peripherals', 'hardware', 'external device', 'printer', 'scanner', 'mouse', 'keyboard', 'جهاز طرفي', 'أجهزة طرفية', 'عتاد', 'مكونات مادية', 'طابعة', 'ماسح ضوئي'],
  ['control panel', 'programs and features', 'uninstall', 'remove', 'delete program', 'add or remove', 'لوحة التحكم', 'إزالة برنامج', 'حذف برنامج', 'البرامج والميزات'],
  ['extract', 'extracting', 'unzip', 'decompress', 'winrar', 'zip', 'compressed', 'فك الضغط', 'فك ضغط', 'مضغوط', 'وينرار'],
  ['double click', 'double clicking', 'run', 'setup.exe', 'install', 'downloads', 'نقر مزدوج', 'تثبيت', 'تنزيلات', 'مجلد التنزيلات'],
  // Email & Google Meet
  ['email', 'e mail', 'electronic mail', 'gmail', 'outlook', 'yahoo', 'hotmail', 'بريد إلكتروني', 'ايميل', 'إيميل', 'جيميل', 'رسائل إلكترونية'],
  ['username', 'user name', 'account name', 'اسم المستخدم'],
  ['@', 'at', 'at symbol', 'at sign', 'ات', 'آت', 'علامة @'],
  ['domain', 'domain name', 'email server', 'provider', 'اسم النطاق', 'النطاق', 'مزود الخدمة'],
  ['spam', 'phishing', 'scam', 'fraud', 'junk', 'hacking', 'viruses', 'malware', 'مزعجة', 'احتيال', 'تصيد', 'اختراق', 'فيروسات'],
  ['google meet', 'zoom', 'video meeting', 'video conferencing', 'online meeting', 'virtual meeting', 'collaboration', 'جوجل ميت', 'زوم', 'اجتماع فيديو', 'مؤتمر فيديو', 'اجتماع عن بعد'],
  ['mute', 'microphone', 'mic', 'raise hand', 'etiquette', 'respect', 'كتم', 'ميكروفون', 'رفع اليد', 'آداب'],
  // Databases & Big Data & Microsoft Access
  ['cloud computing', 'cloud', 'remote server', 'remote servers', 'data center', 'saas', 'aws', 'azure', 'google classroom', 'حوسبة سحابية', 'سحابة', 'خوادم بعيدة'],
  ['database', 'databases', 'access', 'microsoft access', 'ms access', 'relational database', 'قاعدة بيانات', 'قواعد البيانات', 'اكسس', 'أكسس'],
  ['big data', 'huge data', 'large data', 'massive data', 'diverse data', 'بيانات ضخمة', 'البيانات الضخمة'],
  ['table', 'data table', 'tables', 'جدول', 'جداول'],
  ['primary key', 'unique key', 'unique', 'id', 'autonumber', 'no duplicate', 'without duplication', 'مفتاح أساسي', 'فريد', 'عدم التكرار', 'لا يتكرر'],
  ['record', 'records', 'row', 'rows', 'entity', 'سجل', 'سجلات', 'صف', 'صفوف'],
  ['field', 'fields', 'column', 'columns', 'attribute', 'حقل', 'حقول', 'عمود', 'أعمدة'],
  ['form', 'forms', 'interface', 'enter data', 'edit data', 'layout view', 'نموذج', 'نماذج', 'واجهة', 'ادخال بيانات'],
  ['report', 'reports', 'print data', 'display and print', 'تقرير', 'تقارير', 'طباعة'],
  ['design view', 'datasheet view', 'data type', 'data types', 'short text', 'number', 'date', 'currency', 'عرض التصميم', 'ورقة البيانات', 'نوع البيانات'],
  ['relationship', 'relationships', 'link tables', 'connect tables', 'common field', 'علاقة', 'علاقات', 'ربط الجداول', 'حقل مشترك'],
  ['create', 'create tab', 'show table', 'انشاء', 'إنشاء', 'تبويب إنشاء', 'إظهار الجدول'],
  ['supports', 'support', 'allows', 'enables', 'includes', 'include', 'has', 'يدعم', 'يتيح', 'يشمل', 'يتضمن', 'يحتوي']
];

export function normalizeExamTokenText(val: string): string {
  return String(val || '')
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/['"`]/g, '')
    .replace(/[^\p{L}\p{N}<>@\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeCompactText(val: string): string {
  return normalizeExamTokenText(val).replace(/\s+/g, '');
}

export function normalizeSymbolSafeOption(val: string): string {
  return String(val || '')
    .trim()
    .toLowerCase()
    .replace(/[–—−]/g, '-')
    .replace(/[“”«»]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/\s+/g, '');
}

export function normalizeTrueFalseValue(val: string): string {
  const raw = String(val || '').trim();
  if (!raw) return '';
  const hasCheck = /[✓✔✅]/.test(raw);
  const hasCross = /[✗✘✖×❌]/.test(raw);
  if (hasCheck && !hasCross) return 'true';
  if (hasCross && !hasCheck) return 'false';
  const v = raw
    .toLowerCase()
    .replace(/[\s\-_✓✔✅✗✘✖×❌().!]/g, '');
  if (['true', 't', 'yes', 'y', 'صح', 'صحيح', 'صواب', 'صحtrue', '1'].includes(v) || /\(true\)/i.test(raw)) return 'true';
  if (['false', 'f', 'no', 'n', 'خطأ', 'خطا', 'غلط', 'خطأfalse', '0', 'x'].includes(v) || /\(false\)/i.test(raw)) return 'false';
  return v;
}

export function calcLevenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const matrix: number[][] = [];
  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  return matrix[b.length][a.length];
}

/**
 * Phonetically or pedagogically canonicalizes technical variance for ICT terms.
 * Handles common Arabic/English student spelling variations (e.g. "esey" -> "easy", "ease-" -> "easy").
 */
export function canonicalizeIctToken(token: string): string {
  let t = String(token || '').toLowerCase().trim();
  // Strip Arabic "ال" or common single-letter prefixes (و/ف/ب/ك/ل + ال)
  if ((t.startsWith('وال') || t.startsWith('فال') || t.startsWith('بال') || t.startsWith('كال') || t.startsWith('لل')) && t.length > 4) {
    t = t.startsWith('لل') ? t.slice(2) : t.slice(3);
  } else if (t.startsWith('ال') && t.length > 3) {
    t = t.slice(2);
  }
  // Strip English plural s/es or common verb endings (-ing, -ed) for lenient matching
  if (t.endsWith('ing') && t.length > 5) t = t.slice(0, -3);
  else if (t.endsWith('ed') && t.length > 4) t = t.slice(0, -2);
  else if (t.endsWith('es') && t.length > 5) t = t.slice(0, -2);
  else if (t.endsWith('s') && t.length > 4 && !t.endsWith('ss')) t = t.slice(0, -1);

  // Common ICT & student phonetic typo unifications:
  t = t
    .replace(/tch/g, 'ch')
    .replace(/ck/g, 'k')
    .replace(/ph/g, 'f')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/ou/g, 'u')
    .replace(/oa/g, 'o')
    .replace(/\bease\b/g, 'easy')
    .replace(/\besey\b/g, 'easy')
    .replace(/\beasy\b/g, 'easy')
    .replace(/soshyal|soshial|sochial/g, 'social')
    .replace(/tecno\s*logy|technolgy|tecnology/g, 'technology')
    .replace(/intianation|intonation|italiation|initaliation/g, 'initiation')
    .replace(/determinate/g, 'determination')
    .replace(/modim/g, 'modem')
    .replace(/swich/g, 'switch')
    .replace(/inpot/g, 'input')
    .replace(/outpot/g, 'output')
    .replace(/hardwar/g, 'hardware')
    .replace(/hard\s*wear/g, 'hardware')
    .replace(/softwar/g, 'software')
    .replace(/soft\s*wear/g, 'software')
    .replace(/skreen/g, 'screen')
    .replace(/روتر/g, 'راوتر')
    .replace(/سوتش/g, 'سويتش');

  return t;
}

/**
 * Checks if two individual tokens match with high pedagogical tolerance for ICT typos / 3-4 consecutive letters.
 */
export function areTokensSimilar(tokenA: string, tokenB: string): boolean {
  if (!tokenA || !tokenB) return false;
  if (tokenA === tokenB) return true;

  const canA = canonicalizeIctToken(tokenA);
  const canB = canonicalizeIctToken(tokenB);
  if (canA === canB) return true;

  // Direct substring if length >= 3
  if (canA.length >= 3 && canB.length >= 3) {
    if (canA.includes(canB) || canB.includes(canA)) return true;
  }

  // 3-4 consecutive characters stem / prefix match
  if (canA.length >= 3 && canB.length >= 3) {
    const minLen = Math.min(canA.length, canB.length);
    const stemLen = minLen >= 5 ? 4 : 3;
    if (canA.slice(0, stemLen) === canB.slice(0, stemLen)) {
      if (Math.abs(canA.length - canB.length) <= 3) return true;
    }
  }

  // Check any common 4-character substring (n-gram)
  if (canA.length >= 4 && canB.length >= 4) {
    for (let i = 0; i <= canA.length - 4; i++) {
      const quad = canA.slice(i, i + 4);
      if (canB.includes(quad) && Math.abs(canA.length - canB.length) <= 3) {
        return true;
      }
    }
  }

  // Levenshtein distance check (generous tolerance for student spelling/typing mistakes):
  const maxLen = Math.max(canA.length, canB.length);
  const dist = calcLevenshteinDistance(canA, canB);
  if (maxLen >= 8 && dist <= 3) return true;
  if (maxLen >= 4 && dist <= 2) return true;
  if (maxLen === 3 && dist <= 1) return true;

  return false;
}

/**
 * Checks whether a single keyword specification (supports "/" synonyms like "impact/severity" AND
 * automatic lookup inside ICT_SYNONYM_GROUPS) appears inside the student answer.
 */
export function matchKeywordSpec(studentRaw: string, keywordSpec: string): boolean {
  const normStu = normalizeExamTokenText(studentRaw);
  const compactStu = normalizeCompactText(studentRaw);
  if (!normStu) return false;

  const baseVariants = String(keywordSpec || '')
    .split('/')
    .map(v => v.trim())
    .filter(Boolean);

  // Expand each variant with synonyms from ICT_SYNONYM_GROUPS
  const expandedSet = new Set<string>(baseVariants);
  for (const bv of baseVariants) {
    const normBv = normalizeExamTokenText(bv);
    const canBv = canonicalizeIctToken(normBv);
    for (const grp of ICT_SYNONYM_GROUPS) {
      const inGroup = grp.some(term => {
        const nt = normalizeExamTokenText(term);
        return nt === normBv || nt === canBv || areTokensSimilar(nt, normBv);
      });
      if (inGroup) {
        for (const term of grp) expandedSet.add(term);
      }
    }
  }

  for (const variant of expandedSet) {
    const normVar = normalizeExamTokenText(variant);
    const compactVar = normalizeCompactText(variant);
    if (!normVar) continue;

    if (normStu.includes(normVar) || (compactVar.length >= 2 && compactStu.includes(compactVar))) {
      return true;
    }

    // Canonical comparison
    const canStu = canonicalizeIctToken(normStu);
    const canVar = canonicalizeIctToken(normVar);
    if (canStu.includes(canVar) || (canVar.length >= 3 && canStu.replace(/\s+/g, '').includes(canVar.replace(/\s+/g, '')))) {
      return true;
    }

    // Token-level match for multi-word phrase keywords or single words
    const varWords = normVar.split(/\s+/).filter(w => w.length >= 2 && !STOP_WORDS.has(w));
    const stuWords = normStu.split(/\s+/).filter(w => w.length >= 2);

    if (varWords.length > 1) {
      const allPresent = varWords.every(vw =>
        stuWords.some(sw => areTokensSimilar(sw, vw)) || normStu.includes(vw)
      );
      if (allPresent) return true;
    } else if (varWords.length === 1) {
      const vw = varWords[0];
      if (stuWords.some(sw => areTokensSimilar(sw, vw))) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Curriculum multi-item & property-aware semantic matcher:
 * When textbook questions ask for "one advantage / mention / benefit / stage / use" and the student writes
 * ANY valid textbook item or logical property that wasn't literally listed in the short model answer
 * (e.g., Email: free / easy / fast / safe / anywhere / attachments; Electric cars: green technology / eco / reduce fuel;
 *  Project Stage 1: initiation / planning / idea; VR: learn / explore / 3D visit; Assistive tech: help determination / read & write),
 * credit the student generously!
 */
function matchCurriculumContextAnswer(
  q: EvaluatableQuestion,
  studentAns: string
): { matched: boolean; reason: string } | null {
  const qText = normalizeExamTokenText(`${q.questionText || ''} ${q.correctAnswer || ''}`);
  const stuNorm = normalizeExamTokenText(studentAns);
  if (!stuNorm || stuNorm.length < 2) return null;

  const anySpecMatches = (specs: string[]) => specs.some(s => matchKeywordSpec(studentAns, s));

  // 1. Advantages / features of Email / Electronic Mail
  if (/(email|e mail|electronic mail|البريد الإلكتروني)/.test(qText) && /(advantage|benefit|feature|pros|mention|why|مميزات|فوائد|ميزة)/.test(qText)) {
    if (anySpecMatches([
      'free', 'easy', 'fast', 'safe', 'secure', 'anywhere', 'anytime',
      'attachment', 'file', 'document', 'communicate', 'social', 'direct', 'cheap', 'save time', 'paperless'
    ])) {
      return { matched: true, reason: 'إجابة صحيحة — ذكرت إحدى المميزات المعتمدة في الكتاب المدرسي للبريد الإلكتروني ✅' };
    }
  }

  // 2. Stages of Digital Project (Stage 1: Initiation / Planning / Idea)
  if (/(project|المشروع)/.test(qText) && /(stage|step|phase|first|مراحل|مرحلة|أولى|الأولى)/.test(qText)) {
    if (anySpecMatches(['initiation', 'planning', 'team idea', 'idea', 'identify', 'start', 'begin', 'prepare'])) {
      return { matched: true, reason: 'إجابة صحيحة — تعبّر عن المرحلة الأولى (البدء / التخطيط / فكرة المشروع) وتجاوز أخطاء التهجئة ✅' };
    }
  }

  // 3. Electric Vehicles / Green Technology benefits
  if (/(electric|green tech|ev|السيارات الكهربائية|التكنولوجيا الخضراء)/.test(qText)) {
    if (anySpecMatches(['green technology', 'pollution', 'emission', 'fuel', 'environment', 'clean', 'eco', 'energy', 'save'])) {
      return { matched: true, reason: 'إجابة صحيحة ومطابقة لمفهوم التكنولوجيا الخضراء والسيارات الكهربائية ✅' };
    }
  }

  // 4. Virtual Reality (VR) in education / learning
  if (/(virtual reality|\bvr\b|الواقع الافتراضي)/.test(qText)) {
    if (anySpecMatches(['learn', 'explore', 'visit', '3d', 'experience', 'museum', 'pyramids', 'interactive', 'immersive', 'simulate', 'understand', 'fun'])) {
      return { matched: true, reason: 'إجابة صحيحة — توضح دور الواقع الافتراضي في التعلم والاستكشاف ✅' };
    }
  }

  // 5. Assistive Technology purpose / uses
  if (/(assistive|الهمم|التكنولوجيا المساعدة)/.test(qText)) {
    if (anySpecMatches(['determination', 'help', 'read', 'write', 'blind', 'deaf', 'disabled', 'learn', 'communicate', 'assist', 'aid', 'support', 'independent', 'wearable'])) {
      return { matched: true, reason: 'إجابة صحيحة — توضح هدف التكنولوجيا المساعدة في دعم ومساعدة ذوي الهمم ✅' };
    }
  }

  // 6. Prep 1 — Digital Transformation / Digital Egypt / Electronic payment
  if (/(digital transformation|تحول رقمي|التحول الرقمي)/.test(qText)) {
    if (anySpecMatches(['digital transformation', 'digital egypt', 'instapay', 'fawry', 'meeza', 'e wallet', 'efficiency', 'paperless', 'online', 'google meet', 'zoom', 'email', 'cloud computing', 'commuting', 'less cost', 'save time', 'fast', 'easy'])) {
      return { matched: true, reason: 'إجابة صحيحة ومرتبطة بمفهوم وأدوات التحول الرقمي ✅' };
    }
  }

  // 7. Prep 1 — Operating Systems / Installing / Uninstalling / Peripherals
  if (/(operating system|نظام التشغيل|uninstall|إزالة|peripheral|طرفي|driver|تعريف|install|تثبيت)/.test(qText)) {
    if (anySpecMatches(['operating system', 'driver', 'control panel', 'extract', 'double click', 'peripheral', 'open source', 'closed source', 'security', 'safe', 'hardware', 'memory', 'file', 'fast', 'speed', 'free space', 'downloads'])) {
      return { matched: true, reason: 'إجابة صحيحة ومرتبطة بوظائف أنظمة التشغيل أو إدارة البرامج والأجهزة ✅' };
    }
  }

  // 8. Prep 1 — Cloud Computing / Google Meet / Email
  if (/(cloud|سحابي|سحابية|google meet|ميت|email|بريد)/.test(qText)) {
    if (anySpecMatches(['cloud computing', 'save', 'share', 'anywhere', 'free', 'easy', 'fast', 'safe', 'attachment', 'spam', 'username', 'domain', 'mute', 'raise hand', 'google meet', 'email', 'less cost'])) {
      return { matched: true, reason: 'إجابة صحيحة ومرتبطة بمفاهيم الحوسبة السحابية أو التواصل الرقمي ✅' };
    }
  }

  // 9. Prep 1 — Database / Big Data / Access / Primary Key / Form / Query
  if (/(database|access|big data|primary key|قواعد البيانات|قاعدة بيانات|مفتاح أساسي|البيانات الضخمة)/.test(qText)) {
    if (anySpecMatches(['database', 'big data', 'table', 'primary key', 'record', 'field', 'form', 'query', 'report', 'design view', 'relationship', 'search', 'save', 'fast', 'safe', 'create', 'data type'])) {
      return { matched: true, reason: 'إجابة صحيحة ومرتبطة بمفاهيم قواعد البيانات وبرنامج Access ✅' };
    }
  }

  return null;
}

export function extractFallbackKeywords(correctAnswer: string): string[] {
  const primary = String(correctAnswer || '').split(/\s*[|]\s*/)[0] || '';
  const words = normalizeExamTokenText(primary)
    .split(/\s+/)
    .filter(w => w.length >= 2 && !STOP_WORDS.has(w));
  return Array.from(new Set(words));
}

function canonicalizeEvalQuestionType(
  rawType: any,
  options?: any[]
): 'true_false' | 'mcq' | 'fill_blanks' | 'scientific_term' | 'correct_underlined' | 'short_answer' {
  const raw = String(rawType || '').toLowerCase().trim().replace(/[\s\-]+/g, '_');
  if (['true_false', 'tf', 'boolean', 'bool', 'truefalse', 'صح_وخطأ', 'صح_او_خطأ'].includes(raw)) {
    return 'true_false';
  }
  if (['mcq', 'multiple_choice', 'multiplechoice', 'choose', 'choice', 'single_choice', 'اختيار', 'اختيار_من_متعدد'].includes(raw)) {
    return 'mcq';
  }
  if (['fill_blanks', 'fill_in_blanks', 'fill_in_blank', 'fill_in_the_blanks', 'fill', 'complete', 'word_bank', 'blank', 'اكمل', 'أكمل'].includes(raw)) {
    return 'fill_blanks';
  }
  if (['scientific_term', 'term', 'write_scientific_term', 'مصطلح_علمي'].includes(raw)) {
    return 'scientific_term';
  }
  if (['correct_underlined', 'correct_mistake', 'underline_correction', 'تصحيح_تحته_خط'].includes(raw)) {
    return 'correct_underlined';
  }
  const opts = Array.isArray(options) ? options : [];
  if (opts.length === 2) {
    const set = new Set(opts.map((o: any) => String(o || '').trim().toLowerCase()));
    if ((set.has('true') && set.has('false')) || (set.has('صح') && (set.has('خطأ') || set.has('خطا')))) {
      return 'true_false';
    }
  }
  if (opts.length >= 2 && !raw) return 'mcq';
  return 'short_answer';
}

export function evaluateAnswerByKeywords(
  q: EvaluatableQuestion,
  rawStudentAnswer: string
): EvaluatedAnswerResult {
  const qMarks = Number(q.marks) || 10;
  const studentAns = String(rawStudentAnswer ?? '').trim();
  const correctAns = String(q.correctAnswer ?? '').trim();
  const qType = canonicalizeEvalQuestionType(q.questionType, q.options);

  if (!studentAns) {
    return {
      isCorrect: false,
      marksEarned: 0,
      marksTotal: qMarks,
      matchedKeywords: [],
      missingKeywords: Array.isArray(q.keywords) ? q.keywords : [],
      feedback: ''
    };
  }

  // Collect all bilingual answer keys so Arabic/English answers always match regardless of display language
  const allCorrectKeys = Array.from(
    new Set(
      [correctAns, String(q.correctAnswerAr ?? '').trim(), String(q.correctAnswerEn ?? '').trim()]
        .filter(Boolean)
    )
  );

  if (qType === 'true_false') {
    const sTf = normalizeTrueFalseValue(studentAns);
    const ok = sTf !== '' && allCorrectKeys.some((k) => normalizeTrueFalseValue(k) === sTf);
    return {
      isCorrect: ok,
      marksEarned: ok ? qMarks : 0,
      marksTotal: qMarks,
      matchedKeywords: [],
      missingKeywords: [],
      feedback: ok ? 'إجابة صحيحة وموفقة ✅' : 'إجابة خاطئة'
    };
  }

  // Universal direct + symbol-safe match check (critical for symbol-only options like "=", "–", "\" \"", "( + )")
  const normStu = normalizeExamTokenText(studentAns);
  const compactStuDirect = normalizeCompactText(studentAns);
  const symStu = normalizeSymbolSafeOption(studentAns);
  const directBilingualMatch = allCorrectKeys.some((keyVal) => {
    const nk = normalizeExamTokenText(keyVal);
    const ck = normalizeCompactText(keyVal);
    const sk = normalizeSymbolSafeOption(keyVal);
    return (
      (symStu.length > 0 && sk.length > 0 && symStu === sk) ||
      (normStu.length > 0 && nk.length > 0 && normStu === nk) ||
      (compactStuDirect.length > 0 && ck.length > 0 && compactStuDirect === ck)
    );
  });
  if (directBilingualMatch) {
    return {
      isCorrect: true,
      marksEarned: qMarks,
      marksTotal: qMarks,
      matchedKeywords: extractFallbackKeywords(correctAns),
      missingKeywords: [],
      feedback: 'إجابة صحيحة ومطابقة للمعنى والكلمات المفتاحية ✅'
    };
  }

  if (qType === 'mcq') {
    const stripOptPrefix = (s: string) =>
      String(s || '')
        .trim()
        .replace(/^\s*(?:\(?[A-Da-d1-4أابجدهـ]\)?[\)\].:\-–—\s]+)/u, '')
        .trim();
    const resolveOptIdx = (val: string, list: string[]): number => {
      if (!Array.isArray(list) || list.length === 0) return -1;
      const trimmed = String(val || '').trim();
      if (!trimmed) return -1;
      const symVal = normalizeSymbolSafeOption(trimmed);
      const symStripped = normalizeSymbolSafeOption(stripOptPrefix(trimmed));
      const cleanCompact = normalizeCompactText(trimmed);
      const strippedCompact = normalizeCompactText(stripOptPrefix(trimmed));
      // Direct match against option text (symbol-safe first, then normalized compact with/without leading "A) " / "أ- ")
      const directIdx = list.findIndex((o) => {
        const osym = normalizeSymbolSafeOption(String(o || ''));
        const osymStrip = normalizeSymbolSafeOption(stripOptPrefix(String(o || '')));
        const oc = normalizeCompactText(String(o || ''));
        const os = normalizeCompactText(stripOptPrefix(String(o || '')));
        return (
          (symVal && (osym === symVal || osymStrip === symVal)) ||
          (symStripped && (osym === symStripped || osymStrip === symStripped)) ||
          (cleanCompact && (oc === cleanCompact || os === cleanCompact)) ||
          (strippedCompact && (oc === strippedCompact || os === strippedCompact))
        );
      });
      if (directIdx >= 0) return directIdx;
      // Letter key ("A"-"D", "أ"-"د")
      const letterMap: Record<string, number> = {
        a: 0, b: 1, c: 2, d: 3, e: 4, f: 5,
        'أ': 0, 'ا': 0, 'ب': 1, 'ج': 2, 'د': 3, 'ه': 4, 'هـ': 4
      };
      const lower = trimmed.replace(/[().:\-\s]/g, '').toLowerCase();
      if (lower in letterMap && letterMap[lower] < list.length) {
        return letterMap[lower];
      }
      // Numeric index ("0"-"3" or 1-based "1"-"4" when matching length)
      if (/^\d+$/.test(lower)) {
        const num = Number(lower);
        if (num >= 0 && num < list.length) return num;
        if (num >= 1 && num <= list.length) return num - 1;
      }
      return -1;
    };

    const opts = Array.isArray(q.options) ? q.options : [];
    const optsAr = Array.isArray(q.optionsAr) ? q.optionsAr : [];
    const optsEn = Array.isArray(q.optionsEn) ? q.optionsEn : [];
    let ok = allCorrectKeys.some((keyVal) => {
      const sk = normalizeSymbolSafeOption(keyVal);
      const skStrip = normalizeSymbolSafeOption(stripOptPrefix(keyVal));
      const ss = normalizeSymbolSafeOption(studentAns);
      const ssStrip = normalizeSymbolSafeOption(stripOptPrefix(studentAns));
      return (
        (ss.length > 0 && sk.length > 0 && (ss === sk || ssStrip === skStrip)) ||
        (normalizeCompactText(studentAns).length > 0 &&
          (normalizeCompactText(studentAns) === normalizeCompactText(keyVal) ||
            normalizeCompactText(stripOptPrefix(studentAns)) === normalizeCompactText(stripOptPrefix(keyVal))))
      );
    });
    if (!ok && (opts.length > 0 || optsAr.length > 0 || optsEn.length > 0)) {
      const stuIdx =
        resolveOptIdx(studentAns, opts) >= 0
          ? resolveOptIdx(studentAns, opts)
          : resolveOptIdx(studentAns, optsAr) >= 0
          ? resolveOptIdx(studentAns, optsAr)
          : resolveOptIdx(studentAns, optsEn);
      if (stuIdx >= 0) {
        ok = allCorrectKeys.some((keyVal) => {
          const keyIdx =
            resolveOptIdx(keyVal, opts) >= 0
              ? resolveOptIdx(keyVal, opts)
              : resolveOptIdx(keyVal, optsAr) >= 0
              ? resolveOptIdx(keyVal, optsAr)
              : resolveOptIdx(keyVal, optsEn);
          return keyIdx >= 0 && keyIdx === stuIdx;
        });
      }
    }
    // Dynamic Arabic/English translator fallback: handles models (e.g. Grade 4/5/6) whose Arabic options
    // were generated dynamically by localizeExamQuestionsAndMeta without static optionsAr on the raw question.
    if (!ok && studentAns.length > 0) {
      try {
        const locAr = localizeSingleQuestion(q, 'ar');
        const dynOptsAr: string[] = Array.isArray(locAr?.options) ? locAr.options : [];
        const dynKeyAr = String(locAr?.correctAnswerAr || locAr?.correctAnswer || '').trim();
        if (dynKeyAr) {
          const ss = normalizeSymbolSafeOption(studentAns);
          const sk = normalizeSymbolSafeOption(dynKeyAr);
          if ((ss && sk && ss === sk) || (normalizeCompactText(studentAns) && normalizeCompactText(studentAns) === normalizeCompactText(dynKeyAr))) {
            ok = true;
          }
        }
        if (!ok && dynOptsAr.length > 0 && opts.length > 0) {
          const dynStuIdx = resolveOptIdx(studentAns, dynOptsAr);
          if (dynStuIdx >= 0) {
            ok = allCorrectKeys.some((keyVal) => {
              const keyIdx = resolveOptIdx(keyVal, opts);
              return keyIdx >= 0 && keyIdx === dynStuIdx;
            });
          }
        }
      } catch {
        // Non-fatal fallback guard
      }
    }
    return {
      isCorrect: ok,
      marksEarned: ok ? qMarks : 0,
      marksTotal: qMarks,
      matchedKeywords: [],
      missingKeywords: [],
      feedback: ok ? 'إجابة صحيحة وموفقة ✅' : 'إجابة خاطئة'
    };
  }

  // Open / Complete / Essay ("fill_blanks" or "short_answer" or "scientific_term" or "correct_underlined")
  const allOpenKeys = [correctAns, String(q.correctAnswerAr || '').trim(), String(q.correctAnswerEn || '').trim()].filter(Boolean);
  if (/[\u0600-\u06FF]/.test(studentAns)) {
    try {
      const locAr = localizeSingleQuestion(q, 'ar');
      const dynAr = String(locAr?.correctAnswerAr || locAr?.correctAnswer || '').trim();
      if (dynAr) allOpenKeys.push(dynAr);
    } catch {}
  }
  const alternatives = Array.from(
    new Set(
      allOpenKeys
        .flatMap((k) => k.split(/\s*\|\s*/))
        .map((s) => s.trim())
        .filter(Boolean)
    )
  );

  const compactStu = normalizeCompactText(studentAns);
  const directAltMatch = alternatives.some(alt => {
    const compactAlt = normalizeCompactText(alt);
    if (!compactAlt) return false;
    return (
      compactStu === compactAlt ||
      compactStu.includes(compactAlt) ||
      (compactStu.length >= 3 && compactAlt.includes(compactStu) && compactStu.length >= compactAlt.length * 0.55) ||
      areTokensSimilar(studentAns, alt)
    );
  });

  const configuredKeywords =
    Array.isArray(q.keywords) && q.keywords.length > 0
      ? q.keywords.map(k => String(k).trim()).filter(Boolean)
      : extractFallbackKeywords(correctAns);

  if (directAltMatch) {
    return {
      isCorrect: true,
      marksEarned: qMarks,
      marksTotal: qMarks,
      matchedKeywords: configuredKeywords,
      missingKeywords: [],
      feedback: 'إجابة صحيحة ومطابقة للمعنى والكلمات المفتاحية ✅'
    };
  }

  // Check curriculum multi-item & property-aware context match
  const contextHit = matchCurriculumContextAnswer(q, studentAns);
  if (contextHit?.matched) {
    return {
      isCorrect: true,
      marksEarned: qMarks,
      marksTotal: qMarks,
      matchedKeywords: configuredKeywords.length > 0 ? [configuredKeywords[0]] : [],
      missingKeywords: [],
      feedback: contextHit.reason
    };
  }

  if (configuredKeywords.length > 0) {
    const matchedKeywords: string[] = [];
    const missingKeywords: string[] = [];
    for (const kw of configuredKeywords) {
      if (matchKeywordSpec(studentAns, kw)) {
        matchedKeywords.push(kw);
      } else {
        missingKeywords.push(kw);
      }
    }

    const ratio = matchedKeywords.length / configuredKeywords.length;
    // Also check generous token-overlap with the model answer words (EN or AR)
    const modelWords = extractFallbackKeywords(correctAns.replace(/\|/g, ' '));
    const stuWords = normalizeExamTokenText(studentAns).split(/\s+/).filter(w => w.length >= 3 && !STOP_WORDS.has(w));
    const overlapCount = modelWords.filter(mw => stuWords.some(sw => areTokensSimilar(sw, mw))).length;
    const overlapRatio = modelWords.length > 0 ? overlapCount / modelWords.length : 0;

    // Extra lenient meaning-first credit: full marks when core idea or >= 25% of keys/words match (typos/grammar ignored)
    if (
      ratio >= 0.25 ||
      overlapRatio >= 0.4 ||
      (matchedKeywords.length >= 1 && configuredKeywords.length <= 5) ||
      matchedKeywords.length >= 2 ||
      (qType === 'scientific_term' && overlapCount >= 1) ||
      (qType === 'correct_underlined' && overlapCount >= 1)
    ) {
      return {
        isCorrect: true,
        marksEarned: qMarks,
        marksTotal: qMarks,
        matchedKeywords: matchedKeywords.length > 0 ? matchedKeywords : modelWords.slice(0, 2),
        missingKeywords,
        feedback: `تم اعتماد الإجابة بنجاح وفق المعنى القريب والكلمات المفتاحية وتجاوز الأخطاء الإملائية واللغوية ✅`
      };
    }

    // Generous partial credit whenever a related concept token appears in an open answer
    if (matchedKeywords.length >= 1 || overlapCount >= 1) {
      const partialMarks = Math.max(0.5, Math.round(qMarks * 0.75 * 2) / 2);
      return {
        isCorrect: false,
        marksEarned: Math.min(qMarks, partialMarks),
        marksTotal: qMarks,
        matchedKeywords,
        missingKeywords,
        feedback: `إجابة قريبة جداً من المعنى المطلوب — تم منح درجة جزئية تشجيعية (${partialMarks}/${qMarks})`
      };
    }

    return {
      isCorrect: false,
      marksEarned: 0,
      marksTotal: qMarks,
      matchedKeywords,
      missingKeywords,
      feedback: `لم يتم العثور على الكلمات المفتاحية المطلوبة: ${configuredKeywords.join('، ')}`
    };
  }

  return {
    isCorrect: false,
    marksEarned: 0,
    marksTotal: qMarks,
    matchedKeywords: [],
    missingKeywords: [],
    feedback: ''
  };
}

