import React, { useState, useRef } from 'react';
import { 
  FileSpreadsheet, 
  Database, 
  Download, 
  Upload, 
  CheckCircle2, 
  AlertTriangle, 
  ShieldCheck, 
  Users, 
  GraduationCap, 
  Landmark, 
  Award, 
  X, 
  Layers, 
  Sparkles, 
  Clock, 
  RotateCcw,
  Check,
  Building2,
  FileCode2,
  HardDrive
} from 'lucide-react';
import { useToast } from '../core/notifications/ToastContext';
import confetti from 'canvas-confetti';
import { 
  exportFullSystemExcel, 
  exportStudentsToExcel, 
  exportTrainersToExcel, 
  exportCertificatesToExcel, 
  exportFinanceToExcel, 
  downloadFullSystemBackupJSON,
  restoreSystemFromBackup 
} from '../utils/exportAndBackupService';
import { FULL_STUDENTS_LIST } from '../features/students/studentsData';
import { DEMO_TRAINERS } from '../core/constants/demoData';

interface BackupAndExportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const BackupAndExportModal: React.FC<BackupAndExportModalProps> = ({ isOpen, onClose }) => {
  const { celebrate, error: toastError, info } = useToast();
  const [activeTab, setActiveTab] = useState<'EXCEL' | 'BACKUP' | 'RESTORE'>('EXCEL');
  const [isExporting, setIsExporting] = useState<string | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);
  const [restoreFile, setRestoreFile] = useState<File | null>(null);
  const [restoreStats, setRestoreStats] = useState<any | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFullExcel = () => {
    setIsExporting('FULL_EXCEL');
    setTimeout(() => {
      try {
        exportFullSystemExcel();
        celebrate('تم تصدير المصنف الشامل Excel بجميع قواعد البيانات بنجاح!');
        confetti({ particleCount: 50, spread: 60, origin: { y: 0.6 } });
      } catch (err: any) {
        toastError('حدث خطأ أثناء تصدير ملف الإكسيل');
      } finally {
        setIsExporting(null);
      }
    }, 600);
  };

  const handleExportStudents = () => {
    setIsExporting('STUDENTS');
    setTimeout(() => {
      exportStudentsToExcel();
      celebrate('تم تصدير سجل الطلاب والحسابات إلى ملف Excel بنجاح!');
      setIsExporting(null);
    }, 400);
  };

  const handleExportTrainers = () => {
    setIsExporting('TRAINERS');
    setTimeout(() => {
      exportTrainersToExcel();
      celebrate('تم تصدير بيانات المدربين إلى ملف Excel بنجاح!');
      setIsExporting(null);
    }, 400);
  };

  const handleExportCertificates = () => {
    setIsExporting('CERTS');
    setTimeout(() => {
      exportCertificatesToExcel();
      celebrate('تم تصدير سجل الشهادات المعتمدة إلى Excel بنجاح!');
      setIsExporting(null);
    }, 400);
  };

  const handleExportFinance = () => {
    setIsExporting('FINANCE');
    setTimeout(() => {
      exportFinanceToExcel();
      celebrate('تم تصدير السجل المالي والخزينة إلى Excel بنجاح!');
      setIsExporting(null);
    }, 400);
  };

  const handleDownloadBackup = () => {
    setIsExporting('JSON_BACKUP');
    setTimeout(() => {
      downloadFullSystemBackupJSON();
      celebrate('تم إنشاء وتحميل ملف النسخة الاحتياطية المشفرة بنجاح!');
      confetti({ particleCount: 60, spread: 70, origin: { y: 0.6 } });
      setIsExporting(null);
    }, 600);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setRestoreFile(file);
      info(`تم اختيار الملف: ${file.name}`);
    }
  };

  const handleExecuteRestore = async () => {
    if (!restoreFile) {
      toastError('يرجى اختيار ملف النسخة الاحتياطية أولاً (.json)');
      return;
    }

    setIsRestoring(true);
    const res = await restoreSystemFromBackup(restoreFile);
    setIsRestoring(false);

    if (res.success) {
      celebrate(res.message);
      confetti({ particleCount: 80, spread: 80, origin: { y: 0.5 } });
      setRestoreStats(res.details);
      setTimeout(() => {
        onClose();
        window.location.reload();
      }, 1800);
    } else {
      toastError(res.message);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200" dir="rtl">
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Modal Header */}
        <div className="p-5 border-b border-slate-800 bg-slate-950/90 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-emerald-500/20 text-emerald-400 rounded-2xl border border-emerald-500/30">
              <HardDrive className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-black text-base sm:text-lg text-white flex items-center gap-2">
                مركز النسخ الاحتياطي وتصدير البيانات
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-950 border border-emerald-800 text-emerald-300 font-mono">Excel & JSON</span>
              </h2>
              <p className="text-xs text-slate-400">تصدير تقارير Excel الفورية، إنشاء نسخ احتياطية شاملة، واستعادة البيانات</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs Bar */}
        <div className="flex border-b border-slate-800 bg-slate-950/50 p-2 gap-2">
          <button
            onClick={() => setActiveTab('EXCEL')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeTab === 'EXCEL'
                ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-300" />
            <span>تصدير ملفات Excel (.xlsx)</span>
          </button>

          <button
            onClick={() => setActiveTab('BACKUP')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeTab === 'BACKUP'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Database className="w-4 h-4 text-indigo-300" />
            <span>نسخة احتياطية كاملة (JSON)</span>
          </button>

          <button
            onClick={() => setActiveTab('RESTORE')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeTab === 'RESTORE'
                ? 'bg-amber-600 text-white shadow-lg shadow-amber-900/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <RotateCcw className="w-4 h-4 text-amber-300" />
            <span>استعادة نسخة احتياطية</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          
          {/* TAB 1: EXCEL EXPORTS */}
          {activeTab === 'EXCEL' && (
            <div className="space-y-4 animate-in fade-in">
              {/* Highlight: Comprehensive Multi-Sheet Workbook */}
              <div className="p-4 bg-gradient-to-r from-emerald-950/40 via-slate-900 to-emerald-950/20 border border-emerald-700/50 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 shadow-lg">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-emerald-500 text-slate-950 rounded-2xl shadow-md">
                    <FileSpreadsheet className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-emerald-300">المصنف الشامل لكافة قواعد بيانات المركز (Master Excel)</h3>
                    <p className="text-[11px] text-slate-300">يجمع في ملف واحد: الطلاب، المدربين، الشهادات، الخزينة، الفروع، وإعدادات المركز</p>
                  </div>
                </div>
                <button
                  onClick={handleFullExcel}
                  disabled={isExporting !== null}
                  className="w-full sm:w-auto px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs rounded-xl flex items-center justify-center gap-2 shadow-md hover:scale-105 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  {isExporting === 'FULL_EXCEL' ? 'جاري تجهيز المصنف...' : 'تحميل المصنف الشامل'}
                </button>
              </div>

              {/* Grid: Individual Department Exports */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-400 px-1">تصدير سريع لكل قسم على حدة:</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  
                  {/* Students Export */}
                  <div className="p-3.5 bg-slate-950/70 border border-slate-800 hover:border-slate-700 rounded-2xl flex items-center justify-between transition-all">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 bg-sky-500/10 text-sky-400 rounded-xl">
                        <Users className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-black text-white">سجل الطلاب والحسابات</div>
                        <div className="text-[10px] text-slate-400 font-mono">{FULL_STUDENTS_LIST.length} طالب مسجل</div>
                      </div>
                    </div>
                    <button
                      onClick={handleExportStudents}
                      disabled={isExporting !== null}
                      className="p-2 bg-sky-600/20 hover:bg-sky-600 text-sky-300 hover:text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
                      title="تصدير للطلاب"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Trainers Export */}
                  <div className="p-3.5 bg-slate-950/70 border border-slate-800 hover:border-slate-700 rounded-2xl flex items-center justify-between transition-all">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 bg-purple-500/10 text-purple-400 rounded-xl">
                        <GraduationCap className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-black text-white">سجل المدربين والمحاضرين</div>
                        <div className="text-[10px] text-slate-400 font-mono">{DEMO_TRAINERS.length} مدرب معتمد</div>
                      </div>
                    </div>
                    <button
                      onClick={handleExportTrainers}
                      disabled={isExporting !== null}
                      className="p-2 bg-purple-600/20 hover:bg-purple-600 text-purple-300 hover:text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
                      title="تصدير للمدربين"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Certificates Export */}
                  <div className="p-3.5 bg-slate-950/70 border border-slate-800 hover:border-slate-700 rounded-2xl flex items-center justify-between transition-all">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 bg-amber-500/10 text-amber-400 rounded-xl">
                        <Award className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-black text-white">الشهادات والاعتمادات</div>
                        <div className="text-[10px] text-slate-400 font-mono">سجلات التوثيق وQR</div>
                      </div>
                    </div>
                    <button
                      onClick={handleExportCertificates}
                      disabled={isExporting !== null}
                      className="p-2 bg-amber-600/20 hover:bg-amber-600 text-amber-300 hover:text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
                      title="تصدير الشهادات"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Finance Export */}
                  <div className="p-3.5 bg-slate-950/70 border border-slate-800 hover:border-slate-700 rounded-2xl flex items-center justify-between transition-all">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-xl">
                        <Landmark className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-black text-white">الخزينة والمعاملات المالية</div>
                        <div className="text-[10px] text-slate-400 font-mono">الإيرادات وسندات الصرف</div>
                      </div>
                    </div>
                    <button
                      onClick={handleExportFinance}
                      disabled={isExporting !== null}
                      className="p-2 bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
                      title="تصدير المالية"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  </div>

                </div>
              </div>
            </div>
          )}

          {/* TAB 2: SYSTEM JSON BACKUP */}
          {activeTab === 'BACKUP' && (
            <div className="space-y-4 animate-in fade-in">
              <div className="p-4 bg-indigo-950/30 border border-indigo-700/50 rounded-2xl space-y-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-indigo-500/20 text-indigo-400 rounded-xl">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-indigo-200">النسخة الاحتياطية الذكية الشاملة (Full JSON Snapshot)</h3>
                    <p className="text-xs text-slate-300">تحتوي النسخة على كامل سجلات المركز، الهوية، الشعار، الختم الرقمي، وحسابات الطلاب والمدربين.</p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 py-2 border-y border-indigo-900/40 text-center">
                  <div className="bg-slate-950/50 p-2 rounded-xl">
                    <div className="text-[10px] text-slate-400">الطلاب والحسابات</div>
                    <div className="text-xs font-black text-sky-400">{FULL_STUDENTS_LIST.length} سجل</div>
                  </div>
                  <div className="bg-slate-950/50 p-2 rounded-xl">
                    <div className="text-[10px] text-slate-400">المدربين والقاعات</div>
                    <div className="text-xs font-black text-purple-400">{DEMO_TRAINERS.length} مدربين</div>
                  </div>
                  <div className="bg-slate-950/50 p-2 rounded-xl">
                    <div className="text-[10px] text-slate-400">الهوية والختم</div>
                    <div className="text-xs font-black text-emerald-400">مشمولة 100%</div>
                  </div>
                </div>

                <button
                  onClick={handleDownloadBackup}
                  disabled={isExporting !== null}
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-black rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-indigo-900/40 hover:scale-[1.01] active:scale-98 transition-all cursor-pointer"
                >
                  <Download className="w-4 h-4 text-amber-300" />
                  {isExporting === 'JSON_BACKUP' ? 'جاري تجميع وحفظ النسخة...' : 'تحميل وحفظ النسخة الاحتياطية الآن (.json)'}
                </button>
              </div>

              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 text-[11px] text-slate-400 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                <span>نصيحة أمنية: يوصى بحفظ نسخة احتياطية أسبوعياً على وحدة تخزين خارجية لضمان سلامة السجلات.</span>
              </div>
            </div>
          )}

          {/* TAB 3: RESTORE BACKUP */}
          {activeTab === 'RESTORE' && (
            <div className="space-y-4 animate-in fade-in">
              <div className="p-4 bg-amber-950/20 border border-amber-800/40 rounded-2xl space-y-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-amber-500/20 text-amber-400 rounded-xl">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-amber-300">استعادة البيانات من ملف نسخة سابقة</h3>
                    <p className="text-xs text-slate-300">قم برفع ملف النسخة الاحتياطية (.json) المولد مسبقاً لاسترجاع كافة البيانات.</p>
                  </div>
                </div>

                {/* Dropzone */}
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-700 hover:border-amber-500/60 bg-slate-950/80 rounded-2xl p-6 text-center cursor-pointer transition-all hover:bg-slate-950"
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept=".json"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  <Upload className="w-8 h-8 text-amber-400 mx-auto mb-2" />
                  {restoreFile ? (
                    <div>
                      <div className="text-xs font-black text-emerald-400 flex items-center justify-center gap-1">
                        <Check className="w-4 h-4" /> تم اختيار: {restoreFile.name}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-1">انقر للتبديل أو اضغط على زر الاستعادة بالأسفل</div>
                    </div>
                  ) : (
                    <div>
                      <div className="text-xs font-black text-slate-200">انقر هنا لاختيار ملف النسخة الاحتياطية (.json)</div>
                      <div className="text-[10px] text-slate-500 mt-1">أو اسحب وأفلت الملف مباشرة في هذا المربع</div>
                    </div>
                  )}
                </div>

                <button
                  onClick={handleExecuteRestore}
                  disabled={!restoreFile || isRestoring}
                  className={`w-full py-3 font-black rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer ${
                    restoreFile && !isRestoring
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-900/30 active:scale-98'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <RotateCcw className={`w-4 h-4 ${isRestoring ? 'animate-spin' : ''}`} />
                  {isRestoring ? 'جاري التحقق والاستعادة...' : 'تأكيد واستعادة النسخة الاحتياطية'}
                </button>
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>نظام الحماية والتصدير المعتمد v3.0</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl transition-colors cursor-pointer"
          >
            إغلاق
          </button>
        </div>

      </div>
    </div>
  );
};
