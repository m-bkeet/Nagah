import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  BookOpen,
  Printer,
  CheckCircle2,
  Eye,
  EyeOff,
  Download,
  Share2,
  Layers
} from 'lucide-react';
import {
  BookletPackId,
  buildRevisionBookletHtml,
  measureRenderedA4PageCount,
  printHtmlAsA4Iframe
} from '../../utils/bookletPrintHelper';

interface RevisionBookletStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultPackId?: BookletPackId;
  centerName?: string;
  logoUrl?: string;
  onSharePack?: (packTitle: string, packHtml: string) => void;
}

const BOOKLET_PACKS: Array<{
  id: BookletPackId;
  titleAr: string;
  subtitleEn: string;
  pagesLabel: string;
}> = [
  {
    id: 'grade4_u1',
    titleAr: 'مذكرة الصف الرابع — الوحدة الأولى (لغات)',
    subtitleEn: 'Grade 4 ICT · Unit 1 (Exploration Tools, Hardware, OS, Assistive Tech & Troubleshooting)',
    pagesLabel: '4 صفحات A4'
  },
  {
    id: 'grade4_u2',
    titleAr: 'مذكرة الصف الرابع — الوحدة الثانية (لغات)',
    subtitleEn: 'Grade 4 ICT · Unit 2 (Internet Risks, Ethics, Search Operations, Digital Safety & Passwords)',
    pagesLabel: '4 صفحات A4'
  },
  {
    id: 'grade4_full',
    titleAr: 'المراجعة النهائية الشاملة — الصف الرابع (الترم الأول)',
    subtitleEn: 'Grade 4 Full Term 1 Booklet + Mind Maps + Practice + Answer Key',
    pagesLabel: '6 صفحات A4'
  },
  {
    id: 'grade5_full',
    titleAr: 'مذكرة المراجعة النهائية — الصف الخامس الابتدائي (لغات)',
    subtitleEn: 'Grade 5 ICT · Networks, Storage Units (Bit/TB), Troubleshooting & MFA',
    pagesLabel: '5 صفحات A4'
  },
  {
    id: 'grade6_full',
    titleAr: 'مذكرة المراجعة النهائية — الصف السادس الابتدائي (لغات)',
    subtitleEn: 'Grade 6 ICT · Modem/Switch/Router, AI/VR/AR, Linux/HTML & Cybersecurity',
    pagesLabel: '5 صفحات A4'
  },
  {
    id: 'prep1_full',
    titleAr: 'مذكرة المراجعة النهائية — الصف الأول الإعدادي (لغات)',
    subtitleEn: 'Prep 1 Term 1 · Green Tech, OS, Email, Cloud, Access Databases & Answer Key',
    pagesLabel: '5 صفحات A4'
  },
  {
    id: 'prep2_full',
    titleAr: 'مذكرة المراجعة النهائية — الصف الثاني الإعدادي (الأنظمة الذكية والبيانات الضخمة وHTML/CSS)',
    subtitleEn: 'Prep 2 Term 1 · 7 Official Lessons (Smart Systems, Cyber, Big Data, AI, UI/UX, HTML/CSS)',
    pagesLabel: 'قياس تلقائي A4'
  },
  {
    id: 'prep3_full',
    titleAr: 'مذكرة المراجعة النهائية 2027 — الصف الثالث الإعدادي (AI & Python)',
    subtitleEn: 'Prep 3 2026/2027 · Computational Thinking, ML Datasets, Python Functions & IP',
    pagesLabel: 'قياس تلقائي A4'
  },
  {
    id: 'sec1_full',
    titleAr: 'مذكرة المراجعة النهائية — الصف الأول الثانوي (البرمجة والذكاء الاصطناعي)',
    subtitleEn: 'Sec 1 Term 1 · 12 Lessons (Information Ethics, CIA Security, Binary/Hex, LLMs & Python)',
    pagesLabel: 'قياس تلقائي A4'
  },
  {
    id: 'sec2_full',
    titleAr: 'مذكرة المراجعة النهائية — الثاني الثانوي بكالوريا (البرمجة والذكاء الاصطناعي)',
    subtitleEn: 'Sec 2 Baccalaureate · 14 Official Lessons (IT, AI, Cyber, Web Apps, UX Media)',
    pagesLabel: 'قياس تلقائي A4'
  }
];

export const RevisionBookletStudioModal: React.FC<RevisionBookletStudioModalProps> = ({
  isOpen,
  onClose,
  defaultPackId = 'grade4_full',
  centerName,
  logoUrl,
  onSharePack
}) => {
  const [selectedPackId, setSelectedPackId] = useState<BookletPackId>(defaultPackId);
  const [includeAnswerKey, setIncludeAnswerKey] = useState<boolean>(true);
  const [authorName, setAuthorName] = useState<string>('د. محمد رمضان بخيت');
  const [measuredPages, setMeasuredPages] = useState<number | null>(null);

  const previewHtml = useMemo(
    () =>
      buildRevisionBookletHtml({
        packId: selectedPackId,
        includeAnswerKey,
        centerName,
        authorName,
        logoUrl
      }),
    [selectedPackId, includeAnswerKey, centerName, authorName, logoUrl]
  );

  useEffect(() => {
    if (!isOpen || !previewHtml) return;
    let cancelled = false;
    measureRenderedA4PageCount(previewHtml)
      .then((pages) => {
        if (!cancelled && Number.isFinite(pages) && pages > 0) {
          setMeasuredPages(pages);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isOpen, previewHtml]);

  if (!isOpen) return null;

  const basePack = BOOKLET_PACKS.find((p) => p.id === selectedPackId) || BOOKLET_PACKS[0];
  const activePack = {
    ...basePack,
    pagesLabel: measuredPages ? `${measuredPages} صفحة A4 (قياس فعلي)` : basePack.pagesLabel
  };

  const handlePrint = () => {
    printHtmlAsA4Iframe(previewHtml);
  };

  const handleDownloadHtml = () => {
    const blob = new Blob([previewHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedPackId}_review_booklet.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-[125] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4" dir="rtl">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-6xl h-[92vh] flex flex-col shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100">
        {/* Top bar */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600/10 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400 flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">استوديو مذكرات المراجعة المصورة (A4 PDF)</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                ملخصات دروس + خرائط ذهنية رسومية + جداول مقارنة + تدريبات + نموذج إجابة معتمد
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setIncludeAnswerKey((v) => !v)}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {includeAnswerKey ? <Eye className="w-4 h-4 text-emerald-600" /> : <EyeOff className="w-4 h-4 text-slate-400" />}
              <span>{includeAnswerKey ? 'نموذج الإجابة: ظاهر' : 'نموذج الإجابة: مخفي (نسخة طالب)'}</span>
            </button>

            {onSharePack && (
              <button
                onClick={() => onSharePack(activePack.titleAr, previewHtml)}
                className="px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                <span>نشر ومشاركة للمجموعة</span>
              </button>
            )}

            <a
              href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                `السلام عليكم ورحمة الله وبركاته 🌟\nإليكم مذكرة المراجعة المصورة: ${activePack.titleAr}\n${activePack.subtitleEn}\nبالتوفيق لأبطالنا!`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5"
              title="مشاركة المذكرة مباشرة عبر واتساب"
            >
              <Share2 className="w-4 h-4" />
              <span>مشاركة واتساب</span>
            </a>

            <button
              onClick={handleDownloadHtml}
              className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>حفظ ملف</span>
            </button>

            <button
              onClick={handlePrint}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة / تصدير PDF (A4)</span>
            </button>

            <button
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Split */}
        <div className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          {/* Left selector */}
          <div className="lg:col-span-4 border-l border-slate-200 dark:border-slate-800 p-4 overflow-y-auto space-y-4 bg-slate-50/70 dark:bg-slate-900/50">
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">
                اختر المذكرة الجاهزة:
              </label>
              <div className="space-y-2">
                {BOOKLET_PACKS.map((pack) => {
                  const active = pack.id === selectedPackId;
                  return (
                    <button
                      key={pack.id}
                      onClick={() => setSelectedPackId(pack.id)}
                      className={`w-full text-right p-3.5 rounded-xl border transition-all cursor-pointer ${
                        active
                          ? 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-500 shadow-sm'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">{pack.titleAr}</span>
                        {active && <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0" />}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1" dir="ltr">
                        {pack.subtitleEn}
                      </p>
                      <div className="mt-2 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums flex items-center gap-1">
                        <Layers className="w-3.5 h-3.5" />
                        <span>{pack.pagesLabel}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
                اسم المُعد / المحاضر على الغلاف:
              </label>
              <input
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
              />
            </div>
          </div>

          {/* Right live A4 preview */}
          <div className="lg:col-span-8 bg-slate-200/80 dark:bg-slate-950 p-4 overflow-y-auto flex justify-center">
            <div className="w-full max-w-[794px] bg-white rounded-xl shadow-lg overflow-hidden border border-slate-300">
              <iframe
                srcDoc={previewHtml}
                title="A4 Booklet Preview"
                className="w-full h-[78vh] border-0 bg-white"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
