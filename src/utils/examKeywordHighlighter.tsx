import React, { useState } from 'react';
import {
  extractQuestionSourceMeta,
  parseDualExplanation,
  translateTechnicalArabicToEnglish,
  translateTechnicalEnglishToArabic
} from './bilingualExamTranslator';
import { cleanRedundantExplanation, lookupPrebakedBilingual } from '../data/prebakedBilingualExams';

interface KeywordGroup {
  id: string;
  terms: string[];
  colorClass: string;
  printStyle: React.CSSProperties;
  hintAr: string;
}

// Comprehensive English -> Arabic ICT & Academic Word Dictionary (hover or tap any English word!)
export const EN_TO_AR_WORD_DICT: Record<string, string> = {
  // Question verbs & structure words
  which: 'أيّ / ما هو',
  what: 'ما / ماذا',
  where: 'أين',
  when: 'متى',
  who: 'مَن',
  why: 'لماذا',
  how: 'كيف',
  mention: 'اذكر',
  explain: 'اشرح / وضّح',
  define: 'عرّف',
  choose: 'اختر',
  select: 'حدّد / اختر',
  complete: 'أكمل',
  answer: 'أجب',
  true: 'صح',
  false: 'خطأ',
  correct: 'صحيح',
  wrong: 'خطأ',
  right: 'صواب',
  following: 'التالي / التالية',
  sentence: 'جملة',
  sentences: 'جمل',
  statement: 'عبارة',
  two: 'اثنان / علامتان',
  signs: 'علامات',
  help: 'يساعد',
  helps: 'يساعد',
  identify: 'يتعرّف على / يحدّد',
  purpose: 'الغرض / الهدف',
  between: 'بين',
  inside: 'داخل',
  outside: 'خارج',
  over: 'عبر',
  through: 'من خلال',
  using: 'باستخدام',
  use: 'يستخدم',
  uses: 'يستخدم',
  used: 'مُستخدم',
  make: 'يصنع / ينشئ',
  makes: 'يجعل / يصنع',
  create: 'ينشئ',
  creating: 'إنشاء',
  calculate: 'يحسب',
  calculates: 'يحسب',
  total: 'المجموع / الإجمالي',
  equal: 'يساوي',
  equals: 'يساوي',
  mean: 'يعني',
  stands: 'يرمز إلى / يختصر',
  called: 'يُسمى',
  known: 'معروف بـ',
  instead: 'بدلاً من',
  generally: 'عموماً / بشكل عام',
  faster: 'أسرع',
  slower: 'أبطأ',
  slow: 'بطيء',
  fast: 'سريع',
  stable: 'مستقر / ثابت',
  safer: 'أكثر أماناً',
  secure: 'آمن',
  security: 'الأمان',
  private: 'خاص / مغلق',
  public: 'عام',
  restricted: 'مقتصر على',
  exclusively: 'حصرياً',
  single: 'واحد / مفرد',
  same: 'نفس',
  different: 'مختلف',
  forget: 'ينسى',
  common: 'شائع',
  problem: 'مشكلة',
  problems: 'مشكلات',
  fix: 'يُصلح / يحل',
  restart: 'إعادة تشغيل',
  arrange: 'يرتب',
  alphabetically: 'أبجدياً',
  feature: 'ميزة / خاصية',
  tool: 'أداة',
  tools: 'أدوات',
  based: 'مستند إلى / مبني على',
  person: 'شخص',
  "person's": 'الشخص',
  experiences: 'خبرات / تجارب',
  point: 'نقطة / وجهة',
  view: 'نظر / رؤية',

  // Renewable Energy / Science / General Terms (from screenshot & lessons)
  geothermal: 'الطاقة الحرارية الأرضية',
  energy: 'طاقة',
  earth: 'الأرض',
  "earth's": 'الأرض',
  internal: 'داخلي / باطنية',
  heat: 'حرارة',
  generate: 'يولّد',
  generates: 'يولّد',
  electricity: 'كهرباء',
  solar: 'شمسي',
  wind: 'رياح',
  hydropower: 'طاقة مائية',

  // ICT Hardware, Devices & Networks
  computer: 'كمبيوتر / حاسوب',
  laptop: 'كمبيوتر محمول (لابتوب)',
  device: 'جهاز',
  devices: 'أجهزة',
  hardware: 'المكونات المادية',
  software: 'البرمجيات',
  program: 'برنامج',
  application: 'تطبيق',
  operating: 'تشغيل',
  system: 'نظام',
  interface: 'واجهة تفاعل',
  user: 'المستخدم',
  users: 'المستخدمون',
  cpu: 'وحدة المعالجة المركزية',
  processor: 'المعالج',
  cycles: 'دورات',
  executes: 'ينفذ',
  second: 'ثانية',
  gigahertz: 'جيجا هرتز',
  ghz: 'جيجا هرتز',
  memory: 'ذاكرة',
  storage: 'تخزين',
  space: 'مساحة',
  unit: 'وحدة',
  measure: 'يقيس',
  measures: 'يقيس',
  speed: 'سرعة',
  bit: 'بت (أصغر وحدة)',
  bits: 'بتات',
  byte: 'بايت (٨ بت)',
  bytes: 'بايت',
  kilobyte: 'كيلوبايت',
  megabyte: 'ميجابايت',
  megabytes: 'ميجابايت',
  gigabyte: 'جيجابايت',
  terabyte: 'تيرابايت',
  mbps: 'ميجابت في الثانية',
  character: 'حرف أو رمز واحد',
  enough: 'كافٍ',
  store: 'يخزن / يحفظ',
  cable: 'كابل / سلك',
  wire: 'سلك',
  wired: 'سلكي',
  wireless: 'لاسلكي',
  hdmi: 'كابل صوت وصورة عالي الدقة',
  transmits: 'ينقل',
  'high-definition': 'عالي الدقة',
  audio: 'صوت',
  video: 'فيديو / صورة',
  screen: 'شاشة',
  monitor: 'شاشة العرض',
  keyboard: 'لوحة المفاتيح',
  mouse: 'الفأرة',
  scanner: 'الماسح الضوئي (لإدخال الصور)',
  printer: 'الطابعة',
  speakers: 'مكبرات الصوت',
  headphones: 'سماعات الرأس',
  input: 'إدخال',
  output: 'إخراج',
  photos: 'صور',
  drawings: 'رسومات',
  braille: 'طريقة برايل (لقراءة المكفوفين)',
  blind: 'المكفوفين',
  visually: 'بصرياً',
  impaired: 'ضعاف البصر',

  // Networks & Cloud
  network: 'شبكة',
  networks: 'شبكات',
  internet: 'الإنترنت (شبكة عامة)',
  intranet: 'الإنترانت (شبكة داخلية مغلقة)',
  router: 'الراوتر (جهاز التوجيه)',
  gateway: 'بوابة ربط',
  modem: 'المودم',
  switch: 'المحول الشبكي',
  ethernet: 'كابل شبكة إيثرنت',
  wifi: 'واي فاي',
  'wi-fi': 'واي فاي',
  bluetooth: 'بلوتوث (لاسلكي قصير المدى)',
  'short-range': 'قصير المدى',
  link: 'يربط',
  connect: 'يوصل / يربط',
  connects: 'يوصل / يربط',
  connection: 'اتصال',
  isp: 'مزود خدمة الإنترنت',
  provider: 'مزود الخدمة',
  cloud: 'السحابة / الحوسبة السحابية',
  model: 'نموذج',
  providing: 'توفير / تقديم',
  digital: 'رقمي / رقمية',
  services: 'خدمات',
  service: 'خدمة',
  iot: 'إنترنت الأشياء',
  smart: 'ذكي',
  household: 'منزلي',
  fridge: 'ثلاجة',
  speaker: 'مكبر صوت',
  download: 'تحميل',
  downloads: 'التحميلات',

  // Office, Files & Web
  word: 'برنامج الوورد (لكتابة التقارير)',
  excel: 'برنامج إكسل (للجداول الحسابية)',
  powerpoint: 'برنامج العروض التقديمية',
  reports: 'تقارير',
  formal: 'رسمي',
  write: 'يكتب',
  spreadsheets: 'جداول حسابية',
  formula: 'معادلة / صيغة',
  cells: 'خلايا',
  sort: 'فرز / ترتيب',
  folder: 'مجلد',
  folders: 'مجلدات',
  'sub-folders': 'مجلدات فرعية',
  main: 'رئيسي',
  organize: 'ينظم',
  categorize: 'يصنف',
  find: 'يجد / يعثر على',
  files: 'ملفات',
  quickly: 'بسرعة',
  easily: 'بسهولة',
  qr: 'رمز الاستجابة السريعة',
  code: 'رمز / كود',
  scanned: 'ممسوح ضوئياً',
  smartphone: 'هاتف ذكي',
  camera: 'كاميرا',
  webpage: 'صفحة ويب',
  information: 'معلومات',
  egyptian: 'مصري',
  library: 'مكتبة',
  trusted: 'موثوق',
  scientific: 'علمي',
  educational: 'تعليمي',
  sources: 'مصادر',
  ekb: 'بنك المعرفة المصري',
  facts: 'حقائق',
  opinions: 'آراء',

  // Digital Safety, Cyber & Copyright
  copyright: 'حقوق النشر والملكية الفكرية',
  letter: 'حرف',
  circle: 'دائرة',
  international: 'دولي / عالمي',
  symbol: 'رمز',
  protect: 'يحمي',
  protection: 'حماية',
  legal: 'قانوني',
  creators: 'المبدعون / المؤلفون',
  works: 'أعمال',
  phishing: 'التصيد الاحتيالي',
  smishing: 'التصيد عبر الرسائل النصية',
  attempts: 'محاولات',
  sent: 'مُرسلة',
  text: 'نص / نصية',
  messages: 'رسائل',
  email: 'بريد إلكتروني',
  fake: 'مزيف / وهمي',
  scam: 'احتيالي / نصب',
  website: 'موقع إلكتروني',
  websites: 'مواقع إلكترونية',
  shopping: 'تسوق',
  prize: 'جائزة',
  prizes: 'جوائز',
  reward: 'مكافأة',
  hackers: 'المخترقون',
  steal: 'يسرق',
  password: 'كلمة المرور',
  accounts: 'حسابات',
  online: 'عبر الإنترنت',
  authentication: 'المصادقة / التحقق من الهوية',
  'multi-factor': 'متعدد العوامل',
  methods: 'طرق',
  confirm: 'تأكيد',
  identity: 'الهوية',
  logging: 'تسجيل الدخول',
  gps: 'نظام تحديد المواقع العالمي',
  gpr: 'الرادار المخترق للأرض',
  magnetometer: 'مقياس المغناطيسية',
  satellites: 'الأقمار الصناعية',
  cyberbullying: 'التنمر الإلكتروني'
};

export function lookupEnglishWordArabicMeaning(word: string): string | null {
  const clean = String(word || '').trim().toLowerCase().replace(/^[^a-z0-9'-]+|[^a-z0-9'-]+$/gi, '');
  if (!clean || clean.length < 2) return null;
  if (EN_TO_AR_WORD_DICT[clean]) return EN_TO_AR_WORD_DICT[clean];

  // Try stripping 's / plural s / es / ing / ed
  const withoutPossessive = clean.replace(/['’]s$/, '');
  if (EN_TO_AR_WORD_DICT[withoutPossessive]) return EN_TO_AR_WORD_DICT[withoutPossessive];

  if (clean.endsWith('s') && clean.length > 3) {
    const sing1 = clean.slice(0, -1);
    if (EN_TO_AR_WORD_DICT[sing1]) return EN_TO_AR_WORD_DICT[sing1];
    if (clean.endsWith('es') && clean.length > 4) {
      const sing2 = clean.slice(0, -2);
      if (EN_TO_AR_WORD_DICT[sing2]) return EN_TO_AR_WORD_DICT[sing2];
    }
  }
  if (clean.endsWith('ed') && clean.length > 4) {
    const stem = clean.slice(0, -2);
    if (EN_TO_AR_WORD_DICT[stem]) return EN_TO_AR_WORD_DICT[stem];
    if (EN_TO_AR_WORD_DICT[stem + 'e']) return EN_TO_AR_WORD_DICT[stem + 'e'];
  }
  if (clean.endsWith('ing') && clean.length > 5) {
    const stem = clean.slice(0, -3);
    if (EN_TO_AR_WORD_DICT[stem]) return EN_TO_AR_WORD_DICT[stem];
    if (EN_TO_AR_WORD_DICT[stem + 'e']) return EN_TO_AR_WORD_DICT[stem + 'e'];
  }
  return null;
}

const CLIENT_WORD_HOVER_CACHE = new Map<string, string>();
const IN_FLIGHT_HOVER_WORDS = new Map<string, Promise<string>>();

export async function fetchHoverWordTranslation(wordText: string, contextText?: string): Promise<string> {
  const key = wordText.trim().toLowerCase();
  if (!key) return '';
  if (CLIENT_WORD_HOVER_CACHE.has(key)) return CLIENT_WORD_HOVER_CACHE.get(key) || '';
  if (IN_FLIGHT_HOVER_WORDS.has(key)) return IN_FLIGHT_HOVER_WORDS.get(key)!;

  const promise = (async () => {
    try {
      const resp = await fetch('/api/exams/translate-hover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: wordText.trim(),
          context: String(contextText || '').slice(0, 260)
        })
      });
      const data = await resp.json().catch(() => null);
      const tr = String(data?.translation || '').trim();
      if (tr) {
        CLIENT_WORD_HOVER_CACHE.set(key, tr);
        return tr;
      }
    } catch {
      // silent
    } finally {
      IN_FLIGHT_HOVER_WORDS.delete(key);
    }
    return '';
  })();

  IN_FLIGHT_HOVER_WORDS.set(key, promise);
  return promise;
}

export function getCachedHoverTranslation(text: string): string {
  const k = String(text || '').trim().toLowerCase();
  return k ? (CLIENT_WORD_HOVER_CACHE.get(k) || '') : '';
}

/**
 * Clean full-option translation tooltip rendered inside any choice button (MCQ / T-F / Word Bank).
 * Zero competing word popovers; translates pre-baked options instantly or falls back to local/cached translation on hover.
 */
export const OptionTranslationBadge: React.FC<{
  optionText: string;
  counterpartText?: string;
  isUiEn: boolean;
  contextText?: string;
  hovered?: boolean;
  groupHoverClass?: string;
}> = ({
  optionText,
  counterpartText,
  isUiEn,
  contextText,
  hovered = false,
  groupHoverClass = 'group-hover/opt:opacity-100 group-focus-visible/opt:opacity-100'
}) => {
  const raw = String(optionText || '').trim();
  const explicit = String(counterpartText || '').trim();
  const localResolved = React.useMemo(() => {
    if (explicit && explicit.toLowerCase() !== raw.toLowerCase()) return explicit;
    if (!raw) return '';
    const hasArabic = /[\u0600-\u06FF]/.test(raw);
    const hasEnglish = /[A-Za-z]{2,}/.test(raw);
    if (hasEnglish && !hasArabic) {
      const phraseAr = translateTechnicalEnglishToArabic(raw);
      if (phraseAr && phraseAr.toLowerCase() !== raw.toLowerCase() && /[\u0600-\u06FF]/.test(phraseAr)) {
        return phraseAr;
      }
      const singleAr = lookupEnglishWordArabicMeaning(raw);
      if (singleAr) return singleAr;
    } else if (hasArabic) {
      const phraseEn = translateTechnicalArabicToEnglish(raw);
      if (phraseEn && phraseEn.toLowerCase() !== raw.toLowerCase() && /[A-Za-z]{2,}/.test(phraseEn)) {
        return phraseEn;
      }
    }
    return getCachedHoverTranslation(raw);
  }, [explicit, raw, isUiEn]);

  const [lazyText, setLazyText] = React.useState<string>(() => getCachedHoverTranslation(raw));

  React.useEffect(() => {
    if (!hovered) return;
    if (localResolved && localResolved.toLowerCase() !== raw.toLowerCase()) return;
    if (!raw || raw.length < 2) return;
    let cancelled = false;
    fetchHoverWordTranslation(raw, contextText).then((tr) => {
      if (!cancelled && tr && tr.toLowerCase() !== raw.toLowerCase()) {
        setLazyText(tr);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [hovered, localResolved, raw, contextText]);

  const finalTranslation = (localResolved || lazyText || '').trim();
  if (!finalTranslation || finalTranslation.toLowerCase() === raw.toLowerCase()) {
    return null;
  }

  return (
    <span
      dir={/[\u0600-\u06FF]/.test(finalTranslation) ? 'rtl' : 'ltr'}
      role="tooltip"
      className={`nagah-no-print pointer-events-none transition-all duration-150 absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 z-[160] px-3 py-1.5 rounded-xl bg-slate-950 text-amber-200 text-xs font-black shadow-2xl border-2 border-amber-400/75 max-w-[260px] w-max whitespace-normal text-center leading-snug ${
        hovered ? 'opacity-100 translate-y-0 scale-100' : `opacity-0 translate-y-1 scale-95 ${groupHoverClass}`
      }`}
    >
      {finalTranslation}
    </span>
  );
};

const WordTranslatorToken: React.FC<{
  wordText: string;
  meaningAr?: string | null;
  contextText?: string;
  highlightClass?: string;
  hintAr?: string;
  hoverOnly?: boolean;
}> = ({ wordText, meaningAr, contextText, highlightClass, hintAr, hoverOnly }) => {
  const [pinnedOpen, setPinnedOpen] = useState(false);
  const [hoverOpen, setHoverOpen] = useState(false);
  const [remoteMeaning, setRemoteMeaning] = useState<string>(() => {
    return CLIENT_WORD_HOVER_CACHE.get(wordText.trim().toLowerCase()) || '';
  });
  const [loadingMeaning, setLoadingMeaning] = useState(false);

  const resolvedMeaning = meaningAr || remoteMeaning;

  const ensureMeaningLoaded = () => {
    if (resolvedMeaning || loadingMeaning) return;
    setLoadingMeaning(true);
    fetchHoverWordTranslation(wordText, contextText).then((tr) => {
      if (tr) setRemoteMeaning(tr);
      setLoadingMeaning(false);
    });
  };

  const isVisible = pinnedOpen || hoverOpen;

  return (
    <span
      className="relative inline group/word"
      onMouseEnter={() => {
        setHoverOpen(true);
        ensureMeaningLoaded();
      }}
      onMouseLeave={() => {
        setHoverOpen(false);
        if (pinnedOpen) setPinnedOpen(false);
      }}
      onClick={
        hoverOnly
          ? undefined
          : (e) => {
              // Allow tapping on touch devices to show/hide meaning without interfering with parent clicks
              e.stopPropagation();
              ensureMeaningLoaded();
              setPinnedOpen(prev => !prev);
            }
      }
    >
      <span
        className={
          highlightClass
            ? `${highlightClass} cursor-help hover:underline decoration-dotted underline-offset-4`
            : 'hover:text-sky-600 dark:hover:text-sky-300 hover:underline decoration-sky-400/75 decoration-dotted underline-offset-4 cursor-help transition-colors'
        }
      >
        {wordText}
      </span>
      <span
        dir="rtl"
        role="tooltip"
        className={`pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 z-[95] whitespace-nowrap px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-bold shadow-xl border border-sky-400/50 transition-all duration-150 ${
          isVisible
            ? 'opacity-100 translate-y-0 scale-100'
            : 'opacity-0 translate-y-1 scale-95'
        }`}
      >
        <span className="text-sky-300 font-mono text-[11px] ml-1.5">{wordText}:</span>
        <span>{resolvedMeaning || (loadingMeaning ? 'جاري الترجمة...' : 'اضغط للترجمة')}</span>
        {hintAr && (!resolvedMeaning || !resolvedMeaning.includes(hintAr)) && (
          <span className="block text-[10px] text-amber-300 font-normal mt-0.5 max-w-[240px] whitespace-normal text-right">
            {hintAr}
          </span>
        )}
      </span>
    </span>
  );
};

// Clean inline color-coded Answer-Key memory clues (no per-word rectangular boxes)
const KEYWORD_GROUPS: KeywordGroup[] = [
  {
    id: 'm_rule',
    terms: ['magnetometer', 'magnetic field', 'magnetic', 'metal', 'metals', 'measure', 'measures', 'detect', 'underground'],
    colorClass: 'text-emerald-700 dark:text-emerald-300 font-black',
    printStyle: { color: '#047857', fontWeight: 900 },
    hintAr: 'قاعدة حرف M: Magnetometer يقيس المجال المغناطيسي لاكتشاف المعادن'
  },
  {
    id: 'spam_rule',
    terms: ['unwanted message', 'unwanted messages', 'unwanted email', 'unwanted emails', 'spam', 'junk mail', 'رسائل مزعجة', 'رسالة غير مرغوب فيها'],
    colorClass: 'text-rose-700 dark:text-rose-300 font-black',
    printStyle: { color: '#be123c', fontWeight: 900 },
    hintAr: 'الرسائل غير المرغوب فيها (Unwanted message) = Spam'
  },
  {
    id: 'port_rule',
    terms: ['port', 'ports', 'hole', 'plug', 'plugs', 'slot', 'connect to the internet', 'المنفذ', 'فتحة'],
    colorClass: 'text-amber-700 dark:text-amber-300 font-black',
    printStyle: { color: '#92400e', fontWeight: 900 },
    hintAr: 'الفتحة (Hole) التي نوصل بها الكابل = Port'
  },
  {
    id: 'gpr_gps_rule',
    terms: ['ground penetrating radar', 'gpr', 'buried', 'non-metallic', 'global positioning system', 'gps', 'satellites', 'satellite', 'location'],
    colorClass: 'text-indigo-700 dark:text-indigo-300 font-black',
    printStyle: { color: '#4338ca', fontWeight: 900 },
    hintAr: 'GPR للأشياء المدفونة، و GPS لتحديد المواقع بالأقمار الصناعية'
  },
  {
    id: 'network_rule',
    terms: ['ethernet', 'cable', 'wi-fi', 'wifi', 'wireless', 'bluetooth', 'router', 'intranet', 'internet', 'lan', 'كابل إيثرنت', 'بلوتوث', 'واي فاي'],
    colorClass: 'text-sky-700 dark:text-sky-300 font-black',
    printStyle: { color: '#0369a1', fontWeight: 900 },
    hintAr: 'مصطلح خاص بالشبكات والتوصيل'
  },
  {
    id: 'security_rule',
    terms: ['password', 'phishing', 'smishing', 'malware', 'virus', 'cyberbullying', 'firewall', 'hacker', 'hackers', 'encryption', 'copyright', 'backup', 'التصيد', 'التنمر', 'كلمة المرور', 'النسخ الاحتياطي'],
    colorClass: 'text-purple-700 dark:text-purple-300 font-black',
    printStyle: { color: '#6b21a8', fontWeight: 900 },
    hintAr: 'مصطلح خاص بالأمان الرقمي وحماية البيانات'
  },
  {
    id: 'hardware_rule',
    terms: ['cpu', 'central processing unit', 'ram', 'rom', 'bit', 'byte', 'input', 'output', 'scanner', 'printer', 'keyboard', 'screen', 'flash memory', 'وحدة المعالجة'],
    colorClass: 'text-cyan-700 dark:text-cyan-300 font-black',
    printStyle: { color: '#155e75', fontWeight: 900 },
    hintAr: 'مصطلح خاص بمكونات الكمبيوتر والذاكرة'
  }
];

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Renders question text with clean inline keyword emphasis AND instant hover/tap
 * Arabic translation tooltips on English words during interactive screen solving.
 */
export function renderHighlightedQuestionText(
  text: string,
  customKeywords?: string[],
  options?: { printMode?: boolean; enabled?: boolean; stripMetaHeader?: boolean; hoverOnly?: boolean; includeMemoryHints?: boolean }
): React.ReactNode {
  const cleanedRaw = options?.stripMetaHeader === false
    ? String(text || '')
    : extractQuestionSourceMeta(String(text || '')).cleanQuestionText;
  const raw = cleanedRaw;
  if (!raw || options?.enabled === false) return raw;

  const termMeta = new Map<string, { colorClass: string; printStyle: React.CSSProperties; hintAr: string }>();

  if (Array.isArray(customKeywords)) {
    for (const kw of customKeywords) {
      const cleaned = String(kw || '').trim();
      if (cleaned.length >= 2) {
        termMeta.set(cleaned.toLowerCase(), {
          colorClass: 'text-orange-700 dark:text-orange-300 font-black',
          printStyle: { color: '#9a3412', fontWeight: 900 },
          hintAr: 'كلمة مفتاحية محددة من المعلم'
        });
      }
    }
  }

  for (const grp of KEYWORD_GROUPS) {
    for (const t of grp.terms) {
      const k = t.toLowerCase();
      if (!termMeta.has(k)) {
        termMeta.set(k, {
          colorClass: grp.colorClass,
          printStyle: grp.printStyle,
          hintAr: grp.hintAr
        });
      }
    }
  }

  // Print Mode: render clean inline spans without hover DOM clutter
  if (options?.printMode) {
    const allTerms = Array.from(termMeta.keys()).sort((a, b) => b.length - a.length);
    if (allTerms.length === 0) return raw;
    const patternStr = allTerms
      .map(t => (/^[a-z0-9\s\-]+$/i.test(t) ? `\\b${escapeRegex(t)}\\b` : escapeRegex(t)))
      .join('|');
    try {
      const regex = new RegExp(`(${patternStr})`, 'gi');
      const parts = raw.split(regex);
      if (parts.length <= 1) return raw;
      return parts.map((part, idx) => {
        const meta = termMeta.get(part.toLowerCase());
        if (!meta) return <React.Fragment key={idx}>{part}</React.Fragment>;
        return <span key={idx} style={meta.printStyle}>{part}</span>;
      });
    } catch {
      return raw;
    }
  }

  // Interactive Screen Mode: keyword highlights + seamless inline hover/tap Arabic tooltip on ANY English word!
  const allTerms = Array.from(termMeta.keys()).sort((a, b) => b.length - a.length);
  const patternStr = allTerms
    .map(t => (/^[a-z0-9\s\-]+$/i.test(t) ? `\\b${escapeRegex(t)}\\b` : escapeRegex(t)))
    .join('|');

  let regex: RegExp | null = null;
  if (patternStr) {
    try {
      regex = new RegExp(`(${patternStr})`, 'gi');
    } catch {
      regex = null;
    }
  }

  const renderPlainSegmentWithWordTooltips = (segment: string, keyPrefix: string) => {
    // Wrap ALL English words cleanly inline (no per-word boxes) with instant local dict or cached server hover translation
    const wordTokens = segment.split(/([A-Za-z][A-Za-z'’-]{1,})/g);
    if (wordTokens.length <= 1) return <React.Fragment key={keyPrefix}>{segment}</React.Fragment>;
    return wordTokens.map((tok, wIdx) => {
      if (/^[A-Za-z][A-Za-z'’-]{1,}$/.test(tok)) {
        const meaning = lookupEnglishWordArabicMeaning(tok);
        return (
          <WordTranslatorToken
            key={`${keyPrefix}-w-${wIdx}`}
            wordText={tok}
            meaningAr={meaning}
            contextText={raw}
            hoverOnly={options?.hoverOnly}
          />
        );
      }
      return <React.Fragment key={`${keyPrefix}-t-${wIdx}`}>{tok}</React.Fragment>;
    });
  };

  if (!regex) {
    return renderPlainSegmentWithWordTooltips(raw, 'root');
  }

  const parts = raw.split(regex);
  return parts.map((part, idx) => {
    if (!part) return null;
    const meta = termMeta.get(part.toLowerCase());
    if (meta) {
      const pureMeaning =
        lookupEnglishWordArabicMeaning(part) ||
        translateTechnicalEnglishToArabic(part);
      const safeMeaning =
        pureMeaning && pureMeaning.toLowerCase() !== part.toLowerCase()
          ? pureMeaning
          : options?.includeMemoryHints
          ? meta.hintAr
          : null;
      return (
        <WordTranslatorToken
          key={`kw-${idx}`}
          wordText={part}
          meaningAr={safeMeaning}
          contextText={raw}
          highlightClass={meta.colorClass}
          hintAr={options?.includeMemoryHints && safeMeaning !== meta.hintAr ? meta.hintAr : undefined}
          hoverOnly={options?.hoverOnly}
        />
      );
    }
    return <React.Fragment key={`seg-${idx}`}>{renderPlainSegmentWithWordTooltips(part, `seg-${idx}`)}</React.Fragment>;
  });
}

/**
 * Returns a clear Arabic explanation & question comprehension guide — uses stored Arabic
 * explanation first, enriches English explanations with Arabic meaning, or produces
 * smart curriculum + word-by-word Arabic guidance so students never have to ask!
 */
export function resolveArabicQuestionExplanation(q: {
  questionText?: string;
  explanation?: string;
  correctAnswer?: string;
  keywords?: string[];
}): string {
  const stored = String(q?.explanation || '').trim();
  if (stored && stored.length > 4 && /[\u0600-\u06FF]/.test(stored)) {
    return stored;
  }

  const txt = `${q?.questionText || ''} ${q?.correctAnswer || ''}`.toLowerCase();

  if (txt.includes('geothermal')) {
    return 'معنى السؤال: الطاقة الحرارية الأرضية (Geothermal energy) تستفيد من الحرارة الداخلية لباطن الأرض (Earth\'s internal heat) لتوليد الكهرباء (Generate electricity) كطاقة متجددة نظيفة.';
  }
  if (txt.includes('operating system') || (txt.includes('interface') && txt.includes('hardware') && txt.includes('software'))) {
    return 'معنى السؤال: نظام التشغيل (Operating System مثل Windows أو Android) هو الوسيط أو الواجهة (Interface) التي تربط بين المستخدم والكمبيوتر (Hardware) والبرامج (Software).';
  }
  if (txt.includes('digital services over the internet') || txt.includes('cloud computing')) {
    return 'معنى السؤال: الحوسبة السحابية (Cloud Computing) هي نموذج لتقديم الخدمات الرقمية وحفظ الملفات والوصول إليها عبر الإنترنت من أي مكان.';
  }
  if (txt.includes('formal research reports') || (txt.includes('reports') && txt.includes('word'))) {
    return 'معنى السؤال: برنامج مايكروسوفت وورد (Microsoft Word) يُستخدم لكتابة التقارير البحثية الرسمية، بينما Excel للرسوم والجداول وPowerPoint للعروض التقديمية.';
  }
  if (txt.includes('hdmi') || (txt.includes('audio and video') && txt.includes('cable'))) {
    return 'معنى السؤال: أي كابل ينقل الصوت والصورة عالية الدقة معاً؟ الإجابة: كابل HDMI (ينقل الصوت والفيديو في سلك واحد).';
  }
  if (txt.includes('1 byte') || (txt.includes('byte') && txt.includes('bit'))) {
    return 'قاعدة وحدات التخزين: كل 1 بايت (Byte) = 8 بت (Bits)، وهي المساحة اللازمة لتخزين حرف واحد.';
  }
  if (txt.includes('intranet') || (txt.includes('private network') && txt.includes('school'))) {
    return 'الفرق بين الشبكتين: الإنترانت (Intranet) شبكة خاصة ومغلقة داخل مدرسة أو شركة واحدة، أما الإنترنت (Internet) شبكة عامة مفتوحة للعالم كله.';
  }
  if (txt.includes('internet of things') || txt.includes('household devices')) {
    return 'إنترنت الأشياء (IoT) هي التقنية التي تربط الأجهزة المنزلية الذكية (مثل الثلاجة الذكية أو السماعة) بالإنترنت عبر الواي فاي للتحكم بها عن بُعد.';
  }
  if (txt.includes('sub-folder') || txt.includes('main folder')) {
    return 'معنى السؤال: لماذا ننشئ مجلدات فرعية (Sub-folders) داخل المجلد الرئيسي؟ لتنظيم الملفات وتصنيفها والعثور عليها بسرعة وسهولة.';
  }
  if (txt.includes('qr code')) {
    return 'رمز الاستجابة السريعة (QR Code) يُمسح بكاميرا الموبايل لفتح رابط موقع أو معلومات رقمية بسرعة دون كتابة.';
  }
  if (txt.includes('smishing')) {
    return 'التصيد عبر الرسائل النصية (Smishing = SMS + Phishing) هو محاولة خداعك عبر رسائل الموبايل النصية لسرقة بياناتك.';
  }
  if (txt.includes('multi-factor') || txt.includes('two methods to confirm your identity')) {
    return 'المصادقة متعددة العوامل (Multi-Factor Authentication - MFA) تعني استخدام طريقتين على الأقل لتأكيد هويتك (مثل كلمة المرور + كود يُرسل للهاتف).';
  }
  if (txt.includes('same password')) {
    return 'فكرة السؤال: هل يُنصح باستخدام نفس كلمة المرور لجميع حساباتك؟ لا (False)، لأن اختراق حساب واحد قد يعرض باقي الحسابات للخطر.';
  }
  if (txt.includes('scam website') || txt.includes('fake')) {
    return 'من علامات المواقع المزيفة: وجود أخطاء إملائية، أو رابط مشبوه بدون قفل HTTPS، أو وعود بجوائز مالية كبيرة غير حقيقية.';
  }
  if (txt.includes('egyptian knowledge bank') || txt.includes('ekb')) {
    return 'بنك المعرفة المصري (EKB) هو المكتبة الرقمية المصرية المجانية التي توفر مصادر علمية وتعليمية موثوقة للطلاب.';
  }
  if (txt.includes('mbps') || txt.includes('speed of a network')) {
    return 'وحدة قياس سرعة الإنترنت والشبكة هي ميجابت في الثانية (Mbps)، بينما تقاس سعة التخزين بالبايت والكيلوبايت والميجابايت.';
  }
  if (txt.includes('=sum') || txt.includes('a1 to a5')) {
    return 'في Excel: أي معادلة تبدأ بعلامة يساوي (=)، والدالة SUM تجمع الخلايا — مثال: =SUM(A1:A5).';
  }
  if (txt.includes('copyright')) {
    return 'حقوق النشر (Copyright ©) هي الحماية القانونية الدولية لأعمال المؤلفين والمبدعين الرقمية، ويُرمز لها بحرف C داخل دائرة.';
  }
  if (txt.includes('scanner')) {
    return 'الماسح الضوئي (Scanner) جهاز إدخال يحول الصور والمستندات الورقية إلى ملفات رقمية داخل الكمبيوتر.';
  }
  if (txt.includes('braille')) {
    return 'طريقة برايل (Braille) نظام يعتمد على النقاط البارزة لمساعدة المكفوفين وضعاف البصر على القراءة باللمس.';
  }
  if (txt.includes('magnetometer') || (txt.includes('magnetic') && txt.includes('metal'))) {
    return 'جهاز مقياس المغناطيسية (Magnetometer) يُستخدم لقياس المجال المغناطيسي (Magnetic field) واكتشاف المعادن المدفونة تحت الأرض.';
  }
  if (txt.includes('unwanted message') || txt.includes('spam')) {
    return 'الرسائل المزعجة أو غير المرغوب فيها (Unwanted messages) تُسمى Spam وغالباً تأتي من جهات مجهولة أو تحتوي على إعلانات/روابط خطرة.';
  }
  if (txt.includes('port') && (txt.includes('hole') || txt.includes('plug') || txt.includes('connect'))) {
    return 'المنفذ (Port) هو الفتحة الموجودة في الجهاز لتوصيل الكابلات مثل كابل الإنترنت (Ethernet) أو الـ USB.';
  }
  if (txt.includes('ground penetrating radar') || txt.includes('gpr')) {
    return 'الرادار المخترق للأرض (GPR) يُستخدم لاكتشاف الأجسام المدفونة تحت سطح الأرض (مثل الآثار أو الأنابيب) دون حفر.';
  }
  if (txt.includes('gps') || txt.includes('global positioning')) {
    return 'نظام تحديد المواقع العالمي (GPS) يعتمد على الأقمار الصناعية لتحديد مكان أي شخص أو شيء بدقة على الخريطة.';
  }
  if (txt.includes('ethernet')) {
    return 'كابل الإيثرنت (Ethernet cable) يوصل الكمبيوتر بالراوتر سلكياً، وهو أسرع وأكثر استقراراً من الـ Wi-Fi.';
  }
  if (txt.includes('bluetooth')) {
    return 'البلوتوث (Bluetooth) تقنية لاسلكية قصيرة المدى لربط الأجهزة القريبة (مثل السماعات أو نقل الملفات بين الموبايلات).';
  }
  if (txt.includes('phishing')) {
    return 'التصيد الاحتيالي (Phishing) محاولة خداعك برسائل مزيفة لسرقة كلمة المرور أو بياناتك الشخصية.';
  }
  if (txt.includes('cpu') || txt.includes('central processing') || txt.includes('gigahertz') || txt.includes('ghz')) {
    return 'وحدة المعالجة المركزية (CPU) هي «عقل الكمبيوتر» المسؤول عن معالجة البيانات، وتُقاس سرعتها بوحدة الجيجا هرتز (GHz).';
  }
  if (txt.includes('backup')) {
    return 'النسخ الاحتياطي (Backup) هو حفظ نسخة إضافية من ملفاتك لحمايتها من الضياع عند تعطل الجهاز.';
  }

  // Build an immediate local term glossary for offline use (skip trivial function words)
  const STOP_WORDS = new Set([
    'which', 'what', 'where', 'when', 'who', 'why', 'how', 'following', 'sentence', 'sentences',
    'statement', 'using', 'use', 'uses', 'used', 'called', 'known', 'same', 'different', 'choose',
    'select', 'complete', 'answer', 'true', 'false', 'correct', 'wrong', 'right', 'between',
    'inside', 'outside', 'over', 'through', 'make', 'makes', 'two', 'single', 'instead', 'generally'
  ]);

  const storedTranslation = String((q as any)?.translationAr || (q as any)?.questionTranslationAr || '').trim();
  if (storedTranslation && /[\u0600-\u06FF]/.test(storedTranslation)) {
    return `ترجمة السؤال: ${storedTranslation}`;
  }

  const rawText = String(q?.questionText || '').trim();
  const matchedGlossary: string[] = [];
  const seenWords = new Set<string>();
  const englishWords = rawText.match(/[A-Za-z][A-Za-z'-]{2,}/g) || [];
  for (const w of englishWords) {
    const low = w.toLowerCase();
    if (STOP_WORDS.has(low) || seenWords.has(low)) continue;
    const meaning = lookupEnglishWordArabicMeaning(w);
    if (meaning) {
      seenWords.add(low);
      matchedGlossary.push(`${w} (${meaning})`);
      if (matchedGlossary.length >= 6) break;
    }
  }

  if (matchedGlossary.length > 0) {
    return `معاني أهم المصطلحات في السؤال: ${matchedGlossary.join(' • ')}.`;
  }

  if (Array.isArray(q?.keywords) && q.keywords.length > 0) {
    return `ركّز في فهم السؤال على المصطلحات المفتاحية الملوّنة: ${q.keywords.join(' • ')}.`;
  }

  return '';
}

/**
 * Highlights important keywords (both Arabic & English) inside a translated Arabic sentence/explanation.
 */
export function renderHighlightedArabicWithKeywords(
  text: string,
  extraKeywords?: string[]
): React.ReactNode {
  const raw = String(text || '');
  if (!raw) return raw;
  const terms = new Set<string>();
  const colors = new Map<string, string>();
  const palette = [
    'bg-amber-200/80 dark:bg-amber-500/30 text-amber-950 dark:text-amber-200 border-b-2 border-amber-500',
    'bg-emerald-200/80 dark:bg-emerald-500/30 text-emerald-950 dark:text-emerald-200 border-b-2 border-emerald-500',
    'bg-sky-200/80 dark:bg-sky-500/30 text-sky-950 dark:text-sky-200 border-b-2 border-sky-500',
    'bg-purple-200/80 dark:bg-purple-500/30 text-purple-950 dark:text-purple-200 border-b-2 border-purple-500'
  ];

  (extraKeywords || []).forEach((kw, idx) => {
    const clean = String(kw || '').trim();
    if (clean.length >= 2) {
      const k = clean.toLowerCase();
      terms.add(k);
      colors.set(k, palette[idx % palette.length]);
    }
  });

  KEYWORD_GROUPS.forEach((grp) => {
    grp.terms.forEach((t) => {
      const k = t.toLowerCase();
      if (!terms.has(k) && k.length >= 3) {
        terms.add(k);
        colors.set(k, grp.colorClass);
      }
    });
  });

  const sorted = Array.from(terms).sort((a, b) => b.length - a.length);
  if (sorted.length === 0) return raw;
  const pattern = sorted
    .map((t) => (/^[a-z0-9\s\-]+$/i.test(t) ? `\\b${escapeRegex(t)}\\b` : escapeRegex(t)))
    .join('|');
  try {
    const regex = new RegExp(`(${pattern})`, 'gi');
    const parts = raw.split(regex);
    if (parts.length <= 1) return raw;
    return parts.map((part, idx) => {
      const cls = colors.get(part.toLowerCase());
      if (!cls) return <React.Fragment key={idx}>{part}</React.Fragment>;
      return (
        <span key={idx} className={`${cls} font-black px-1 rounded mx-0.5`}>
          {part}
        </span>
      );
    });
  } catch {
    return raw;
  }
}

const CLIENT_EXPLAIN_CACHE_KEY = 'nagah_q_explain_cache_v3';
function readLocalExplainCache(key: string): { translationAr: string; explanationAr: string; keywords: string[] } | null {
  try {
    if (typeof window === 'undefined') return null;
    const raw = localStorage.getItem(CLIENT_EXPLAIN_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.[key] || null;
  } catch {
    return null;
  }
}
function writeLocalExplainCache(key: string, val: { translationAr: string; explanationAr: string; keywords: string[] }) {
  try {
    if (typeof window === 'undefined') return;
    const raw = localStorage.getItem(CLIENT_EXPLAIN_CACHE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    const keys = Object.keys(parsed);
    if (keys.length > 250) {
      delete parsed[keys[0]];
    }
    parsed[key] = val;
    localStorage.setItem(CLIENT_EXPLAIN_CACHE_KEY, JSON.stringify(parsed));
  } catch {
    // ignore storage errors
  }
}

/**
 * Displays ONE unified, clean pedagogical explanation with highlighted keywords.
 * Zero duplicate "الترجمة الكاملة" vs "الشرح والتوضيح", zero stem echoes, zero background AI calls.
 */
export const SmartQuestionTranslationBox: React.FC<{
  question: {
    id?: string;
    questionText?: string;
    questionTextAr?: string;
    questionTextEn?: string;
    options?: string[];
    correctAnswer?: string;
    explanation?: string;
    explanationAr?: string;
    explanationEn?: string;
    keywords?: string[];
    translationAr?: string;
    questionTranslationAr?: string;
  };
  showAnswer?: boolean;
  autoFetch?: boolean;
  compact?: boolean;
  language?: 'en' | 'ar';
}> = ({ question, showAnswer = false, autoFetch = false, compact = false, language }) => {
  const qText = extractQuestionSourceMeta(String(question?.questionText || '')).cleanQuestionText;
  const pb = lookupPrebakedBilingual(question);
  const qAr = String(question?.questionTextAr || question?.questionTranslationAr || question?.translationAr || pb?.questionTextAr || '').trim();
  const qEn = String(question?.questionTextEn || pb?.questionTextEn || '').trim();
  const isUiEn = language === 'en';
  const isMostlyEnglish = /[A-Za-z]{3,}/.test(qText);

  const { explanationPart: parsedExplain } = parseDualExplanation(
    question?.explanation,
    qAr,
    qAr,
    qEn
  );
  const rawExpAr = cleanRedundantExplanation(
    question?.explanationAr || pb?.explanationAr || (/[\u0600-\u06FF]/.test(parsedExplain) ? parsedExplain : ''),
    qAr,
    qEn
  );
  const rawExpEn = cleanRedundantExplanation(
    question?.explanationEn || pb?.explanationEn || (!/[\u0600-\u06FF]/.test(parsedExplain) ? parsedExplain : ''),
    qAr,
    qEn
  );

  const ruleExplain = cleanRedundantExplanation(
    resolveArabicQuestionExplanation({ ...question, questionText: qText }),
    qAr,
    qEn
  );
  const isGenericOrEmpty =
    !ruleExplain ||
    ruleExplain.startsWith('معاني أهم المصطلحات') ||
    ruleExplain.startsWith('ركّز في فهم السؤال') ||
    ruleExplain.startsWith('ترجمة السؤال:');

  const cacheKey = `${qText.toLowerCase().slice(0, 220)}||${showAnswer ? 'ans' : 'hint_v2'}`;
  const [fetched, setFetched] = React.useState<{ translationAr: string; explanationAr: string; keywords: string[] } | null>(
    () => readLocalExplainCache(cacheKey)
  );
  const [loading, setLoading] = React.useState(false);
  const [fetchError, setFetchError] = React.useState<string | null>(null);
  const inFlightKeyRef = React.useRef<string | null>(null);

  const runFetch = React.useCallback(async (force = false) => {
    if (!qText) return;
    if (!force && inFlightKeyRef.current === cacheKey) return;
    if (!force) {
      const cached = readLocalExplainCache(cacheKey);
      if (cached && cached.explanationAr) {
        setFetched(cached);
        return;
      }
    }
    inFlightKeyRef.current = cacheKey;
    setLoading(true);
    setFetchError(null);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 14000);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      try {
        const token = localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token');
        if (token) headers['Authorization'] = `Bearer ${token}`;
      } catch {}

      const resp = await fetch('/api/exams/explain-question', {
        method: 'POST',
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          questionText: qText,
          options: showAnswer ? (question?.options || []) : [],
          correctAnswer: showAnswer ? question?.correctAnswer || '' : '',
          showAnswer
        })
      });
      const data = await resp.json().catch(() => null);
      if (resp.ok && data?.success && (data.translationAr || data.explanationAr)) {
        const entry = {
          translationAr: String(data.translationAr || '').trim(),
          explanationAr: String(data.explanationAr || '').trim(),
          keywords: Array.isArray(data.keywords) ? data.keywords : []
        };
        setFetched(entry);
        if (entry.translationAr || entry.explanationAr.length > 12) {
          writeLocalExplainCache(cacheKey, entry);
        }
      } else {
        setFetchError(data?.error || 'تعذر جلب التوضيح حالياً');
      }
    } catch (err: any) {
      setFetchError(
        err?.name === 'AbortError'
          ? 'انتهت مهلة خدمة الشرح'
          : 'لا يوجد اتصال بخدمة الشرح حالياً'
      );
    } finally {
      window.clearTimeout(timeoutId);
      if (inFlightKeyRef.current === cacheKey) {
        inFlightKeyRef.current = null;
      }
      setLoading(false);
    }
  }, [qText, cacheKey, question?.options, question?.correctAnswer, showAnswer]);

  React.useEffect(() => {
    const rawCached = readLocalExplainCache(cacheKey);
    const validCached =
      rawCached && (String(rawCached.translationAr || '').trim() || String(rawCached.explanationAr || '').trim())
        ? rawCached
        : null;
    setFetched(validCached);
    setFetchError(null);
    // Zero automatic background AI calls by default (only runs if caller explicitly opts into autoFetch AND pre-baked data is missing)
    const missingAny = !rawExpAr && !rawExpEn && isGenericOrEmpty && !validCached?.explanationAr;
    if (autoFetch && qText && missingAny) {
      runFetch(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheKey, autoFetch]);

  // Build purely non-spoiling stem translation when showAnswer is false (NEVER reveal answer or explanation!)
  const fallbackStemAr = (() => {
    if (qAr && qAr.toLowerCase() !== qText.toLowerCase()) return qAr;
    const translated = translateTechnicalEnglishToArabic(qText);
    if (translated && translated.toLowerCase() !== qText.toLowerCase() && /[\u0600-\u06FF]/.test(translated)) {
      return translated;
    }
    const cachedStem = getCachedHoverTranslation(qText);
    if (cachedStem && /[\u0600-\u06FF]/.test(cachedStem)) return cachedStem;
    return qAr;
  })();

  const fallbackStemEn = (() => {
    if (qEn && qEn.toLowerCase() !== qText.toLowerCase()) return qEn;
    const translated = translateTechnicalArabicToEnglish(qText);
    if (translated && translated.toLowerCase() !== qText.toLowerCase() && /[A-Za-z]{2,}/.test(translated)) {
      return translated;
    }
    const cachedStem = getCachedHoverTranslation(qText);
    if (cachedStem && /[A-Za-z]{2,}/.test(cachedStem)) return cachedStem;
    return qEn;
  })();

  const [lazyStemTranslation, setLazyStemTranslation] = React.useState<string>('');
  const targetCounterpartStem =
    language === 'ar'
      ? (fallbackStemEn || '')
      : language === 'en'
      ? (fallbackStemAr || '')
      : (isMostlyEnglish ? (fallbackStemAr || '') : (fallbackStemEn || ''));

  const needsCounterpartFetch =
    !showAnswer &&
    qText.length > 0 &&
    (!targetCounterpartStem ||
      targetCounterpartStem.trim().toLowerCase() === qText.trim().toLowerCase() ||
      (language === 'en' && !/[\u0600-\u06FF]/.test(targetCounterpartStem)) ||
      (language === 'ar' && !/[A-Za-z]{2,}/.test(targetCounterpartStem)));

  React.useEffect(() => {
    if (!needsCounterpartFetch) return;
    let cancelled = false;
    fetchHoverWordTranslation(qText, '').then((tr) => {
      if (!cancelled && tr) {
        setLazyStemTranslation(tr);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [needsCounterpartFetch, qText]);

  const combinedKeywords = React.useMemo(
    () => (showAnswer ? Array.from(new Set([...(question?.keywords || []), ...(fetched?.keywords || [])])) : []),
    [showAnswer, question?.keywords, fetched?.keywords]
  );

  // CRITICAL EXAM INTEGRITY:
  // When showAnswer === false (student has NOT submitted/checked yet), ONLY show the clean question translation!
  // NEVER show explanationAr / explanationEn / ruleExplain / keywords / accidentally appended answer text!
  const stripAnswerLeakFromStem = (text: string): string =>
    String(text || '')
      .replace(/\s*(?:\||—|–|\n)\s*(?:الشرح|التوضيح|الإجابة|الاجابة|الإجابة\s*الصحيحة|الجواب|المفتاح|Explanation|Answer|Correct\s*Answer|Model\s*Answer)\s*[:：\-].*$/is, '')
      .trim();

  const pureTranslationBody = stripAnswerLeakFromStem((() => {
    if (language === 'ar') {
      return (
        fallbackStemEn ||
        lazyStemTranslation ||
        (qText && !/[\u0600-\u06FF]/.test(qText) ? qText : '')
      ).trim();
    }
    if (language === 'en' || isMostlyEnglish) {
      return (
        fallbackStemAr ||
        cleanRedundantExplanation(fetched?.translationAr || '', qAr, qEn) ||
        lazyStemTranslation ||
        (qText && /[\u0600-\u06FF]/.test(qText) ? qText : '')
      ).trim();
    }
    return (fallbackStemEn || fallbackStemAr || lazyStemTranslation || '').trim();
  })());

  const primaryExplanation = isUiEn
    ? (rawExpEn || rawExpAr || cleanRedundantExplanation(fetched?.explanationAr || '', qAr, qEn))
    : (rawExpAr || (!isGenericOrEmpty ? ruleExplain : '') || cleanRedundantExplanation(fetched?.explanationAr || '', qAr, qEn) || rawExpEn);

  const fallbackText = !primaryExplanation
    ? (ruleExplain || (isMostlyEnglish && qAr ? qAr : ''))
    : '';

  const displayBody = showAnswer ? (primaryExplanation || fallbackText) : pureTranslationBody;
  const displayIsArabic = /[\u0600-\u06FF]/.test(displayBody);

  return (
    <div
      dir={displayBody ? (displayIsArabic ? 'rtl' : 'ltr') : (isUiEn ? 'ltr' : 'rtl')}
      className={`rounded-2xl bg-gradient-to-l from-amber-50/95 via-white to-indigo-50/90 dark:from-amber-950/30 dark:via-slate-900 dark:to-indigo-950/30 border border-amber-200 dark:border-amber-800/60 space-y-2 ${
        (displayBody ? !displayIsArabic : isUiEn) ? 'text-left' : 'text-right'
      } ${compact ? 'p-3' : 'p-3.5 sm:p-4'}`}
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-xs font-black text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
          {showAnswer ? (
            <span>💡 {isUiEn ? 'Explanation & Key Concept' : 'الشرح والتوضيح'}</span>
          ) : (
            <span>🌐 {language === 'ar' ? 'Question Translation (English)' : 'ترجمة السؤال'}</span>
          )}
        </span>
        {showAnswer && fetchError && !displayBody && !loading && (
          <button
            type="button"
            disabled={loading}
            onClick={(e) => {
              e.stopPropagation();
              runFetch(true);
            }}
            className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-black cursor-pointer disabled:opacity-60"
          >
            {loading ? '...' : '🔄'}
          </button>
        )}
      </div>

      {displayBody ? (
        <p className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 leading-relaxed whitespace-pre-line">
          {!showAnswer
            ? displayBody
            : displayIsArabic
            ? renderHighlightedArabicWithKeywords(displayBody, combinedKeywords)
            : renderHighlightedQuestionText(displayBody, combinedKeywords, { hoverOnly: true })}
        </p>
      ) : (
        <p className="text-xs font-bold text-slate-600 dark:text-slate-300 leading-relaxed">
          {isUiEn
            ? 'Hover over any option below to see its Arabic translation.'
            : 'مرّر المؤشر على أي خيار بالأسفل لعرض ترجمته الفورية.'}
        </p>
      )}

      {showAnswer && combinedKeywords.length > 0 && (
        <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
          <span className="text-[10px] font-black text-slate-500 dark:text-slate-400">
            {isUiEn ? 'Key terms:' : 'مفاتيح الفهم:'}
          </span>
          {combinedKeywords.slice(0, 6).map((kw, i) => (
            <span
              key={`${kw}-${i}`}
              className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200 border border-amber-300/70 dark:border-amber-700/50 text-[10px] font-black"
            >
              {kw}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

/**
 * Software Anti-Shoulder-Surfing Privacy Screen Overlay.
 */
export const ExamPrivacyOverlay: React.FC<{
  enabled: boolean;
  studentLabel?: string;
}> = ({ enabled, studentLabel }) => {
  const [focusY, setFocusY] = React.useState<number>(() =>
    typeof window !== 'undefined' ? window.innerHeight * 0.45 : 320
  );

  React.useEffect(() => {
    if (!enabled) return;
    const onMove = (e: MouseEvent) => setFocusY(e.clientY);
    const onTouch = (e: TouchEvent) => {
      if (e.touches[0]) setFocusY(e.touches[0].clientY);
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('touchmove', onTouch, { passive: true });
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('touchmove', onTouch);
    };
  }, [enabled]);

  if (!enabled) return null;

  const bandHalf = 95;
  const topHeight = Math.max(0, focusY - bandHalf);
  const bottomTop = focusY + bandHalf;

  return (
    <div className="fixed inset-0 z-[35] pointer-events-none select-none overflow-hidden" aria-hidden="true">
      <div
        className="absolute left-0 right-0 top-0 transition-[height] duration-75"
        style={{
          height: `${topHeight}px`,
          backgroundColor: 'rgba(2, 6, 23, 0.78)',
          backdropFilter: 'blur(7px)'
        }}
      />
      <div
        className="absolute left-0 right-0 bottom-0 transition-[top] duration-75"
        style={{
          top: `${bottomTop}px`,
          backgroundColor: 'rgba(2, 6, 23, 0.78)',
          backdropFilter: 'blur(7px)'
        }}
      />
      <div
        className="absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage: 'repeating-linear-gradient(90deg, #000 0px, #000 2px, transparent 2px, transparent 5px)'
        }}
      />
      {studentLabel && (
        <div className="absolute inset-0 flex flex-wrap items-center justify-around opacity-[0.05] -rotate-12 scale-125">
          {Array.from({ length: 8 }).map((_, i) => (
            <span key={i} className="text-base font-black text-slate-900 dark:text-white tracking-widest m-6 whitespace-nowrap">
              {studentLabel}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
