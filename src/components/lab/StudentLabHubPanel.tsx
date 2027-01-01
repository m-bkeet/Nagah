import React, { useEffect, useState, useCallback } from 'react';
import {
  BookOpen,
  FileCheck2,
  Award,
  Trophy,
  FolderOpen,
  FolderCheck,
  Download,
  ExternalLink,
  Play,
  Star,
  Sparkles,
  CheckCircle2,
  Clock,
  RefreshCw,
  HardDrive,
  Home,
  Lock
} from 'lucide-react';
import {
  LocalFolderStatus,
  StudentFolderContext,
  buildStructuredPathPreview,
  getStudentLocalFolderStatus,
  pickStudentLocalRootFolder,
  saveFileToStudentStructuredFolder
} from '../../utils/studentLocalFolderVault';

export type StudentLabWorkspaceTab = 'feed' | 'books' | 'exams' | 'certificates' | 'badges';

export interface StudentLabHubBook {
  id: string;
  title: string;
  fileName: string;
  fileUrl?: string;
  fileBase64?: string;
  mimeType?: string;
  source?: string;
  timestamp?: number | string;
  isLockedByTrainer?: boolean;
  activationMode?: 'exam' | 'study';
  gradeLabel?: string;
}

export interface StudentLabHubExam {
  id: string;
  title: string;
  description?: string;
  durationMinutes?: number;
  questionsCount?: number;
  totalMarks?: number;
  isCompleted?: boolean;
  isLockedByTrainer?: boolean;
  activationMode?: 'exam' | 'study';
  gradeLabel?: string;
}

export interface StudentLabHubExamResult {
  id: string;
  examId: string;
  examTitle: string;
  score: number;
  maxScore: number;
  percentage: number;
  passed: boolean;
  submittedAt?: string;
}

export interface StudentLabHubCertificate {
  id: string;
  title: string;
  courseName?: string;
  serialNumber?: string;
  issuedAt?: string;
  grade?: string | number;
  imageUrl?: string;
}

export interface StudentLabHubBadge {
  id: string;
  title: string;
  description?: string;
  icon?: string;
  awardedAt?: string;
}

interface StudentLabHubPanelProps {
  activeTab: StudentLabWorkspaceTab;
  onTabChange: (tab: StudentLabWorkspaceTab) => void;
  studentCode: string;
  studentName: string;
  courseName: string;
  groupName: string;
  points: number;
  rank?: number;
  totalPeers?: number;
  pushedFiles: Array<{
    id?: string;
    fileName?: string;
    fileUrl?: string;
    fileBase64?: string;
    mimeType?: string;
    timestamp?: number;
  }>;
  activeExamId?: string | null;
  activeExamTitle?: string | null;
  hideTabsOnDesktop?: boolean;
  hideLocalFolderControls?: boolean;
  onSummaryChange?: (summary: { books: number; exams: number; certificates: number; badges: number }) => void;
  onOpenFileItem: (file: any) => void;
  onStartExam: (examId: string) => void;
  onToast: (msg: string) => void;
}

export const StudentLabHubPanel: React.FC<StudentLabHubPanelProps> = ({
  activeTab,
  onTabChange,
  studentCode,
  studentName,
  courseName,
  groupName,
  points,
  rank = 1,
  totalPeers = 1,
  pushedFiles,
  activeExamId,
  activeExamTitle,
  hideTabsOnDesktop = false,
  hideLocalFolderControls = false,
  onSummaryChange,
  onOpenFileItem,
  onStartExam,
  onToast
}) => {
  const [loading, setLoading] = useState(false);
  const [hubBooks, setHubBooks] = useState<StudentLabHubBook[]>([]);
  const [hubExams, setHubExams] = useState<StudentLabHubExam[]>([]);
  const [hubResults, setHubResults] = useState<StudentLabHubExamResult[]>([]);
  const [hubCerts, setHubCerts] = useState<StudentLabHubCertificate[]>([]);
  const [hubBadges, setHubBadges] = useState<StudentLabHubBadge[]>([]);
  const [presentCount, setPresentCount] = useState<number>(0);
  const [resolvedCourseName, setResolvedCourseName] = useState<string>(courseName || 'الدورة التدريبية');
  const [resolvedGroupName, setResolvedGroupName] = useState<string>(groupName || 'المجموعة');
  const [folderStatus, setFolderStatus] = useState<LocalFolderStatus>({
    supported: false,
    connected: false,
    folderName: '',
    isDesktopNative: false
  });
  const [savingItemId, setSavingItemId] = useState<string | null>(null);

  const folderContext: StudentFolderContext = {
    courseName: resolvedCourseName || courseName || 'الدورة التدريبية',
    groupName: resolvedGroupName || groupName || 'المجموعة',
    studentCode: studentCode || 'STUDENT',
    studentName
  };

  const refreshFolderStatus = useCallback(async () => {
    const st = await getStudentLocalFolderStatus();
    setFolderStatus(st);
  }, []);

  const hubCacheKey = studentCode ? `nagah_student_hub_cache_v1:${studentCode.trim().toUpperCase()}` : '';

  const applyHubPayload = useCallback((data: any) => {
    if (!data?.success) return;
    if (data.trainee?.courseName) setResolvedCourseName(data.trainee.courseName);
    if (data.trainee?.groupName) setResolvedGroupName(data.trainee.groupName);
    if (typeof data.trainee?.presentCount === 'number') setPresentCount(data.trainee.presentCount);
    setHubBooks(Array.isArray(data.books) ? data.books : []);
    setHubExams(Array.isArray(data.exams) ? data.exams : []);
    setHubResults(Array.isArray(data.examResults) ? data.examResults : []);
    setHubCerts(Array.isArray(data.certificates) ? data.certificates : []);
    setHubBadges(Array.isArray(data.badges) ? data.badges : []);
  }, []);

  // Hydrate immediately from local offline cache so student can study/view cached materials without Internet
  useEffect(() => {
    if (!hubCacheKey) return;
    try {
      const raw = localStorage.getItem(hubCacheKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.success) applyHubPayload(parsed);
      }
    } catch {}
  }, [hubCacheKey, applyHubPayload]);

  const loadHubData = useCallback(async () => {
    if (!studentCode) return;
    setLoading(true);
    try {
      const token =
        sessionStorage.getItem('nagah_student_portal_token') ||
        localStorage.getItem('nagah_student_portal_token') ||
        '';
      const resp = await fetch(`/api/agent/student-lab-hub?code=${encodeURIComponent(studentCode)}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (!resp.ok) return;
      const data = await resp.json();
      if (data?.success) {
        applyHubPayload(data);
        if (hubCacheKey) {
          try {
            localStorage.setItem(hubCacheKey, JSON.stringify({ ...data, cachedAt: Date.now() }));
          } catch {}
        }
      }
    } catch {
      // Offline mode seamlessly keeps hydrated cached books/exams/results
    } finally {
      setLoading(false);
    }
  }, [studentCode, hubCacheKey, applyHubPayload]);

  useEffect(() => {
    refreshFolderStatus();
  }, [refreshFolderStatus]);

  useEffect(() => {
    loadHubData();
    const onHubUpdate = () => {
      loadHubData();
    };
    window.addEventListener('nagah:hub_updated', onHubUpdate);
    return () => window.removeEventListener('nagah:hub_updated', onHubUpdate);
  }, [loadHubData]);

  // Merge trainer live pushed files with course library books without duplicates
  const mergedBooks: StudentLabHubBook[] = [];
  const seenKeys = new Set<string>();
  for (const pf of pushedFiles || []) {
    if (!pf) continue;
    const key = String(pf.id || pf.fileName || '');
    if (key && seenKeys.has(key)) continue;
    if (key) seenKeys.add(key);
    mergedBooks.push({
      id: pf.id || `live-${mergedBooks.length}`,
      title: pf.fileName || 'كتاب / ملخص مرسل من المدرب',
      fileName: pf.fileName || 'summary.pdf',
      fileUrl: pf.fileUrl,
      fileBase64: pf.fileBase64,
      mimeType: pf.mimeType,
      source: 'trainer_push',
      timestamp: pf.timestamp
    });
  }
  for (const hb of hubBooks) {
    const key = String(hb.id || hb.fileName || '');
    if (key && seenKeys.has(key)) continue;
    if (key) seenKeys.add(key);
    mergedBooks.push(hb);
  }

  const handleConnectLocalFolder = async () => {
    const res = await pickStudentLocalRootFolder();
    onToast(res.message);
    if (res.ok) {
      await refreshFolderStatus();
    }
  };

  const handleSaveBookToFolder = async (book: StudentLabHubBook) => {
    setSavingItemId(book.id);
    try {
      const res = await saveFileToStudentStructuredFolder({
        context: folderContext,
        category: 'books',
        fileName: book.fileName || `${book.title}.pdf`,
        base64Data: book.fileBase64,
        fileUrl: book.fileUrl,
        promptPermissionIfNeeded: true,
        fallbackBrowserDownload: true
      });
      onToast(res.message);
    } finally {
      setSavingItemId(null);
    }
  };

  const handleSaveExamResultToFolder = async (result: StudentLabHubExamResult) => {
    setSavingItemId(result.id);
    try {
      const reportHtml = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head><meta charset="UTF-8" /><title>نتيجة اختبار — ${result.examTitle}</title>
<style>body{font-family:Segoe UI,Tahoma,Arial,sans-serif;background:#f8fafc;color:#0f172a;padding:32px;max-width:680px;margin:auto}
.card{background:#fff;border:1px solid #cbd5e1;border-radius:18px;padding:28px;box-shadow:0 12px 30px rgba(15,23,42,.08)}
h1{margin:0 0 8px;font-size:22px;color:#0f172a}.meta{color:#475569;font-size:14px;margin-bottom:20px}
.score{font-size:32px;font-weight:900;color:${result.passed ? '#059669' : '#e11d48'};margin:16px 0}</style></head>
<body><div class="card">
<h1>${result.examTitle}</h1>
<div class="meta">الطالب: <strong>${studentName}</strong> (${studentCode})<br/>الدورة: ${folderContext.courseName} — المجموعة: ${folderContext.groupName}</div>
<div class="score">${result.score} / ${result.maxScore} (${result.percentage}%)</div>
<div>الحالة: <strong>${result.passed ? 'ناجح بتفوق' : 'يحتاج مراجعة'}</strong></div>
<div style="margin-top:16px;font-size:12px;color:#64748b">تاريخ التقديم: ${result.submittedAt ? new Date(result.submittedAt).toLocaleString('ar-EG') : new Date().toLocaleString('ar-EG')}</div>
</div></body></html>`;
      const res = await saveFileToStudentStructuredFolder({
        context: folderContext,
        category: 'exams',
        fileName: `${result.examTitle}_النتيجة.html`,
        textContent: reportHtml,
        promptPermissionIfNeeded: true,
        fallbackBrowserDownload: true
      });
      onToast(res.message);
    } finally {
      setSavingItemId(null);
    }
  };

  const handleSaveCertificateToFolder = async (cert: StudentLabHubCertificate) => {
    setSavingItemId(cert.id);
    try {
      if (cert.imageUrl) {
        const isDataUrl = cert.imageUrl.startsWith('data:');
        const ext = cert.imageUrl.toLowerCase().includes('.pdf') ? '.pdf' : '.png';
        const res = await saveFileToStudentStructuredFolder({
          context: folderContext,
          category: 'certificates',
          fileName: `${cert.title}_${cert.serialNumber || cert.id}${ext}`,
          base64Data: isDataUrl ? cert.imageUrl : undefined,
          fileUrl: isDataUrl ? undefined : cert.imageUrl,
          promptPermissionIfNeeded: true,
          fallbackBrowserDownload: true
        });
        onToast(res.message);
      } else {
        const certHtml = `<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="UTF-8" /><title>${cert.title}</title>
<style>body{font-family:Segoe UI,Tahoma,Arial,sans-serif;background:#fefce8;padding:36px;text-align:center}
.frame{max-width:760px;margin:auto;background:#fff;border:6px double #ca8a04;border-radius:20px;padding:40px}
h1{color:#854d0e;font-size:28px;margin-bottom:8px}h2{font-size:24px;color:#0f172a;margin:16px 0}</style></head>
<body><div class="frame"><h1>${cert.title}</h1><p>يُشهد بأن المتدرب</p><h2>${studentName}</h2>
<p>كود الطالب: <strong>${studentCode}</strong></p>
<p>قد أتم متطلبات الدورة: <strong>${cert.courseName || folderContext.courseName}</strong></p>
${cert.serialNumber ? `<p>الرقم المرجعي: ${cert.serialNumber}</p>` : ''}
${cert.issuedAt ? `<p>تاريخ الإصدار: ${new Date(cert.issuedAt).toLocaleDateString('ar-EG')}</p>` : ''}
</div></body></html>`;
        const res = await saveFileToStudentStructuredFolder({
          context: folderContext,
          category: 'certificates',
          fileName: `${cert.title}_${studentCode}.html`,
          textContent: certHtml,
          promptPermissionIfNeeded: true,
          fallbackBrowserDownload: true
        });
        onToast(res.message);
      }
    } finally {
      setSavingItemId(null);
    }
  };

  const starsCount = Math.max(0, Math.floor((Number(points) || 0) / 50));
  const avgExamPct =
    hubResults.length > 0
      ? Math.round(hubResults.reduce((acc, r) => acc + (Number(r.percentage) || 0), 0) / hubResults.length)
      : 0;

  // Built-in milestone achievements so every active student sees motivating progress alongside trainer badges
  const milestoneBadges: StudentLabHubBadge[] = [];
  if (points >= 50) {
    milestoneBadges.push({
      id: 'm-star-1',
      title: 'نجم المعمل الصاعد',
      description: 'تجاوزت 50 نقطة تميز وحضور',
      icon: '⭐'
    });
  }
  if (points >= 250) {
    milestoneBadges.push({
      id: 'm-star-2',
      title: 'بطل التفاعل المتميز',
      description: 'حققت أكثر من 250 نقطة في التدريب',
      icon: '🏆'
    });
  }
  if (hubResults.some((r) => r.percentage >= 90)) {
    milestoneBadges.push({
      id: 'm-exam-top',
      title: 'متفوق الاختبارات',
      description: 'حصلت على 90% فأكثر في أحد الاختبارات',
      icon: '🎯'
    });
  }
  if (presentCount >= 5) {
    milestoneBadges.push({
      id: 'm-att-5',
      title: 'وسام الالتزام والحضور',
      description: `سجلت حضور ${presentCount} حصص بنجاح`,
      icon: '📅'
    });
  }

  const allBadges = [...hubBadges, ...milestoneBadges];

  useEffect(() => {
    onSummaryChange?.({
      books: mergedBooks.length,
      exams: hubExams.length + hubResults.length,
      certificates: hubCerts.length,
      badges: allBadges.length
    });
  }, [onSummaryChange, mergedBooks.length, hubExams.length, hubResults.length, hubCerts.length, allBadges.length]);

  const tabs: Array<{
    id: StudentLabWorkspaceTab;
    label: string;
    icon: React.ElementType;
    count?: number;
  }> = [
    { id: 'feed', label: 'المعمل والحائط', icon: Home },
    { id: 'books', label: 'الكتب والملخصات', icon: BookOpen, count: mergedBooks.length },
    { id: 'exams', label: 'الاختبارات ونتائجي', icon: FileCheck2, count: hubExams.length + hubResults.length },
    { id: 'certificates', label: 'شهاداتي', icon: Award, count: hubCerts.length },
    { id: 'badges', label: 'أوسمتي ونقاطي', icon: Trophy, count: allBadges.length }
  ];

  return (
    <section className="space-y-3" dir="rtl" aria-label="شريط مساحة الطالب في المعمل">
      {/* Compact Workspace Tab Bar + Structured Local Folder Control */}
      <div
        className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-2 sm:p-2.5 shadow-xs flex flex-col lg:flex-row lg:items-center gap-2 ${
          hideTabsOnDesktop && hideLocalFolderControls
            ? 'lg:hidden'
            : hideTabsOnDesktop
            ? 'lg:justify-end'
            : 'lg:justify-between'
        }`}
      >
        <div className={`flex items-center gap-1.5 overflow-x-auto no-scrollbar ${hideTabsOnDesktop ? 'lg:hidden' : ''}`}>
          {tabs.map((t) => {
            const Icon = t.icon;
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  onTabChange(t.id);
                  if (t.id !== 'feed') loadHubData();
                }}
                className={`px-3 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 border ${
                  isActive
                    ? 'bg-emerald-600 text-white border-emerald-700 shadow-xs'
                    : 'bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/70 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200/80 dark:border-slate-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{t.label}</span>
                {typeof t.count === 'number' && t.count > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono font-black ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    {t.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {!hideLocalFolderControls && (
        <div className="flex items-center gap-1.5 shrink-0">
          {folderStatus.supported && (
            <button
              type="button"
              onClick={handleConnectLocalFolder}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-black flex items-center gap-1.5 border transition-all cursor-pointer whitespace-nowrap ${
                folderStatus.connected
                  ? 'bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                  : 'bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/40 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-700'
              }`}
              title={`مسار التنظيم التلقائي: ${buildStructuredPathPreview(folderContext, undefined, folderStatus.folderName || 'مجلد الحفظ')}`}
            >
              {folderStatus.connected ? (
                <FolderCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              ) : (
                <FolderOpen className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              )}
              <span>
                {folderStatus.connected
                  ? `مجلد الحفظ: ${folderStatus.folderName}`
                  : 'اختيار مجلد الحفظ المحلي'}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={loadHubData}
            disabled={loading}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer shrink-0"
            title="تحديث ملفاتي واختباراتي"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
        )}
      </div>

      {/* Structured Local Folder Path Strip (hidden when moved to Left Sidebar) */}
      {!hideLocalFolderControls && activeTab !== 'feed' && (
        <div className="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 flex-wrap text-[11px]">
          <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 min-w-0">
            <HardDrive className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span className="font-bold">مسار الحفظ المنظّم على جهازك:</span>
            <span className="font-mono font-bold text-slate-900 dark:text-white truncate">
              {buildStructuredPathPreview(
                folderContext,
                activeTab === 'books'
                  ? 'books'
                  : activeTab === 'exams'
                  ? 'exams'
                  : activeTab === 'certificates'
                  ? 'certificates'
                  : undefined,
                folderStatus.folderName || 'مجلد الحفظ المحلي'
              )}
            </span>
          </div>
          {!folderStatus.connected && folderStatus.supported && (
            <button
              type="button"
              onClick={handleConnectLocalFolder}
              className="text-emerald-700 dark:text-emerald-400 font-black underline cursor-pointer shrink-0"
            >
              ربط المجلد الآن
            </button>
          )}
        </div>
      )}

      {/* TAB: Books & Summaries */}
      {activeTab === 'books' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-emerald-600" />
                <span>الكتب والملخصات المرسلة ({mergedBooks.length})</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                تُفتح مباشرة من الشبكة المحلية وتُحفظ في مجلدك المنظّم لتصفحها في أي وقت دون إنترنت.
              </p>
            </div>
          </div>

          {mergedBooks.length === 0 ? (
            <div className="p-8 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-500 dark:text-slate-400">
              لم يرسل المدرب كتباً أو ملخصات بعد — سيظهر أي ملف يرسله المدرب هنا فوراً.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {mergedBooks.map((book) => {
                const isLocked = Boolean(book.isLockedByTrainer);
                return (
                <div
                  key={book.id}
                  className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                    isLocked
                      ? 'bg-slate-100/70 dark:bg-slate-950/60 border-slate-200/80 dark:border-slate-800/80 opacity-80'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate flex items-center gap-1.5">
                      {isLocked && <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                      <span className="truncate">{book.title || book.fileName}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5 flex-wrap">
                      <span>
                        {book.source === 'grade_revision_pack'
                          ? 'ملخص الصف المخزّن محلياً'
                          : book.source === 'trainer_push'
                          ? 'مرسل من المدرب بالمعمل'
                          : 'مكتبة الدورة'}
                      </span>
                      {isLocked ? (
                        <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-black text-[10px]">
                          مغلق حتى تفعيله من المدرب
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold text-[10px]">
                          مفتوح للمذاكرة
                        </span>
                      )}
                      {book.timestamp && (
                        <span>· {new Date(book.timestamp).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        if (isLocked) {
                          onToast('هذا الكتاب أو الملخص مغلق حالياً حتى يقوم المدرب بتفعيله لمجموعتك.');
                          return;
                        }
                        onOpenFileItem(book);
                      }}
                      disabled={isLocked}
                      className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1 ${
                        isLocked
                          ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                          : 'bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-900 cursor-pointer'
                      }`}
                    >
                      {isLocked ? <Lock className="w-3.5 h-3.5" /> : <BookOpen className="w-3.5 h-3.5" />}
                      <span>{isLocked ? 'مغلق' : 'فتح'}</span>
                    </button>
                    {!isLocked && (
                      <button
                        type="button"
                        disabled={savingItemId === book.id}
                        onClick={() => handleSaveBookToFolder(book)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-1 cursor-pointer disabled:opacity-60"
                        title="حفظ في مجلد الكتب والملخصات المنظم"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{savingItemId === book.id ? 'جارٍ الحفظ...' : 'حفظ محلي'}</span>
                      </button>
                    )}
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: Exams & Past Results */}
      {activeTab === 'exams' && (
        <div className="space-y-4">
          {activeExamId && (
            <div className="p-4 rounded-2xl bg-gradient-to-l from-emerald-600 to-teal-600 text-white flex items-center justify-between gap-3 flex-wrap shadow-md">
              <div>
                <div className="text-xs font-bold opacity-90">اختبار نشط مرسل من المدرب الآن</div>
                <div className="text-base font-black mt-0.5">{activeExamTitle || 'اختبار المعمل التفاعلي'}</div>
                <div className="text-[11px] opacity-90 mt-0.5">
                  تصحيح محلي فوري على جهازك بدون تقطيع وإرسال النتيجة للمدرب لحظياً
                </div>
              </div>
              <button
                type="button"
                onClick={() => onStartExam(activeExamId)}
                className="px-4 py-2 rounded-xl bg-white text-emerald-800 hover:bg-emerald-50 font-black text-xs flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Play className="w-4 h-4 fill-emerald-700" />
                <span>ابدأ الاختبار الآن</span>
              </button>
            </div>
          )}

          {/* Available Published Exams */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
            <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <span>الاختبارات المتاحة لدورتك ({hubExams.length})</span>
            </h2>
            {hubExams.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                لا توجد اختبارات منشورة حالياً — فور إرسال المدرب لأي اختبار سيظهر هنا فوراً.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {hubExams.map((ex) => {
                  const isLocked = Boolean(ex.isLockedByTrainer);
                  const isStudyMode = ex.activationMode === 'study';
                  return (
                  <div
                    key={ex.id}
                    className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                      isLocked
                        ? 'bg-slate-100/70 dark:bg-slate-950/60 border-slate-200/80 dark:border-slate-800/80 opacity-85'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate flex items-center gap-1.5">
                        {isLocked && <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                        <span className="truncate">{ex.title}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5 flex-wrap">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {ex.durationMinutes || 20} دقيقة
                        </span>
                        {ex.questionsCount ? <span>· {ex.questionsCount} سؤال</span> : null}
                        {isLocked ? (
                          <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-black text-[10px]">
                            مغلق حتى تفعيل المدرب
                          </span>
                        ) : isStudyMode ? (
                          <span className="px-1.5 py-0.5 rounded bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300 font-black text-[10px]">
                            وضع المذاكرة
                          </span>
                        ) : (
                          <span className="px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold text-[10px]">
                            وضع الاختبار
                          </span>
                        )}
                        {ex.isCompleted && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold text-[10px]">
                            تم التقديم
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isLocked && !ex.isCompleted}
                      onClick={() => {
                        if (isLocked && !ex.isCompleted) {
                          onToast('هذا النموذج مغلق حالياً حتى يقوم المدرب بتفعيله لمجموعتك أو لك.');
                          return;
                        }
                        onStartExam(ex.id);
                      }}
                      className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1 shrink-0 ${
                        isLocked && !ex.isCompleted
                          ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                          : ex.isCompleted
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                          : 'bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer'
                      }`}
                    >
                      {isLocked && !ex.isCompleted ? <Lock className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      <span>
                        {isLocked && !ex.isCompleted
                          ? 'مغلق'
                          : ex.isCompleted
                          ? 'نتيجتي والأخطاء'
                          : isStudyMode
                          ? 'مذاكرة'
                          : 'دخول'}
                      </span>
                    </button>
                  </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Past Graded Exam Results */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-emerald-600" />
                <span>نتائج اختباراتي السابقة ({hubResults.length})</span>
              </h2>
              {hubResults.length > 0 && (
                <span className="px-2.5 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-black">
                  المتوسط العام: {avgExamPct}%
                </span>
              )}
            </div>
            {hubResults.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                لم تقدّم اختبارات بعد — ستظهر درجاتك وتقاريرك هنا تلقائياً فور إنهاء كل اختبار.
              </p>
            ) : (
              <div className="space-y-2">
                {hubResults.map((res) => (
                  <div
                    key={res.id}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 flex-wrap"
                  >
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">{res.examTitle}</div>
                      {res.submittedAt && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {new Date(res.submittedAt).toLocaleString('ar-EG')}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`px-2.5 py-1 rounded-lg font-mono text-xs font-black ${
                          res.passed
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                        }`}
                      >
                        {res.score} / {res.maxScore} ({res.percentage}%)
                      </span>
                      <button
                        type="button"
                        disabled={savingItemId === res.id}
                        onClick={() => handleSaveExamResultToFolder(res)}
                        className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        title="حفظ نسخة من النتيجة في مجلدك المحلي"
                      >
                        <Download className="w-3 h-3" />
                        <span>حفظ</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: Certificates */}
      {activeTab === 'certificates' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
          <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-500" />
            <span>شهاداتي الرسمية ({hubCerts.length})</span>
          </h2>
          {hubCerts.length === 0 ? (
            <div className="p-8 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-500 dark:text-slate-400">
              لم تصدر لك شهادات بعد — عند إصدار أي شهادة من المركز ستظهر هنا جاهزة للعرض والحفظ في مجلدك المحلي.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {hubCerts.map((cert) => (
                <div
                  key={cert.id}
                  className="p-4 rounded-2xl bg-gradient-to-l from-amber-50/80 to-white dark:from-amber-950/25 dark:to-slate-950 border border-amber-200/90 dark:border-amber-800/60 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div className="text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate">{cert.title}</div>
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 space-y-0.5">
                      {cert.courseName && <div>الدورة: {cert.courseName}</div>}
                      {cert.serialNumber && (
                        <div className="font-mono text-[10px]">الرقم المرجعي: {cert.serialNumber}</div>
                      )}
                      {cert.issuedAt && <div>تاريخ الإصدار: {new Date(cert.issuedAt).toLocaleDateString('ar-EG')}</div>}
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5 shrink-0">
                    {cert.imageUrl && (
                      <a
                        href={cert.imageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black flex items-center justify-center gap-1"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>عرض</span>
                      </a>
                    )}
                    <button
                      type="button"
                      disabled={savingItemId === cert.id}
                      onClick={() => handleSaveCertificateToFolder(cert)}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>حفظ محلي</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB: Badges & Points */}
      {activeTab === 'badges' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
              <div className="text-[11px] font-bold text-amber-700 dark:text-amber-300 flex items-center gap-1">
                <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                <span>إجمالي النقاط</span>
              </div>
              <div className="text-xl font-black text-slate-900 dark:text-white mt-1 tabular-nums">{points}</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800">
              <div className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-1">
                <Trophy className="w-3.5 h-3.5" />
                <span>الترتيب بالمجموعة</span>
              </div>
              <div className="text-xl font-black text-slate-900 dark:text-white mt-1 tabular-nums">
                #{rank} <span className="text-xs font-bold text-slate-500">من {totalPeers}</span>
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
              <div className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">النجوم المكتسبة</div>
              <div className="text-xl font-black text-slate-900 dark:text-white mt-1 tabular-nums">⭐ {starsCount}</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800">
              <div className="text-[11px] font-bold text-sky-700 dark:text-sky-300">أيام الحضور</div>
              <div className="text-xl font-black text-slate-900 dark:text-white mt-1 tabular-nums">{presentCount}</div>
            </div>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-amber-500" />
              <span>أوسمتي وإنجازاتي ({allBadges.length})</span>
            </h3>
            {allBadges.length === 0 ? (
              <div className="p-6 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-500 dark:text-slate-400">
                شارك في الحصة والاختبارات لجمع أول وسام تميز لك!
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {allBadges.map((b) => (
                  <div
                    key={b.id}
                    className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center gap-3"
                  >
                    <div className="w-11 h-11 rounded-2xl bg-amber-100 dark:bg-amber-950/70 flex items-center justify-center text-2xl shrink-0">
                      {b.icon || '🏅'}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate">{b.title}</div>
                      {b.description && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">{b.description}</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
