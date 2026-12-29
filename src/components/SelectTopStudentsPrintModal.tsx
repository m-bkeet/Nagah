import React, { useState, useEffect, useMemo, useRef } from 'react';
import { X, Printer, Trophy, CheckSquare, Square, Crown, Copy, Check, MessageCircle, Globe, Loader2, Maximize2, Minimize2 } from 'lucide-react';
import {
  CERTIFICATE_LIGHT_THEMES,
  CertificateThemeId,
  buildA4CertificateStandaloneHtml,
  printBatchCertificatesAsA4Pdf
} from '../utils/certificatePrintHelper';
import { buildExamCertificateText } from '../utils/certificateHelpers';
import { printHonorRollSelection } from '../utils/examReportPrintHelper';
import { getEffectiveCenterLogo, getResolvedTraineePhoto } from '../utils/centerLogo';
import { getPublicBaseUrl } from '../utils/urlHelper';
import { captureElementToCanvas } from '../utils/captureUtils';
import { api } from '../services/api';
import { audioService } from '../services/audioService';

export interface SelectableTopCandidate {
  traineeId: string;
  traineeName: string;
  traineeCode?: string;
  traineePhoto?: string;
  score: number;
  totalMarks: number;
  percentage: number;
  rank: number;
  rating: string;
  groupId?: string;
  groupName?: string;
  courseId?: string;
  courseName?: string;
  trainerName?: string;
  branchId?: string;
}

interface SelectTopStudentsPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  examTitle: string;
  examDate: string;
  totalMarks: number;
  passingMarks: number;
  courseName: string;
  groupName: string;
  trainerName: string;
  managerName?: string;
  logoUrl?: string;
  signatureImageUrl?: string;
  trainerSignatureUrl?: string;
  whatsappGroupLink?: string;
  candidates: SelectableTopCandidate[];
  initialPreset?: 'top_only' | 'top_three' | 'all_passed';
  defaultTheme?: CertificateThemeId;
  onNotify?: (msg: string, type: 'success' | 'warning' | 'error' | 'info') => void;
}

export const SelectTopStudentsPrintModal: React.FC<SelectTopStudentsPrintModalProps> = ({
  isOpen,
  onClose,
  examTitle,
  examDate,
  totalMarks,
  passingMarks,
  courseName,
  groupName,
  trainerName,
  managerName = 'د. محمد رمضان بخيت',
  logoUrl,
  signatureImageUrl,
  trainerSignatureUrl,
  whatsappGroupLink,
  candidates,
  initialPreset = 'top_only',
  defaultTheme = 'royal_gold',
  onNotify
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [theme, setTheme] = useState<CertificateThemeId>(defaultTheme);
  const [customCourseCode] = useState<string>('ICT');
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [isSharingWa, setIsSharingWa] = useState(false);
  const [isPostingWall, setIsPostingWall] = useState(false);
  const [postedToWall, setPostedToWall] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [publishedIds, setPublishedIds] = useState<string[]>([]);
  const [printedIds, setPrintedIds] = useState<string[]>([]);
  const honorCardRef = useRef<HTMLDivElement>(null);

  const storageScopeKey = `${examTitle || 'exam'}::${groupName || 'all'}`;
  const publishedStorageKey = `nagah_top_published_v1:${storageScopeKey}`;
  const printedStorageKey = `nagah_top_printed_v1:${storageScopeKey}`;

  useEffect(() => {
    if (!isOpen) return;
    try {
      const pub = JSON.parse(localStorage.getItem(publishedStorageKey) || '[]');
      const prn = JSON.parse(localStorage.getItem(printedStorageKey) || '[]');
      setPublishedIds(Array.isArray(pub) ? pub : []);
      setPrintedIds(Array.isArray(prn) ? prn : []);
    } catch {
      setPublishedIds([]);
      setPrintedIds([]);
    }
  }, [isOpen, publishedStorageKey, printedStorageKey]);

  const passingSorted = useMemo(() => {
    return [...candidates]
      .filter((c) => c.score >= passingMarks && c.score > 0 && c.rating !== 'راسب')
      .sort((a, b) => b.score - a.score || b.percentage - a.percentage);
  }, [candidates, passingMarks]);

  const applyPreset = (preset: 'top_only' | 'top_three' | 'top_five' | 'all_passed' | 'none') => {
    if (preset === 'none') {
      setSelectedIds([]);
      return;
    }
    if (preset === 'all_passed') {
      setSelectedIds(passingSorted.map((c) => c.traineeId));
      return;
    }
    if (preset === 'top_only') {
      const maxScore = passingSorted[0]?.score ?? 0;
      setSelectedIds(
        passingSorted.filter((c) => c.rank === 1 || (maxScore > 0 && c.score === maxScore)).map((c) => c.traineeId)
      );
      return;
    }
    if (preset === 'top_three') {
      setSelectedIds(passingSorted.filter((c) => c.rank <= 3).map((c) => c.traineeId));
      return;
    }
    if (preset === 'top_five') {
      setSelectedIds(passingSorted.filter((c) => c.rank <= 5).map((c) => c.traineeId));
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    setTheme(defaultTheme);
    setCopiedMsg(false);
    setPostedToWall(false);
    applyPreset(initialPreset);
  }, [isOpen, initialPreset, defaultTheme, passingSorted.length]);

  if (!isOpen) return null;

  const toggleId = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const selectedCandidates = passingSorted.filter((c) => selectedIds.includes(c.traineeId));
  const platformUrl = getPublicBaseUrl();
  const effectiveLogo = getEffectiveCenterLogo(logoUrl);

  const buildTopAchieversMessage = () => {
    const winnersText = selectedCandidates
      .map((c) => {
        const medal = c.rank === 1 ? '🥇' : c.rank === 2 ? '🥈' : c.rank === 3 ? '🥉' : '⭐';
        return `${medal} *${c.traineeName}* — ${c.score}/${totalMarks} (${c.percentage}%)`;
      })
      .join('\n');

    return (
      `🏆✨ *تهنئة وتكريم أوائل اختبار: ${examTitle}* ✨🏆\n` +
      `🏢 *مركز النجاح للتدريب والاستشارات*\n` +
      (courseName ? `📚 *الدورة:* ${courseName}\n` : '') +
      (groupName ? `👥 *المجموعة:* ${groupName}\n` : '') +
      `📅 *التاريخ:* ${examDate || new Date().toLocaleDateString('ar-EG')}\n\n` +
      `🌟 *لوحة شرف الأبطال المتميزين:*\n${winnersText}\n\n` +
      `💙 *كلمة شكر وتقدير:* ألف مبروك لجميع أبنائنا وبناتنا المتفوقين، وشكراً جزيلاً لكم على اجتهادكم وتألقكم الرائع! كما نتقدم بخالص الشكر لأولياء الأمور الكرام على دعمهم ومتابعتهم المستمرة. 👏🚀` +
      (platformUrl ? `\n\n🔗 *رابط المنصة الرسمي لمتابعة النتائج والشهادات:*\n${platformUrl}` : '')
    );
  };

  const captureHonorCardCanvas = async (): Promise<HTMLCanvasElement | null> => {
    if (!honorCardRef.current) return null;
    await new Promise((resolve) => setTimeout(resolve, 120));
    try {
      return await captureElementToCanvas(honorCardRef.current, {
        scale: 2,
        backgroundColor: '#fffbeb'
      });
    } catch {
      return null;
    }
  };

  const copyTextSafely = async (text: string): Promise<boolean> => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {}
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  };

  const handleCopyMessage = async () => {
    if (selectedCandidates.length === 0) {
      onNotify?.('يرجى تحديد طالب واحد على الأقل لنسخ النتيجة والشكر', 'warning');
      return;
    }
    const ok = await copyTextSafely(buildTopAchieversMessage());
    if (ok) {
      setCopiedMsg(true);
      onNotify?.('تم نسخ أسماء الأوائل وكلمة الشكر والرابط بنجاح! يمكنك لصقها مباشرة في واتساب.', 'success');
      setTimeout(() => setCopiedMsg(false), 3000);
    } else {
      onNotify?.('تعذر النسخ التلقائي، يرجى المحاولة مرة أخرى.', 'error');
    }
  };

  const handleShareWhatsApp = async () => {
    if (selectedCandidates.length === 0) {
      onNotify?.('يرجى تحديد طالب واحد على الأقل للمشاركة على واتساب', 'warning');
      return;
    }
    setIsSharingWa(true);
    const msg = buildTopAchieversMessage();
    const safeFileName = `أوائل_${examTitle.replace(/[\/\s]/g, '_')}.png`;
    let cardBlob: Blob | null = null;
    let cardFile: File | null = null;

    try {
      const canvas = await captureHonorCardCanvas();
      if (canvas) {
        cardBlob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png', 1.0));
        if (cardBlob) {
          cardFile = new File([cardBlob], safeFileName, { type: 'image/png' });
        }
      }
    } catch {}

    // A) Mobile / native Web Share API sends image + Arabic thank-you + link together
    if (cardFile && typeof navigator !== 'undefined' && typeof (navigator as any).share === 'function') {
      const canShareFiles =
        typeof (navigator as any).canShare !== 'function' ||
        (navigator as any).canShare({ files: [cardFile] });
      if (canShareFiles) {
        try {
          await (navigator as any).share({
            files: [cardFile],
            text: msg,
            title: `أوائل اختبار ${examTitle}`
          });
          setIsSharingWa(false);
          onNotify?.('تمت مشاركة بطاقة الأوائل مع كلمة الشكر والرابط بنجاح! 📲', 'success');
          return;
        } catch (err: any) {
          if (err?.name === 'AbortError') {
            setIsSharingWa(false);
            return;
          }
        }
      }
    }

    // B) Desktop fallback: single ClipboardItem (image + text) + backup PNG download + saved WhatsApp group link
    let copiedImage = false;
    let copiedText = false;
    if (cardBlob) {
      try {
        if (navigator.clipboard && (window as any).ClipboardItem) {
          try {
            await navigator.clipboard.write([
              new (window as any).ClipboardItem({
                'image/png': cardBlob,
                'text/plain': new Blob([msg], { type: 'text/plain' })
              })
            ]);
            copiedImage = true;
            copiedText = true;
          } catch {
            await navigator.clipboard.write([
              new (window as any).ClipboardItem({ 'image/png': cardBlob })
            ]);
            copiedImage = true;
          }
        }
      } catch {}

      try {
        const objectUrl = URL.createObjectURL(cardBlob);
        const link = document.createElement('a');
        link.download = safeFileName;
        link.href = objectUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(objectUrl), 4000);
      } catch {}
    }

    if (!copiedImage) {
      copiedText = await copyTextSafely(msg);
    }

    const rawGroupLink = whatsappGroupLink?.trim() || '';
    const hasSavedGroupLink = Boolean(rawGroupLink);
    const targetUrl = hasSavedGroupLink
      ? (rawGroupLink.startsWith('http') ? rawGroupLink : `https://${rawGroupLink}`)
      : `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;

    window.open(targetUrl, '_blank', 'noopener,noreferrer');
    setIsSharingWa(false);

    if (hasSavedGroupLink) {
      onNotify?.(
        copiedImage && copiedText
          ? 'تم فتح جروب المجموعة المحفوظ! اضغط Ctrl+V للصق بطاقة الأوائل وكلمة الشكر والرابط (وتم حفظ نسخة احتياطية).'
          : 'تم فتح جروب المجموعة المحفوظ وتنزيل بطاقة الأوائل ونسخ كلمة الشكر والرابط!',
        'success'
      );
    } else {
      onNotify?.('تم فتح واتساب بنص الشكر والرابط مع تنزيل ونسخ بطاقة الأوائل لإرفاقها فوراً!', 'success');
    }
  };

  const handlePublishToNagahBook = async () => {
    if (selectedCandidates.length === 0) {
      onNotify?.('يرجى تحديد طالب واحد على الأقل للنشر', 'warning');
      return;
    }
    const newOnly = selectedCandidates.filter((c) => !publishedIds.includes(c.traineeId));
    if (newOnly.length === 0) {
      onNotify?.('هؤلاء الطلاب منشورون مسبقاً لنفس المجموعة — لن يتم تكرار المنشور.', 'info');
      return;
    }
    setIsPostingWall(true);
    try {
      const canvas = await captureHonorCardCanvas();
      const imageUrl = canvas ? canvas.toDataURL('image/jpeg', 0.85) : undefined;
      const winnersLines = newOnly
        .map((c) => {
          const medal = c.rank === 1 ? '🥇' : c.rank === 2 ? '🥈' : c.rank === 3 ? '🥉' : '⭐';
          return `${medal} *${c.traineeName}* — ${c.score}/${totalMarks} (${c.percentage}%)`;
        })
        .join('\n');
      const msg =
        `🏆✨ *تهنئة وتكريم أوائل اختبار: ${examTitle}* ✨🏆\n` +
        `🏢 *مركز النجاح للتدريب والاستشارات*\n` +
        (groupName ? `👥 *المجموعة:* ${groupName}\n` : '') +
        `📅 *التاريخ:* ${examDate || new Date().toLocaleDateString('ar-EG')}\n\n` +
        `🌟 *الأبطال:*\n${winnersLines}\n\n` +
        `💙 خالص الشكر لأبطالنا المتميزين وأولياء الأمور الكرام على دعمهم المستمر! 👏` +
        (platformUrl ? `\n\n🔗 ${platformUrl}` : '');
      const stableIds = newOnly.map((c) => c.traineeId).sort().join(',');
      const res = await api.createWallPost({
        authorName: 'إدارة مركز النجاح للتدريب',
        authorRole: 'admin',
        content: msg,
        imageUrl,
        clientLocalId: `top-achievers:${storageScopeKey}:${stableIds}`.slice(0, 100)
      });
      if (res?.success) {
        const merged = Array.from(new Set([...publishedIds, ...newOnly.map((c) => c.traineeId)]));
        setPublishedIds(merged);
        try { localStorage.setItem(publishedStorageKey, JSON.stringify(merged)); } catch {}
        setPostedToWall(true);
        onNotify?.(`تم نشر ${newOnly.length} طالب جديد على النجاح بوك دون تكرار!`, 'success');
      } else {
        onNotify?.(res?.error || 'تعذر النشر على النجاح بوك حالياً', 'error');
      }
    } catch (err: any) {
      onNotify?.(err?.message || 'تعذر النشر على النجاح بوك', 'error');
    } finally {
      setIsPostingWall(false);
    }
  };

  const handlePrintCertificates = () => {
    if (selectedCandidates.length === 0) {
      onNotify?.('يرجى تحديد طالب واحد على الأقل للطباعة', 'warning');
      return;
    }
    const newOnly = selectedCandidates.filter((c) => !printedIds.includes(c.traineeId));
    if (newOnly.length === 0) {
      onNotify?.('تمت طباعة شهادات هؤلاء الطلاب مسبقاً لنفس المجموعة — اختر طلاباً جدد.', 'info');
      return;
    }
    const certsHtml = newOnly.map((c, idx) => {
      const wording = buildExamCertificateText({
        examTitle,
        score: c.score,
        totalMarks,
        rank: c.rank,
        courseName: c.courseName || courseName
      });
      const serialNumber = `${customCourseCode}-${c.traineeCode || `C${idx + 1}`}-C${c.rank}`;

      api
        .createCertificate({
          certificateNumber: serialNumber,
          serialNumber,
          traineeId: c.traineeId,
          traineeCode: c.traineeCode,
          traineeName: c.traineeName,
          courseId: c.courseId,
          courseName: c.courseName || courseName,
          groupId: c.groupId || '',
          groupName: c.groupName || groupName,
          branchId: c.branchId || 'branch-1',
          issueDate: examDate || new Date().toISOString().split('T')[0],
          grade: `${wording.awardTitle} (${c.score}/${totalMarks})`,
          awardTitle: wording.awardTitle,
          customPraise: wording.customPraise,
          certificateText: wording.customPraise,
          lectureTitle: `${examTitle} (${c.score}/${totalMarks})`,
          pointsEarned: wording.points,
          starsCount: wording.stars,
          trainerName: c.trainerName || trainerName,
          managerName,
          certificateTitle: c.rank === 1 ? 'وسام تميز وتفوق' : 'شهادة شكر وتقدير',
          type: c.rank === 1 ? 'excellence' : 'appreciation',
          templateTheme: theme,
          qrPayload: serialNumber
        })
        .catch(() => {});

      return buildA4CertificateStandaloneHtml({
        id: `sel-cert-${c.traineeId}`,
        certificateTitle: c.rank === 1 ? 'وسام تميز وتفوق' : 'شهادة شكر وتقدير',
        type: c.rank === 1 ? 'excellence' : 'appreciation',
        traineeName: c.traineeName,
        traineeCode: c.traineeCode,
        traineePhoto: getResolvedTraineePhoto({ photoUrl: c.traineePhoto } as any) || c.traineePhoto || '',
        courseName: c.courseName || courseName,
        groupName: c.groupName || groupName,
        grade: `${wording.awardTitle} (${c.score}/${totalMarks})`,
        awardTitle: wording.awardTitle,
        customPraise: wording.customPraise,
        lectureTitle: `${examTitle} (${c.score}/${totalMarks})`,
        issueDate: examDate || new Date().toISOString().split('T')[0],
        serialNumber,
        trainerName: c.trainerName || trainerName,
        managerName,
        logoUrl: effectiveLogo,
        signatureImageUrl,
        trainerSignatureUrl,
        templateTheme: theme,
        pointsEarned: wording.points,
        starsCount: wording.stars
      });
    });

    if (printBatchCertificatesAsA4Pdf(certsHtml, `شهادات_الأوائل_${examTitle}`)) {
      const mergedPrinted = Array.from(new Set([...printedIds, ...newOnly.map((c) => c.traineeId)]));
      setPrintedIds(mergedPrinted);
      try { localStorage.setItem(printedStorageKey, JSON.stringify(mergedPrinted)); } catch {}
      copyTextSafely(buildTopAchieversMessage()).catch(() => {});
      onNotify?.(
        `تم تجهيز طباعة ${newOnly.length} شهادة جديدة (A4 PDF) ونسخ الشكر والرابط دون تكرار!`,
        'success'
      );
      try {
        audioService.playClapping(2);
      } catch {}
    }
  };

  const handlePrintHonorBoard = () => {
    if (selectedCandidates.length === 0) {
      onNotify?.('يرجى تحديد طالب واحد على الأقل لطباعة لوحة الشرف', 'warning');
      return;
    }
    printHonorRollSelection({
      examTitle,
      courseName,
      groupName,
      trainerName,
      examDate,
      totalMarks,
      logoUrl: effectiveLogo,
      selectedStudents: selectedCandidates.map((c) => ({
        rank: c.rank,
        name: c.traineeName,
        code: c.traineeCode,
        score: c.score,
        percentage: c.percentage,
        rating: c.rating
      }))
    });
    onNotify?.(`تم تجهيز لوحة شرف لـ ${selectedCandidates.length} طالب للطباعة (A4)!`, 'success');
  };

  return (
    <div
      data-modal-fullscreen={isFullscreen ? 'true' : undefined}
      className={`fixed inset-0 z-[99999] flex items-center justify-center bg-slate-950/75 backdrop-blur-sm animate-in fade-in ${
        isFullscreen ? 'p-0' : 'p-1.5 sm:p-4'
      }`}
      dir="rtl"
    >
      <div
        data-modal-fullscreen={isFullscreen ? 'true' : undefined}
        className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl w-full flex flex-col overflow-hidden text-slate-900 dark:text-slate-100 ${
          isFullscreen
            ? 'w-screen max-w-none h-[100dvh] max-h-[100dvh] rounded-none border-0'
            : 'max-w-[96vw] md:max-w-4xl max-h-[94dvh] rounded-2xl sm:rounded-3xl'
        }`}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50 dark:bg-slate-950 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
              <Crown className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black">تحديد الأوائل للطباعة والتكريم والمشاركة</h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                اختر الطلاب لطباعة شهاداتهم أو نسخ النتيجة ومشاركتها مع كلمة شكر والرابط ({examTitle})
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-modal-fs-toggle="true"
              onClick={() => setIsFullscreen((f) => !f)}
              className="p-2 rounded-xl hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
              title={isFullscreen ? 'تصغير النافذة' : 'ملء الشاشة'}
            >
              {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
              aria-label="إغلاق"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Presets & Theme Bar */}
        <div className="p-3.5 sm:px-5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-slate-900">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => applyPreset('top_only')}
              className="px-2.5 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-black cursor-pointer"
            >
              المركز الأول فقط
            </button>
            <button
              type="button"
              onClick={() => applyPreset('top_three')}
              className="px-2.5 py-1.5 rounded-lg bg-indigo-100 hover:bg-indigo-200 text-indigo-900 text-xs font-black cursor-pointer"
            >
              الثلاثة الأوائل
            </button>
            <button
              type="button"
              onClick={() => applyPreset('top_five')}
              className="px-2.5 py-1.5 rounded-lg bg-blue-100 hover:bg-blue-200 text-blue-900 text-xs font-black cursor-pointer"
            >
              أوائل 5
            </button>
            <button
              type="button"
              onClick={() => applyPreset('all_passed')}
              className="px-2.5 py-1.5 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-900 text-xs font-black cursor-pointer"
            >
              كل الناجحين ({passingSorted.length})
            </button>
            <button
              type="button"
              onClick={() => applyPreset('none')}
              className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-bold cursor-pointer"
            >
              إلغاء الكل
            </button>
          </div>

          <select
            value={theme}
            onChange={(e) => setTheme(e.target.value as CertificateThemeId)}
            className="bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-bold cursor-pointer"
            title="تصميم الشهادة"
          >
            {Object.values(CERTIFICATE_LIGHT_THEMES).map((th) => (
              <option key={th.id} value={th.id}>
                {th.shortLabel}
              </option>
            ))}
          </select>
        </div>

        {/* Compact Share Bar */}
        <div className="px-4 sm:px-5 py-2 border-b border-amber-200/70 dark:border-amber-500/20 bg-amber-50/50 dark:bg-amber-950/20 flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={handleCopyMessage}
            disabled={selectedCandidates.length === 0}
            title="نسخ النتيجة وكلمة الشكر والرابط"
            className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-black flex items-center gap-1 cursor-pointer disabled:opacity-50"
          >
            {copiedMsg ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-sky-600" />}
            <span>{copiedMsg ? 'تم' : 'نسخ'}</span>
          </button>
          <button
            type="button"
            onClick={handleShareWhatsApp}
            disabled={selectedCandidates.length === 0 || isSharingWa}
            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1 cursor-pointer disabled:opacity-50 shadow-xs"
            title={whatsappGroupLink ? 'إرسال لجروب المجموعة المحفوظ' : 'مشاركة على واتساب'}
          >
            {isSharingWa ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <MessageCircle className="w-3.5 h-3.5" />}
            <span>واتساب</span>
          </button>
          <button
            type="button"
            onClick={handlePublishToNagahBook}
            disabled={selectedCandidates.length === 0 || isPostingWall}
            className={`px-2.5 py-1.5 rounded-lg text-white text-xs font-black flex items-center gap-1 cursor-pointer disabled:opacity-50 shadow-xs ${
              postedToWall ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-blue-600 hover:bg-blue-700'
            }`}
            title="نشر الجدد فقط على النجاح بوك دون تكرار"
          >
            {isPostingWall ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : postedToWall ? (
              <Check className="w-3.5 h-3.5" />
            ) : (
              <Globe className="w-3.5 h-3.5" />
            )}
            <span>{postedToWall ? 'نُشر' : 'نشر'}</span>
          </button>
        </div>

        {/* Ranked Students Checklist */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-2">
          {passingSorted.length === 0 ? (
            <div className="py-10 text-center text-slate-500 text-xs font-bold">
              لا توجد درجات ناجحة مرصودة حالياً لهذا الاختبار.
            </div>
          ) : (
            passingSorted.map((c) => {
              const checked = selectedIds.includes(c.traineeId);
              return (
                <button
                  key={c.traineeId}
                  type="button"
                  onClick={() => toggleId(c.traineeId)}
                  className={`w-full text-right p-3 rounded-2xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                    checked
                      ? 'bg-amber-50/70 dark:bg-amber-500/10 border-amber-400 dark:border-amber-500/50 shadow-xs'
                      : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {checked ? (
                      <CheckSquare className="w-5 h-5 text-amber-600 shrink-0" />
                    ) : (
                      <Square className="w-5 h-5 text-slate-400 shrink-0" />
                    )}
                    <span className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-black text-xs tabular-nums shrink-0">
                      {c.rank === 1 ? '🥇' : c.rank === 2 ? '🥈' : c.rank === 3 ? '🥉' : `#${c.rank}`}
                    </span>
                    <div className="min-w-0">
                      <div className="font-black text-xs sm:text-sm truncate flex items-center gap-1.5">
                        <span className="truncate">{c.traineeName}</span>
                        {publishedIds.includes(c.traineeId) && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 font-bold shrink-0">
                            نُشر
                          </span>
                        )}
                        {printedIds.includes(c.traineeId) && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 font-bold shrink-0">
                            طُبع
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        {c.traineeCode || '—'} {c.groupName ? `• ${c.groupName}` : ''}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 tabular-nums">
                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 font-black text-xs">
                      {c.score} / {totalMarks}
                    </span>
                    <span className="px-2 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300 font-black text-[11px]">
                      {c.percentage}%
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-wrap items-center justify-between gap-2.5">
          <div className="text-xs font-black text-slate-600 dark:text-slate-300 tabular-nums">
            المختارون: <span className="text-amber-600 dark:text-amber-400">{selectedCandidates.length}</span> طالب
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrintHonorBoard}
              disabled={selectedCandidates.length === 0}
              className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Trophy className="w-4 h-4 text-amber-500" />
              <span>لوحة شرف المختارين (A4)</span>
            </button>
            <button
              type="button"
              onClick={handlePrintCertificates}
              disabled={selectedCandidates.length === 0}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 text-xs font-black flex items-center gap-1.5 shadow cursor-pointer disabled:opacity-50"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة شهادات المختارين ({selectedCandidates.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Off-screen high-resolution Honor Roll Card captured for WhatsApp & Nagah Book */}
      <div
        aria-hidden="true"
        className="fixed -left-[9999px] top-0 pointer-events-none"
        dir="rtl"
      >
        <div
          ref={honorCardRef}
          className="w-[780px] rounded-3xl border-4 border-amber-400 bg-gradient-to-b from-amber-50 via-white to-amber-50/90 p-7 text-slate-900 shadow-2xl space-y-5"
        >
          <div className="flex items-center justify-between border-b-2 border-amber-200 pb-4">
            <div className="space-y-1">
              <div className="text-xs font-black text-amber-700">🏆 لوحة شرف وتكريم الأوائل الرسمية</div>
              <h2 className="text-2xl font-black text-slate-900">{examTitle}</h2>
              <div className="text-xs font-bold text-slate-600 flex items-center gap-2">
                <span>📚 {courseName || 'الدورة التدريبية'}</span>
                {groupName && (
                  <>
                    <span>•</span>
                    <span>👥 {groupName}</span>
                  </>
                )}
                <span>•</span>
                <span>📅 {examDate || new Date().toLocaleDateString('ar-EG')}</span>
              </div>
            </div>
            {effectiveLogo && (
              <img
                src={effectiveLogo}
                alt=""
                className="w-16 h-16 rounded-2xl object-contain border border-amber-300 bg-white p-1"
              />
            )}
          </div>

          <div className="grid grid-cols-1 gap-2.5">
            {selectedCandidates.slice(0, 12).map((c) => {
              const medal = c.rank === 1 ? '🥇' : c.rank === 2 ? '🥈' : c.rank === 3 ? '🥉' : `#${c.rank}`;
              const bgClass =
                c.rank === 1
                  ? 'bg-gradient-to-l from-amber-200 to-yellow-100 border-amber-400'
                  : c.rank === 2
                    ? 'bg-slate-100 border-slate-300'
                    : c.rank === 3
                      ? 'bg-orange-100 border-orange-300'
                      : 'bg-white border-amber-200';
              return (
                <div
                  key={c.traineeId}
                  className={`flex items-center justify-between px-4 py-3 rounded-2xl border-2 ${bgClass}`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-xl bg-white border border-amber-300 flex items-center justify-center text-lg font-black">
                      {medal}
                    </span>
                    <div>
                      <div className="font-black text-base text-slate-900">{c.traineeName}</div>
                      {c.traineeCode && (
                        <div className="text-[11px] font-bold text-slate-500">كود: {c.traineeCode}</div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 font-black">
                    <span className="px-3 py-1 rounded-xl bg-white border border-slate-200 text-sm text-slate-900">
                      {c.score} / {totalMarks}
                    </span>
                    <span className="px-3 py-1 rounded-xl bg-emerald-600 text-white text-sm">
                      {c.percentage}%
                    </span>
                  </div>
                </div>
              );
            })}
            {selectedCandidates.length > 12 && (
              <div className="text-center text-xs font-black text-amber-800 pt-1">
                + {selectedCandidates.length - 12} طالب متفوق آخرون في قائمة الشرف
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-blue-50 border border-blue-200 px-4 py-3 text-center text-xs font-bold text-blue-900 leading-relaxed">
            💙 خالص الشكر والتقدير لجميع أبطالنا المتفوقين على اجتهادهم الرائع، ولأولياء الأمور الكرام على دعمهم المستمر لأبنائهم!
          </div>

          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 pt-2 border-t border-amber-200">
            <span>🏢 مركز النجاح للتدريب والاستشارات • إشراف: {trainerName}</span>
            {platformUrl && <span dir="ltr" className="text-blue-700 font-black">{platformUrl}</span>}
          </div>
        </div>
      </div>
    </div>
  );
};

