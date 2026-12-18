import React, { useState, useEffect } from 'react';
import {
  X,
  Search,
  FileText,
  Download,
  BookOpen,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ExternalLink,
  LogOut,
  Upload,
  FileCheck2,
  Copy,
  Check,
  Trash2
} from 'lucide-react';
import { GoogleDriveService, DriveLibraryFile } from '../../services/googleDrive';
import { extractPdfPagesFromBuffer, ExtractedPdfResult } from '../../utils/pdfTextExtractor';

interface GoogleDriveBookImporterModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultQuery?: string;
  onSelectForMaterial?: (payload: {
    fileId: string;
    fileName: string;
    driveUrl: string;
    extracted?: ExtractedPdfResult;
  }) => void;
  onExtractedForExam?: (payload: {
    fileName: string;
    extracted: ExtractedPdfResult;
  }) => void;
  mode?: 'material' | 'exam' | 'both';
}

const PRESET_QUERIES = [
  { label: 'الصف الرابع (ICT 4)', query: '4' },
  { label: 'الصف الخامس (ICT 5)', query: '5' },
  { label: 'الصف السادس (ICT 6)', query: '6' },
  { label: 'أولى إعدادي', query: 'Prep 1' },
  { label: 'تالتة إعدادي 2027', query: 'Prep 3' },
  { label: 'بكالوريا / 2 ثانوي', query: 'Programming' },
  { label: 'الكل (PDF / Docs)', query: '' }
];

export const GoogleDriveBookImporterModal: React.FC<GoogleDriveBookImporterModalProps> = ({
  isOpen,
  onClose,
  defaultQuery = '',
  onSelectForMaterial,
  onExtractedForExam,
  mode = 'both'
}) => {
  const [connectedUser, setConnectedUser] = useState<{ email?: string; name?: string; picture?: string } | null>(null);
  const [hasToken, setHasToken] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>(defaultQuery);
  const [files, setFiles] = useState<DriveLibraryFile[]>([]);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);

  // Selected file & PDF extraction state
  const [selectedFile, setSelectedFile] = useState<DriveLibraryFile | null>(null);
  const [fileBuffer, setFileBuffer] = useState<ArrayBuffer | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [startPage, setStartPage] = useState<number>(1);
  const [endPage, setEndPage] = useState<number>(12);
  const [extracted, setExtracted] = useState<ExtractedPdfResult | null>(null);
  const [copiedText, setCopiedText] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) return;
    const token = GoogleDriveService.getStoredToken();
    const user = GoogleDriveService.getConnectedUser();
    setHasToken(!!token);
    setConnectedUser(user);
    if (token) {
      loadDriveFiles(searchQuery);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleGoogleSignIn = async (force = false) => {
    setErrorMsg(null);
    setIsLoadingFiles(true);
    try {
      await GoogleDriveService.requestAccessToken(force);
      setHasToken(true);
      setConnectedUser(GoogleDriveService.getConnectedUser());
      await loadDriveFiles(searchQuery);
    } catch (err: any) {
      setErrorMsg(err?.message || 'تعذر ربط حساب Google Drive');
    } finally {
      setIsLoadingFiles(false);
    }
  };

  const loadDriveFiles = async (q: string) => {
    setErrorMsg(null);
    setIsLoadingFiles(true);
    try {
      const results = await GoogleDriveService.searchDrivePdfFiles(q);
      setFiles(results);
    } catch (err: any) {
      setErrorMsg(err?.message || 'تعذر البحث في Google Drive');
      if (err?.message?.includes('انتهت صلاحية')) {
        setHasToken(false);
      }
    } finally {
      setIsLoadingFiles(false);
    }
  };

  const handleMultiGradeScan = async () => {
    setErrorMsg(null);
    setIsLoadingFiles(true);
    try {
      const results = await GoogleDriveService.scanCurriculumLibraryFiles();
      setFiles(results);
      setSearchQuery('');
    } catch (err: any) {
      setErrorMsg(err?.message || 'تعذر فحص ملفات المناهج في Google Drive');
      if (err?.message?.includes('انتهت صلاحية')) {
        setHasToken(false);
      }
    } finally {
      setIsLoadingFiles(false);
    }
  };

  const handleSelectDriveFile = async (file: DriveLibraryFile) => {
    setSelectedFile(file);
    setExtracted(null);
    setFileBuffer(null);
    setErrorMsg(null);
    setIsDownloading(true);
    try {
      const buf = await GoogleDriveService.downloadDriveFileArrayBuffer(file.id, file.mimeType);
      setFileBuffer(buf);
      const parsed = await extractPdfPagesFromBuffer(buf, { startPage, endPage, maxPages: 25 });
      setExtracted(parsed);
      setEndPage(Math.min(parsed.totalPages, endPage));
    } catch (err: any) {
      setErrorMsg(err?.message || 'تعذر قراءة محتوى الملف');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleReExtractRange = async () => {
    if (!fileBuffer) return;
    setIsDownloading(true);
    setErrorMsg(null);
    try {
      const parsed = await extractPdfPagesFromBuffer(fileBuffer, {
        startPage: Math.max(1, startPage),
        endPage: Math.max(startPage, endPage),
        maxPages: 30
      });
      setExtracted(parsed);
    } catch (err: any) {
      setErrorMsg(err?.message || 'فشل إعادة استخراج الصفحات');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleLocalPdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setIsDownloading(true);
    try {
      const buf = await file.arrayBuffer();
      const synthetic: DriveLibraryFile = {
        id: 'local-' + Date.now(),
        name: file.name,
        mimeType: file.type || 'application/pdf',
        size: String(file.size)
      };
      setSelectedFile(synthetic);
      setFileBuffer(buf);
      const parsed = await extractPdfPagesFromBuffer(buf, { startPage, endPage, maxPages: 25 });
      setExtracted(parsed);
    } catch (err: any) {
      setErrorMsg(err?.message || 'تعذر قراءة ملف PDF المحلي');
    } finally {
      setIsDownloading(false);
      e.target.value = '';
    }
  };

  const formatBytes = (sizeStr?: string) => {
    const bytes = Number(sizeStr || 0);
    if (!bytes) return 'ملف سحابي';
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="fixed inset-0 z-[120] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4" dir="rtl">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 bg-slate-50 dark:bg-slate-900/90">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400 flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                مستورد الكتب والمذكرات من Google Drive
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                اقرأ الكتب والملفات مباشرة من حسابك واستخرج الدروس والأسئلة تلقائياً
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {hasToken && (
              <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <span>{connectedUser?.email || connectedUser?.name || 'متصل بـ Google'}</span>
                {!confirmDisconnect ? (
                  <button
                    onClick={() => setConfirmDisconnect(true)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-rose-600 dark:text-rose-400 flex items-center gap-1 cursor-pointer"
                    title="فصل حساب Google Drive"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>فصل</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        GoogleDriveService.disconnect();
                        setHasToken(false);
                        setConnectedUser(null);
                        setFiles([]);
                        setConfirmDisconnect(false);
                      }}
                      className="px-2 py-1 rounded bg-rose-600 text-white text-xs font-bold cursor-pointer"
                    >
                      تأكيد الفصل
                    </button>
                    <button
                      onClick={() => setConfirmDisconnect(false)}
                      className="px-2 py-1 rounded bg-slate-200 dark:bg-slate-700 text-xs cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>
                )}
              </div>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
              {!hasToken && (
                <button
                  onClick={() => handleGoogleSignIn(true)}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold shrink-0 cursor-pointer"
                >
                  إعادة الربط
                </button>
              )}
            </div>
          )}

          {/* Zero-storage reassurance banner for huge 65MB+ PDFs */}
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 text-emerald-900 dark:text-emerald-200 text-xs flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>بدون استهلاك مساحة قاعدة البيانات:</strong> يتم فتح وقراءة ملفات الـ PDF الكبيرة (حتى 65 ميجا أو أكثر) <strong>داخل جهازك فقط</strong> لاستخراج النصوص والأسئلة والملخصات ثم تُفرّغ الذاكرة فوراً دون رفع الملف للسيرفر.
            </span>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer shrink-0">
              <Upload className="w-3.5 h-3.5" />
              <span>افتح كتاب PDF من جهازك</span>
              <input type="file" accept="application/pdf,.pdf" className="hidden" onChange={handleLocalPdfUpload} />
            </label>
          </div>

          {/* Auth / Local fallback bar */}
          {!hasToken && (
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  اربط Google Drive لتصفح كتبك ومذكراتك السحابية
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                  يسمح بالبحث وقراءة ملفات PDF وDocs بصلاحية القراءة الآمنة دون أي تعديل على ملفاتك.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  onClick={() => handleGoogleSignIn(true)}
                  disabled={isLoadingFiles}
                  className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-bold shadow-sm cursor-pointer"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z" />
                    <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z" />
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z" />
                  </svg>
                  <span>Sign in with Google</span>
                </button>

                <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 dark:bg-slate-700 hover:bg-slate-700 text-white text-xs font-bold cursor-pointer">
                  <Upload className="w-4 h-4" />
                  <span>أو رفع PDF من الجهاز</span>
                  <input type="file" accept="application/pdf,.pdf" className="hidden" onChange={handleLocalPdfUpload} />
                </label>
              </div>
            </div>
          )}

          {/* Search & Presets */}
          {hasToken && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[240px]">
                  <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && loadDriveFiles(searchQuery)}
                    placeholder="ابحث باسم الكتاب أو المادة في Google Drive (مثال: ICT 4 أو رابعة)..."
                    className="w-full pr-9 pl-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <button
                  onClick={() => loadDriveFiles(searchQuery)}
                  disabled={isLoadingFiles}
                  className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${isLoadingFiles ? 'animate-spin' : ''}`} />
                  <span>بحث</span>
                </button>
                <button
                  type="button"
                  onClick={handleMultiGradeScan}
                  disabled={isLoadingFiles}
                  className="px-3.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  title="مسح تلقائي لكل ملفات المناهج في Google Drive وتصنيفها حسب الصفوف"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>فحص ومطابقة كتب كل الصفوف</span>
                </button>
                <label className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold cursor-pointer">
                  <Upload className="w-4 h-4" />
                  <span>ملف PDF محلي</span>
                  <input type="file" accept="application/pdf,.pdf" className="hidden" onChange={handleLocalPdfUpload} />
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {PRESET_QUERIES.map((p) => (
                  <button
                    key={p.label}
                    onClick={() => {
                      setSearchQuery(p.query);
                      loadDriveFiles(p.query);
                    }}
                    className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Split pane: Files list + Extraction Preview */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Drive Files List */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col max-h-[380px]">
              <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs font-bold">
                <span>ملفات PDF والكتب ({files.length})</span>
                {isLoadingFiles && <span className="text-blue-600">جاري التحميل...</span>}
              </div>
              <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {files.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                    {hasToken
                      ? 'لا توجد ملفات مطابقة لهذا البحث. جرب كلمة بحث أخرى أو اختر "الكل".'
                      : 'سجل الدخول بحساب Google لعرض ملفات Drive أو ارفع ملف PDF محلياً.'}
                  </div>
                ) : (
                  files.map((f) => {
                    const isSelected = selectedFile?.id === f.id;
                    return (
                      <button
                        key={f.id}
                        onClick={() => handleSelectDriveFile(f)}
                        className={`w-full text-right p-3.5 flex items-start justify-between gap-3 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-blue-50 dark:bg-blue-950/40'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{f.name}</p>
                            <div className="flex flex-wrap items-center gap-2 mt-0.5">
                              {f.detectedGradeKey && f.detectedGradeKey !== 'general' && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-200">
                                  {f.detectedGradeLabelAr}
                                </span>
                              )}
                              <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                                {formatBytes(f.size)}
                                {f.modifiedTime ? ` · ${new Date(f.modifiedTime).toLocaleDateString('ar-EG')}` : ''}
                              </span>
                            </div>
                          </div>
                        </div>
                        {f.webViewLink && (
                          <a
                            href={f.webViewLink}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 shrink-0"
                            title="فتح في Google Drive"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Extracted Text & Action Panel */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col max-h-[380px]">
              {!selectedFile ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-500 dark:text-slate-400 p-6">
                  <FileCheck2 className="w-9 h-9 mb-2 text-slate-400" />
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    اختر كتاباً أو مذكرة PDF من القائمة
                  </p>
                  <p className="text-[11px] mt-1">
                    سيقوم النظام بقراءة الصفحات واستخراج العناوين لتوليد الأسئلة أو ربطه كمقرر للمجموعة.
                  </p>
                </div>
              ) : isDownloading ? (
                <div className="flex-1 flex flex-col items-center justify-center gap-2 text-xs text-blue-600 dark:text-blue-400">
                  <RefreshCw className="w-6 h-6 animate-spin" />
                  <span>جاري تنزيل واستخراج نص الكتاب من الصفحات ({startPage} – {endPage})...</span>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{selectedFile.name}</p>
                      {extracted && (
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          إجمالي الصفحات: {extracted.totalPages} · المستخرج: ص{extracted.startPage}–{extracted.endPage}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs">
                      <input
                        type="number"
                        min={1}
                        max={extracted?.totalPages || 999}
                        value={startPage}
                        onChange={(e) => setStartPage(Number(e.target.value) || 1)}
                        className="w-14 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-center tabular-nums"
                      />
                      <span>—</span>
                      <input
                        type="number"
                        min={startPage}
                        max={extracted?.totalPages || 999}
                        value={endPage}
                        onChange={(e) => setEndPage(Number(e.target.value) || startPage)}
                        className="w-14 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-center tabular-nums"
                      />
                      <button
                        onClick={handleReExtractRange}
                        className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-xs font-bold cursor-pointer"
                      >
                        قراءة
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto my-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-[11px] leading-relaxed whitespace-pre-wrap font-mono text-slate-700 dark:text-slate-300">
                    {extracted?.combinedText?.slice(0, 4000) || 'لم يتم العثور على نص قابل للاستخراج (قد يكون ملفاً مصوراً — يمكن توليد الأسئلة منه عبر الـ AI مباشرة).'}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                    {extracted?.combinedText && (
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(extracted.combinedText);
                            setCopiedText(true);
                            setTimeout(() => setCopiedText(false), 2000);
                          } catch {}
                        }}
                        className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        title="نسخ نص الصفحات المستخرجة لتلصقه أو ترسله للمنصة"
                      >
                        {copiedText ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedText ? 'تم النسخ' : 'نسخ النص'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFile(null);
                        setFileBuffer(null);
                        setExtracted(null);
                        setCopiedText(false);
                      }}
                      className="px-2.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
                      title="إزالة الملف فوراً من الذاكرة بعد الانتهاء"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>إزالة</span>
                    </button>

                    {(mode === 'material' || mode === 'both') && onSelectForMaterial && !selectedFile.id.startsWith('local-') && (
                      <button
                        onClick={() => {
                          onSelectForMaterial({
                            fileId: selectedFile.id,
                            fileName: selectedFile.name,
                            driveUrl: selectedFile.webViewLink || `https://drive.google.com/file/d/${selectedFile.id}/view`,
                            extracted: extracted || undefined
                          });
                          onClose();
                        }}
                        className="flex-1 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>ربط الكتاب كمقرر</span>
                      </button>
                    )}

                    {(mode === 'exam' || mode === 'both') && onExtractedForExam && extracted && (
                      <button
                        onClick={() => {
                          onExtractedForExam({
                            fileName: selectedFile.name,
                            extracted
                          });
                          onClose();
                        }}
                        className="flex-1 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Sparkles className="w-4 h-4" />
                        <span>استخراج أسئلة وملخص</span>
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
