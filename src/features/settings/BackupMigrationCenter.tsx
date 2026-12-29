import React, { useState, useRef } from 'react';
import { 
  FileSpreadsheet, 
  Database, 
  Download, 
  UploadCloud, 
  ShieldCheck, 
  Users, 
  GraduationCap, 
  Landmark, 
  Award, 
  Layers, 
  RotateCcw,
  Sparkles,
  HardDrive,
  CheckCircle2,
  FileCode2,
  Upload,
  Check,
  AlertTriangle
} from 'lucide-react';
import { ImportCenterView } from '../import/ImportCenterView';
import { useToast } from '../../core/notifications/ToastContext';
import confetti from 'canvas-confetti';
import { 
  exportFullSystemExcel, 
  exportStudentsToExcel, 
  exportTrainersToExcel, 
  exportCertificatesToExcel, 
  exportFinanceToExcel, 
  downloadFullSystemBackupJSON,
  restoreSystemFromBackup 
} from '../../utils/exportAndBackupService';
import { FULL_STUDENTS_LIST } from '../students/studentsData';
import { DEMO_TRAINERS } from '../../core/constants/demoData';

export const BackupMigrationCenter: React.FC = () => {
  const { celebrate, error: toastError, info } = useToast();
  const [activeTab, setActiveTab] = useState<'EXPORT_BACKUP' | 'RESTORE' | 'IMPORT'>('EXPORT_BACKUP');
  const [isExporting, setIsExporting] = useState<string | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);
  const [restoreFile, setRestoreFile] = useState<File | null>(null);
  const [restoreStats, setRestoreStats] = useState<any | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFullExcel = () => {
    setIsExporting('FULL_EXCEL');
    setTimeout(() => {
      try {
        exportFullSystemExcel();
        celebrate('تم تصدير المصنف الشامل Excel بجميع قواعد البيانات بنجاح!');
        confetti({ particleCount: 60, spread: 70, origin: { y: 0.6 } });
      } catch (e) {
        toastError('حدث خطأ أثناء تصدير ملف الإكسيل');
      } finally {
        setIsExporting(null);
      }
    }, 500);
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
      confetti({ particleCount: 70, spread: 80, origin: { y: 0.6 } });
      setIsExporting(null);
    }, 500);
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
        window.location.reload();
      }, 2000);
    } else {
      toastError(res.message);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300" dir="rtl">
      {/* Top Header Card */}
      <div className="bg-gradient-to-r from-[#121b2f] via-[#10192d] to-[#121b2f] border border-slate-800 rounded-3xl p-6 shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="p-4 bg-emerald-500/20 text-emerald-400 rounded-2xl border border-emerald-500/30 shadow-inner">
              <HardDrive className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-white flex items-center gap-3">
                مركز النسخ الاحتياطي وتصدير واستيراد البيانات
                <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-950 border border-emerald-700 text-emerald-300 font-mono">
                  Enterprise Data Engine
                </span>
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                تصدير السجلات إلى جداول Excel متقدمة، إنشاء نسخ احتياطية شاملة، واستيراد ومعالجة البيانات القديمة
              </p>
            </div>
          </div>

          {/* Direct Quick Action Buttons */}
          <div className="flex items-center gap-2.5 w-full md:w-auto">
            <button
              onClick={handleFullExcel}
              disabled={isExporting !== null}
              className="flex-1 md:flex-initial px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/40 hover:scale-105 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>{isExporting === 'FULL_EXCEL' ? 'جاري التصدير...' : 'تصدير مصنف Excel شامل'}</span>
            </button>

            <button
              onClick={handleDownloadBackup}
              disabled={isExporting !== null}
              className="flex-1 md:flex-initial px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-indigo-950/40 hover:scale-105 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
            >
              <Database className="w-4 h-4 text-amber-300" />
              <span>{isExporting === 'JSON_BACKUP' ? 'جاري التجهيز...' : 'تحميل نسخة احتياطية (JSON)'}</span>
            </button>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex flex-wrap items-center gap-2 mt-6 border-t border-slate-800/80 pt-4">
          <button
            onClick={() => setActiveTab('EXPORT_BACKUP')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeTab === 'EXPORT_BACKUP'
                ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-950/40'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-300" />
            <span>تصدير ملفات Excel والنسخ الاحتياطي</span>
          </button>

          <button
            onClick={() => setActiveTab('RESTORE')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeTab === 'RESTORE'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-950/40'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <RotateCcw className="w-4 h-4 text-indigo-300" />
            <span>استعادة نسخة احتياطية (Restore JSON)</span>
          </button>

          <button
            onClick={() => setActiveTab('IMPORT')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeTab === 'IMPORT'
                ? 'bg-sky-600 text-white shadow-lg shadow-sky-950/40'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <UploadCloud className="w-4 h-4 text-sky-300" />
            <span>استيراد وترحيل البيانات القديمة</span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      {activeTab === 'EXPORT_BACKUP' ? (
        <div className="space-y-6 animate-in fade-in">
          {/* Master Excel Banner */}
          <div className="bg-[#121b2f] border border-emerald-600/40 rounded-3xl p-6 shadow-xl relative overflow-hidden">
            <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
              <div className="flex items-start gap-4">
                <div className="p-4 bg-emerald-500 text-slate-950 rounded-2xl shadow-lg">
                  <FileSpreadsheet className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-lg font-black text-white">تصدير المصنف الشامل (Master Multi-Tab Excel Workbook)</h3>
                  <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
                    يقوم هذا الزر بتوليد مصنف إكسيل متكامل يحتوي على كافة جداول النظام في أوراق عمل منفصلة ومنسقة (الطلاب والحسابات، المدربين، الشهادات المعتمدة، الخزينة، الفروع والمعامل).
                  </p>
                </div>
              </div>

              <button
                onClick={handleFullExcel}
                disabled={isExporting !== null}
                className="w-full lg:w-auto px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm rounded-2xl flex items-center justify-center gap-2 shadow-xl hover:scale-105 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
              >
                <Download className="w-5 h-5" />
                {isExporting === 'FULL_EXCEL' ? 'جاري تجهيز الملف...' : 'تصدير المصنف الشامل فوراً'}
              </button>
            </div>
          </div>

          {/* Individual Export Cards */}
          <div>
            <h3 className="text-sm font-black text-slate-300 mb-3 px-1">تصدير تقارير إكسيل مخصصة لكل إدارة:</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              
              {/* Students Card */}
              <div className="bg-[#10192d] border border-slate-800 hover:border-slate-700 rounded-2xl p-5 flex flex-col justify-between space-y-4 shadow-md transition-all">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="p-3 bg-sky-500/10 text-sky-400 rounded-xl">
                      <Users className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-mono font-bold text-sky-400 bg-sky-950/60 px-2 py-0.5 rounded-full border border-sky-800/60">
                      {FULL_STUDENTS_LIST.length} طالب
                    </span>
                  </div>
                  <div>
                    <h4 className="font-black text-sm text-white">سجل الطلاب والحسابات</h4>
                    <p className="text-[11px] text-slate-400 mt-1">يشمل الأكواد، أرقام الهواتف، أولياء الأمور، الرسوم، وحالة السداد.</p>
                  </div>
                </div>
                <button
                  onClick={handleExportStudents}
                  disabled={isExporting !== null}
                  className="w-full py-2.5 bg-sky-600/20 hover:bg-sky-600 text-sky-300 hover:text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>تصدير الطلاب (Excel)</span>
                </button>
              </div>

              {/* Trainers Card */}
              <div className="bg-[#10192d] border border-slate-800 hover:border-slate-700 rounded-2xl p-5 flex flex-col justify-between space-y-4 shadow-md transition-all">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="p-3 bg-purple-500/10 text-purple-400 rounded-xl">
                      <GraduationCap className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-mono font-bold text-purple-400 bg-purple-950/60 px-2 py-0.5 rounded-full border border-purple-800/60">
                      {DEMO_TRAINERS.length} مدرب
                    </span>
                  </div>
                  <div>
                    <h4 className="font-black text-sm text-white">سجل المدربين والمحاضرين</h4>
                    <p className="text-[11px] text-slate-400 mt-1">بيانات المحاضرين، التخصصات، المجموعات النشطة، والتقييمات.</p>
                  </div>
                </div>
                <button
                  onClick={handleExportTrainers}
                  disabled={isExporting !== null}
                  className="w-full py-2.5 bg-purple-600/20 hover:bg-purple-600 text-purple-300 hover:text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>تصدير المدربين (Excel)</span>
                </button>
              </div>

              {/* Certificates Card */}
              <div className="bg-[#10192d] border border-slate-800 hover:border-slate-700 rounded-2xl p-5 flex flex-col justify-between space-y-4 shadow-md transition-all">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl">
                      <Award className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-mono font-bold text-amber-400 bg-amber-950/60 px-2 py-0.5 rounded-full border border-amber-800/60">
                      سجلات موثقة
                    </span>
                  </div>
                  <div>
                    <h4 className="font-black text-sm text-white">الشهادات والاعتمادات</h4>
                    <p className="text-[11px] text-slate-400 mt-1">أرقام الشهادات الرسمية، تواريخ الإصدار، وبصمة التحقق الرقمية QR.</p>
                  </div>
                </div>
                <button
                  onClick={handleExportCertificates}
                  disabled={isExporting !== null}
                  className="w-full py-2.5 bg-amber-600/20 hover:bg-amber-600 text-amber-300 hover:text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>تصدير الشهادات (Excel)</span>
                </button>
              </div>

              {/* Finance Card */}
              <div className="bg-[#10192d] border border-slate-800 hover:border-slate-700 rounded-2xl p-5 flex flex-col justify-between space-y-4 shadow-md transition-all">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl">
                      <Landmark className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-800/60">
                      الخزينة
                    </span>
                  </div>
                  <div>
                    <h4 className="font-black text-sm text-white">الخزينة والمعاملات المالية</h4>
                    <p className="text-[11px] text-slate-400 mt-1">سندات القبض، المصروفات، وأرصدة الفروع والخزينة العامة.</p>
                  </div>
                </div>
                <button
                  onClick={handleExportFinance}
                  disabled={isExporting !== null}
                  className="w-full py-2.5 bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>تصدير السجل المالي (Excel)</span>
                </button>
              </div>

            </div>
          </div>

          {/* Backup Snapshot Section */}
          <div className="bg-gradient-to-br from-indigo-950/40 via-slate-900 to-slate-950 border border-indigo-700/50 rounded-3xl p-6 shadow-xl space-y-4">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-indigo-500/20 text-indigo-400 rounded-2xl border border-indigo-500/30">
                <ShieldCheck className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-base font-black text-white">النسخ الاحتياطي للنظام بالكامل (System Snapshot Backup)</h3>
                <p className="text-xs text-slate-400">حفظ صورة رقمية كاملة من قاعدة بيانات المركز، الإعدادات، الشعار، الختم المعتمد، والأرشيف.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-slate-950/60 border border-slate-800 p-4 rounded-2xl flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <div>
                  <div className="text-xs font-black text-white">سجلات مشفرة وآمنة</div>
                  <div className="text-[10px] text-slate-400">تشفير وحماية البيانات</div>
                </div>
              </div>

              <div className="bg-slate-950/60 border border-slate-800 p-4 rounded-2xl flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <div>
                  <div className="text-xs font-black text-white">متوافقة مع الاستعادة</div>
                  <div className="text-[10px] text-slate-400">استرجاع فوري بضغطة زر</div>
                </div>
              </div>

              <div className="bg-slate-950/60 border border-slate-800 p-4 rounded-2xl flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <div>
                  <div className="text-xs font-black text-white">تضمين الشعار والختم</div>
                  <div className="text-[10px] text-slate-400">حفظ الهوية البصرية</div>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={handleDownloadBackup}
                disabled={isExporting !== null}
                className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs rounded-2xl flex items-center justify-center gap-2.5 shadow-lg shadow-indigo-950/50 hover:scale-[1.01] active:scale-98 transition-all cursor-pointer"
              >
                <Download className="w-4 h-4 text-amber-300" />
                <span>تحميل ملف النسخة الاحتياطية الكاملة للمركز (.json)</span>
              </button>
            </div>
          </div>
        </div>
      ) : activeTab === 'RESTORE' ? (
        <div className="bg-[#121b2f] border border-indigo-500/40 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 animate-in fade-in">
          <div className="flex items-start gap-4">
            <div className="p-4 bg-indigo-500/20 text-indigo-400 rounded-2xl border border-indigo-500/30">
              <RotateCcw className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-xl font-black text-white">استعادة نسخة احتياطية سابقة (Restore Database Snapshot)</h3>
              <p className="text-xs sm:text-sm text-slate-300 mt-1 leading-relaxed">
                قم برفع ملف النسخة الاحتياطية بصيغة (<code className="bg-slate-900 px-1.5 py-0.5 rounded text-amber-300 font-mono text-xs">.json</code>) لاسترجاع كافة إعدادات المركز، الهوية، الأختام، وسجلات الطلاب والمدربين.
              </p>
            </div>
          </div>

          <div className="bg-amber-950/20 border border-amber-500/30 rounded-2xl p-4 flex items-start gap-3 text-amber-300 text-xs leading-relaxed">
            <AlertTriangle className="w-5 h-5 shrink-0 text-amber-400 mt-0.5" />
            <div>
              <strong className="block text-sm font-bold text-amber-200">تنبيه أمان ومطابقة البيانات:</strong>
              عملية الاستعادة ستقوم بتحديث قاعدة البيانات والبيانات المحفوظة محلياً ببيانات النسخة الاحتياطية المحددة. يرجى التأكد من اختيار الملف الصحيح.
            </div>
          </div>

          {/* File Upload Zone */}
          <div 
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-3xl p-8 sm:p-10 text-center cursor-pointer transition-all ${
              restoreFile 
                ? 'border-emerald-500 bg-emerald-950/20' 
                : 'border-slate-700 hover:border-indigo-500 bg-slate-900/50 hover:bg-slate-900'
            }`}
          >
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileSelect} 
              accept=".json" 
              className="hidden" 
            />

            {restoreFile ? (
              <div className="space-y-3">
                <div className="w-14 h-14 mx-auto rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/40">
                  <Check className="w-7 h-7" />
                </div>
                <div className="text-base font-black text-white">{restoreFile.name}</div>
                <div className="text-xs font-mono text-emerald-400">
                  الحجم: {(restoreFile.size / 1024).toFixed(1)} KB - جاهز للاستعادة
                </div>
                <div className="text-[11px] text-slate-400">انقر هنا لاختيار ملف آخر إذا أردت</div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="w-14 h-14 mx-auto rounded-full bg-indigo-500/10 text-indigo-400 flex items-center justify-center border border-indigo-500/20">
                  <Upload className="w-7 h-7" />
                </div>
                <div className="text-sm font-black text-slate-200">
                  اسحب وأفلت ملف النسخة الاحتياطية هنا، أو انقر للاستعراض
                </div>
                <div className="text-xs text-slate-400">
                  الملفات المدعومة: <span className="font-mono text-indigo-300">.json</span> (نسخ احتياطية صادرة من المنظومة)
                </div>
              </div>
            )}
          </div>

          {/* Action Trigger */}
          <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-2">
            {restoreFile && (
              <button
                onClick={() => setRestoreFile(null)}
                className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-all cursor-pointer"
              >
                إلغاء التحديد
              </button>
            )}

            <button
              onClick={handleExecuteRestore}
              disabled={!restoreFile || isRestoring}
              className={`w-full sm:w-auto px-8 py-3.5 rounded-2xl text-xs font-black flex items-center justify-center gap-2 shadow-xl transition-all ${
                restoreFile && !isRestoring
                  ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white cursor-pointer hover:scale-105 active:scale-95 shadow-indigo-950/60'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
              }`}
            >
              <RotateCcw className={`w-4 h-4 ${isRestoring ? 'animate-spin' : ''}`} />
              <span>{isRestoring ? 'جاري استعادة البيانات والملفات...' : 'تنفيذ استعادة النسخة الاحتياطية الآن'}</span>
            </button>
          </div>

          {/* Restore Success Details */}
          {restoreStats && (
            <div className="bg-emerald-950/30 border border-emerald-500/40 rounded-2xl p-4 space-y-2 text-xs">
              <div className="font-black text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>تم استرجاع عناصر المنظومة بنجاح:</span>
              </div>
              <ul className="list-disc list-inside space-y-1 text-slate-300">
                {restoreStats.centerName && <li>اسم المركز: <strong>{restoreStats.centerName}</strong></li>}
                {restoreStats.studentsCount !== undefined && <li>سجلات الطلاب المستعادة: <strong>{restoreStats.studentsCount}</strong></li>}
                {restoreStats.trainersCount !== undefined && <li>سجلات المدربين المستعادة: <strong>{restoreStats.trainersCount}</strong></li>}
                {restoreStats.hasVisualIdentity && <li>تم استعادة الشعار والختم الرقمي المعتمد بنجاح.</li>}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <div className="animate-in fade-in">
          <ImportCenterView />
        </div>
      )}
    </div>
  );
};
