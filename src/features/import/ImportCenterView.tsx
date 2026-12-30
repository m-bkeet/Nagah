import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  Users,
  BookOpen,
  Layers,
  GraduationCap,
  ShieldCheck,
  RefreshCw,
  Search,
  Check,
  X,
  AlertOctagon,
  Eye,
  Database,
  Edit2,
  Sparkles,
  PlusCircle,
  Save,
  HelpCircle,
  Phone,
  Mail,
  UserCheck
} from 'lucide-react';
import { useToast } from '../../core/notifications/ToastContext';

import { SmartUnifiedCodingCenter } from '../coding/SmartUnifiedCodingCenter';

export type ImportRecordStatus = 'NEW' | 'EXISTING_UNCHANGED' | 'EXISTING_CHANGED' | 'DUPLICATE' | 'INVALID';

export interface FieldDiff {
  field: string;
  fieldLabelArabic: string;
  dbValue: any;
  sourceValue: any;
}

export interface CategorizedRecord {
  key: string;
  status: ImportRecordStatus;
  source: Record<string, any>;
  dbRecord: Record<string, any> | null;
  diff: FieldDiff[];
  validationErrors: string[];
}

export interface EntityPreviewData {
  total: number;
  newCount: number;
  existingUnchangedCount: number;
  existingChangedCount: number;
  duplicateCount: number;
  invalidCount: number;
  records: CategorizedRecord[];
}

export interface PreviewResponse {
  fileName: string;
  fileType: string;
  detectedSheets: Array<{ sheetName: string; entityType: string; recordCount: number; status: string }>;
  unknownSheets: Array<{ sheetName: string; recordCount: number; sampleKeys: string[]; reason: string }>;
  entities: {
    students: EntityPreviewData;
    courses: EntityPreviewData;
    groups: EntityPreviewData;
    trainers: EntityPreviewData;
  };
  summary: {
    totalSourceRecords: number;
    totalNew: number;
    totalExistingUnchanged: number;
    totalExistingChanged: number;
    totalDuplicates: number;
    totalInvalid: number;
    policyNotice: string;
  };
}

export interface ImportExecutionReport {
  studentsImported: number;
  coursesImported: number;
  groupsImported: number;
  trainersImported: number;
  totalImported: number;
  errors: string[];
}

interface EditingRecordState {
  recordIndex: number;
  originalKey: string;
  entityType: 'students' | 'courses' | 'groups' | 'trainers';
  code: string;
  fullName: string;
  phone: string;
  email: string;
  gradeLevel: string;
  specialty: string;
  title: string;
  name: string;
}

export const ImportCenterView: React.FC = () => {
  const { celebrate, error: toastError, success: toastSuccess } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [viewMode, setViewMode] = useState<'IMPORT' | 'SMART_CODING'>('IMPORT');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewData, setPreviewData] = useState<PreviewResponse | null>(null);
  const [activeEntityTab, setActiveEntityTab] = useState<'students' | 'courses' | 'groups' | 'trainers' | 'unknown'>('students');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [inspectingRecord, setInspectingRecord] = useState<CategorizedRecord | null>(null);
  
  // Manual edit state
  const [editingRecord, setEditingRecord] = useState<EditingRecordState | null>(null);
  
  // Modal for confirmation
  const [showConfirmModal, setShowConfirmModal] = useState<boolean>(false);

  // Execution report state
  const [isImporting, setIsImporting] = useState<boolean>(false);
  const [executionReport, setExecutionReport] = useState<ImportExecutionReport | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processSelectedFile(file);
  };

  const processSelectedFile = async (file: File) => {
    setSelectedFile(file);
    setIsProcessing(true);
    setPreviewData(null);
    setExecutionReport(null);

    try {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const base64Data = (reader.result as string).split(',')[1];
          const response = await fetch('/api/import/preview', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              fileName: file.name,
              fileSize: file.size,
              fileBase64: base64Data
            })
          });

          const data = await response.json();
          if (data.success && data.data) {
            setPreviewData(data.data);
            toastSuccess("تم فحص الملف ومقارنته مع قاعدة البيانات بنجاح");
          } else {
            toastError(data.error || "فشل في قراءة ومعاينة الملف المرفوع");
          }
        } catch (err: any) {
          toastError("حدث خطأ أثناء فحص الملف: " + err.message);
        } finally {
          setIsProcessing(false);
        }
      };

      reader.readAsDataURL(file);
    } catch (err: any) {
      toastError("فشل قراءة الملف: " + err.message);
      setIsProcessing(false);
    }
  };

  // Open Edit Modal for a Record
  const handleOpenEditRecord = (record: CategorizedRecord, index: number) => {
    const entityType = activeEntityTab === 'unknown' ? 'students' : activeEntityTab;
    const src = record.source || {};

    setEditingRecord({
      recordIndex: index,
      originalKey: record.key,
      entityType,
      code: src.studentCode || src.code || src.trainerCode || src.id || (record.key.startsWith('INVALID-') ? '' : record.key) || '',
      fullName: src.fullName || src.title || src.name || '',
      phone: src.phone || '',
      email: src.email || '',
      gradeLevel: src.gradeLevel || '',
      specialty: src.specialty || '',
      title: src.title || '',
      name: src.name || ''
    });
  };

  // Save manual edit
  const handleSaveRecordEdit = () => {
    if (!editingRecord || !previewData) return;

    const { entityType, originalKey, code, fullName, phone, email, gradeLevel, specialty, title, name } = editingRecord;
    
    // Basic validation
    const trimmedCode = code.trim();
    const trimmedName = (entityType === 'courses' ? (title || fullName) : (fullName || name)).trim();

    if (!trimmedCode && entityType === 'students') {
      toastError("يرجى إدخال كود الطالب");
      return;
    }
    if (!trimmedName) {
      toastError(entityType === 'courses' ? "يرجى إدخال اسم الدورة" : "يرجى إدخال الاسم");
      return;
    }

    const currentRecords = [...previewData.entities[entityType].records];
    const targetIdx = currentRecords.findIndex(r => r.key === originalKey);
    if (targetIdx === -1) {
      toastError("لم يتم العثور على السجل لتعديله");
      return;
    }

    const oldRecord = currentRecords[targetIdx];
    const updatedSource = {
      ...oldRecord.source,
      ...(entityType === 'students' ? {
        studentCode: trimmedCode,
        fullName: trimmedName,
        phone: phone.trim(),
        email: email.trim(),
        gradeLevel: gradeLevel.trim()
      } : entityType === 'courses' ? {
        code: trimmedCode,
        title: trimmedName,
        name: trimmedName
      } : entityType === 'groups' ? {
        name: trimmedName,
        groupName: trimmedName
      } : {
        trainerCode: trimmedCode,
        fullName: trimmedName,
        specialty: specialty.trim(),
        phone: phone.trim(),
        email: email.trim()
      })
    };

    // New valid record
    const updatedRecord: CategorizedRecord = {
      ...oldRecord,
      key: trimmedCode || trimmedName,
      status: 'NEW', // Validated and ready
      source: updatedSource,
      validationErrors: []
    };

    currentRecords[targetIdx] = updatedRecord;

    // Recalculate summary counts
    recomputeAllCounts(entityType, currentRecords);
    setEditingRecord(null);
    toastSuccess(`تم تصحيح السجل [${trimmedCode || trimmedName}] بنجاح وأصبح جاهزاً للاستيراد.`);
  };

  // Auto-Fix all missing student names
  const handleAutoFixMissingNames = () => {
    if (!previewData) return;

    let fixedCount = 0;
    const updatedRecords = previewData.entities.students.records.map(r => {
      if (r.status === 'INVALID' && (!r.source.fullName || String(r.source.fullName).trim() === "")) {
        const studentCode = r.source.studentCode || (r.key.startsWith('INVALID-') ? `STD-${Math.floor(1000 + Math.random() * 9000)}` : r.key);
        fixedCount++;
        return {
          ...r,
          key: studentCode,
          status: 'NEW' as ImportRecordStatus,
          validationErrors: [],
          source: {
            ...r.source,
            studentCode,
            fullName: `طالب (${studentCode})`,
            gradeLevel: r.source.gradeLevel || 'عام'
          }
        };
      }
      return r;
    });

    if (fixedCount === 0) {
      toastSuccess("لا توجد سجلات تحتاج إلى تصحيح تلقائي للأسماء.");
      return;
    }

    recomputeAllCounts('students', updatedRecords);
    celebrate(`تم تصحيح ${fixedCount} سجل بنجاح وتوليد أسماء تعريفية لها`);
    toastSuccess(`تم تصحيح ${fixedCount} سجل بنجاح وأصبحت جاهزة للاستيراد.`);
  };

  // Helper to recompute stats
  const recomputeAllCounts = (entityType: 'students' | 'courses' | 'groups' | 'trainers', updatedEntityRecords: CategorizedRecord[]) => {
    if (!previewData) return;

    const calcCounts = (recs: CategorizedRecord[]) => ({
      total: recs.length,
      newCount: recs.filter(r => r.status === 'NEW').length,
      existingUnchangedCount: recs.filter(r => r.status === 'EXISTING_UNCHANGED').length,
      existingChangedCount: recs.filter(r => r.status === 'EXISTING_CHANGED').length,
      duplicateCount: recs.filter(r => r.status === 'DUPLICATE').length,
      invalidCount: recs.filter(r => r.status === 'INVALID').length,
      records: recs
    });

    const newEntities = {
      ...previewData.entities,
      [entityType]: calcCounts(updatedEntityRecords)
    };

    const totalNew = Object.values(newEntities).reduce((acc, e) => acc + e.newCount, 0);
    const totalExistingUnchanged = Object.values(newEntities).reduce((acc, e) => acc + e.existingUnchangedCount, 0);
    const totalExistingChanged = Object.values(newEntities).reduce((acc, e) => acc + e.existingChangedCount, 0);
    const totalDuplicates = Object.values(newEntities).reduce((acc, e) => acc + e.duplicateCount, 0);
    const totalInvalid = Object.values(newEntities).reduce((acc, e) => acc + e.invalidCount, 0);
    const totalSourceRecords = Object.values(newEntities).reduce((acc, e) => acc + e.total, 0);

    setPreviewData({
      ...previewData,
      entities: newEntities,
      summary: {
        ...previewData.summary,
        totalNew,
        totalExistingUnchanged,
        totalExistingChanged,
        totalDuplicates,
        totalInvalid,
        totalSourceRecords
      }
    });
  };

  // Safe import execution (via Custom Modal, no window.confirm)
  const handleExecuteImport = async () => {
    if (!previewData) return;

    const totalNew = previewData.summary.totalNew;
    if (totalNew === 0) {
      toastError("لا توجد سجلات جديدة (NEW) للاستيراد. يمكنك تصحيح السجلات غير الصالحة بالضغط على زر التعديل.");
      return;
    }

    setShowConfirmModal(true);
  };

  const handleConfirmAndImport = async () => {
    if (!previewData) return;

    setShowConfirmModal(false);
    setIsImporting(true);

    try {
      // Gather new records only
      const newStudents = previewData.entities.students.records.filter(r => r.status === 'NEW').map(r => r.source);
      const newCourses = previewData.entities.courses.records.filter(r => r.status === 'NEW').map(r => r.source);
      const newGroups = previewData.entities.groups.records.filter(r => r.status === 'NEW').map(r => r.source);
      const newTrainers = previewData.entities.trainers.records.filter(r => r.status === 'NEW').map(r => r.source);

      const response = await fetch('/api/import/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          newRecords: {
            students: newStudents,
            courses: newCourses,
            groups: newGroups,
            trainers: newTrainers
          }
        })
      });

      const resData = await response.json();
      if (resData.success && resData.data) {
        setExecutionReport(resData.data);
        celebrate(`تم استيراد ${resData.data.totalImported} سجلاً جديداً إلى PostgreSQL بنجاح!`);
        toastSuccess(`تم استيراد ${resData.data.totalImported} سجلاً جديداً بنجاح.`);
      } else {
        toastError(resData.error || "فشل تنفيذ عملية الاستيراد");
      }
    } catch (err: any) {
      toastError("خطأ في الاتصال بالخادم: " + err.message);
    } finally {
      setIsImporting(false);
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setPreviewData(null);
    setExecutionReport(null);
    setEditingRecord(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const currentEntityData: EntityPreviewData | null = previewData && activeEntityTab !== 'unknown' 
    ? previewData.entities[activeEntityTab] 
    : null;

  const filteredRecords = (currentEntityData?.records || []).filter(r => {
    const matchesStatus = statusFilter === 'ALL' || r.status === statusFilter;
    const matchesSearch = !searchQuery || 
      r.key.toLowerCase().includes(searchQuery.toLowerCase()) ||
      JSON.stringify(r.source).toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const getStatusBadge = (status: ImportRecordStatus) => {
    switch (status) {
      case 'NEW':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-950/60 border border-emerald-500/40 text-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5" />
            جديد (NEW)
          </span>
        );
      case 'EXISTING_UNCHANGED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-950/60 border border-blue-500/40 text-blue-300">
            <ShieldCheck className="w-3.5 h-3.5" />
            موجود ومتطابق
          </span>
        );
      case 'EXISTING_CHANGED':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-950/60 border border-amber-500/40 text-amber-300">
            <AlertTriangle className="w-3.5 h-3.5" />
            موجود وبه اختلافات (Diff)
          </span>
        );
      case 'DUPLICATE':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-950/60 border border-purple-500/40 text-purple-300">
            <AlertOctagon className="w-3.5 h-3.5" />
            مكرر بالملف
          </span>
        );
      case 'INVALID':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-950/60 border border-rose-500/40 text-rose-300">
            <X className="w-3.5 h-3.5" />
            غير صالح (بيانات ناقصة)
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 pb-12" dir="rtl">
      {/* Top Module Navigation Tabs */}
      <div className="flex items-center gap-3 bg-[#0b1329] p-2 rounded-2xl border border-slate-700/80 w-fit">
        <button
          onClick={() => setViewMode('IMPORT')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            viewMode === 'IMPORT'
              ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-lg'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Database className="w-4 h-4" />
          مركز استيراد البيانات (Excel / JSON)
        </button>
        <button
          onClick={() => setViewMode('SMART_CODING')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            viewMode === 'SMART_CODING'
              ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg'
              : 'text-slate-400 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Sparkles className="w-4 h-4 text-emerald-400" />
          نظام التكويد الموحد والذكي الشامل
        </button>
      </div>

      {viewMode === 'SMART_CODING' ? (
        <SmartUnifiedCodingCenter />
      ) : (
        <>
          {/* Header */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <Database className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white flex items-center gap-2">
                مركز استيراد البيانات — NAGAH Import Center
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-950 border border-indigo-500/30 text-indigo-300 font-mono">
                  PostgreSQL Native
                </span>
              </h1>
              <p className="text-sm text-slate-400 mt-1">
                استيراد قياسي وآمن للبيانات الأساسية (الطلاب، الدورات، المجموعات، المدربين) مع مقارنة فورية ومطابقة آمنة وإمكانية التصحيح اليدوي
              </p>
            </div>
          </div>

          {previewData && (
            <div className="flex items-center gap-3">
              <button
                onClick={handleReset}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-medium transition-colors flex items-center gap-2 border border-slate-700"
              >
                <RefreshCw className="w-4 h-4" />
                تحميل ملف آخر
              </button>

              <button
                id="nagah-btn-execute-import"
                onClick={handleExecuteImport}
                disabled={isImporting || previewData.summary.totalNew === 0}
                className={`px-5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 transition-all shadow-lg ${
                  previewData.summary.totalNew > 0
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-900/30 cursor-pointer active:scale-95'
                    : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                }`}
              >
                {isImporting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    جاري الاستيراد الآمن...
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    استيراد السجلات الجديدة فقط ({previewData.summary.totalNew})
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* STEP 1: Upload Box (If no file selected) */}
      {!previewData && (
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-8 text-center shadow-lg">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".xlsx, .xls, .csv, .json"
            className="hidden"
            id="nagah-file-uploader"
          />

          <div className="max-w-xl mx-auto space-y-6">
            <div className="w-20 h-20 mx-auto rounded-2xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              {isProcessing ? (
                <RefreshCw className="w-10 h-10 animate-spin text-indigo-400" />
              ) : (
                <UploadCloud className="w-10 h-10 text-indigo-400" />
              )}
            </div>

            <div>
              <h3 className="text-lg font-bold text-white">
                {isProcessing ? "جاري قراءة وتحليل الملف ومقارنة السجلات..." : "اختر ملف البيانات الأساسية للاستيراد"}
              </h3>
              <p className="text-sm text-slate-400 mt-1">
                يدعم ملفات Excel متعددة الأوراق (.xlsx, .xls)، وملفات القيم المفصولة (.csv)، وملفات (.json)
              </p>
            </div>

            <div className="flex justify-center">
              <label
                htmlFor="nagah-file-uploader"
                className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition-all shadow-lg shadow-indigo-900/30 flex items-center gap-2 cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                استعراض الملفات من الجهاز
              </label>
            </div>

            <div className="pt-6 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs text-slate-400">
              <div className="p-3 bg-slate-950/40 rounded-xl border border-slate-800">
                <span className="font-semibold text-slate-200 block mb-1">🎓 الطلاب</span>
                مطابقة حسب كود الطالب التاريخي
              </div>
              <div className="p-3 bg-slate-950/40 rounded-xl border border-slate-800">
                <span className="font-semibold text-slate-200 block mb-1">📚 الدورات</span>
                مطابقة حسب كود الدورة
              </div>
              <div className="p-3 bg-slate-950/40 rounded-xl border border-slate-800">
                <span className="font-semibold text-slate-200 block mb-1">👥 المجموعات</span>
                مطابقة حسب اسم ومعرف المجموعة
              </div>
              <div className="p-3 bg-slate-950/40 rounded-xl border border-slate-800">
                <span className="font-semibold text-slate-200 block mb-1">👨‍🏫 المدربين</span>
                مطابقة حسب البريد والاسم
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Execution Report Display */}
      {executionReport && (
        <div className="bg-emerald-950/30 border border-emerald-500/40 rounded-2xl p-6 shadow-xl">
          <div className="flex items-center gap-3 text-emerald-400 mb-4">
            <CheckCircle2 className="w-6 h-6" />
            <h2 className="text-lg font-bold text-white">تقرير الاستيراد النهائي الناجح</h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            <div className="bg-slate-900/80 p-4 rounded-xl border border-slate-800">
              <div className="text-xs text-slate-400 mb-1">إجمالي المستورد</div>
              <div className="text-2xl font-bold text-emerald-400">{executionReport.totalImported}</div>
            </div>
            <div className="bg-slate-900/80 p-4 rounded-xl border border-slate-800">
              <div className="text-xs text-slate-400 mb-1">الطلاب الجدد</div>
              <div className="text-2xl font-bold text-white">{executionReport.studentsImported}</div>
            </div>
            <div className="bg-slate-900/80 p-4 rounded-xl border border-slate-800">
              <div className="text-xs text-slate-400 mb-1">الدورات الجديدة</div>
              <div className="text-2xl font-bold text-white">{executionReport.coursesImported}</div>
            </div>
            <div className="bg-slate-900/80 p-4 rounded-xl border border-slate-800">
              <div className="text-xs text-slate-400 mb-1">المجموعات الجديدة</div>
              <div className="text-2xl font-bold text-white">{executionReport.groupsImported}</div>
            </div>
            <div className="bg-slate-900/80 p-4 rounded-xl border border-slate-800">
              <div className="text-xs text-slate-400 mb-1">المدربين الجدد</div>
              <div className="text-2xl font-bold text-white">{executionReport.trainersImported}</div>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: Preview & Comparison Dashboard */}
      {previewData && (
        <div className="space-y-6">
          {/* Summary Matrix Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-xl">
              <div className="text-xs text-slate-400">إجمالي سجلات الملف</div>
              <div className="text-2xl font-black text-white mt-1">{previewData.summary.totalSourceRecords}</div>
            </div>

            <div className="bg-emerald-950/30 border border-emerald-500/30 p-4 rounded-xl">
              <div className="text-xs text-emerald-400 flex items-center gap-1 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                سجلات جديدة (NEW)
              </div>
              <div className="text-2xl font-black text-emerald-300 mt-1">{previewData.summary.totalNew}</div>
              <div className="text-[10px] text-emerald-400/80 mt-0.5">جاهزة للاستيراد</div>
            </div>

            <div className="bg-blue-950/30 border border-blue-500/30 p-4 rounded-xl">
              <div className="text-xs text-blue-400 flex items-center gap-1 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                موجود ومتطابق
              </div>
              <div className="text-2xl font-black text-blue-300 mt-1">{previewData.summary.totalExistingUnchanged}</div>
              <div className="text-[10px] text-blue-400/80 mt-0.5">لا يتطلب أي إجراء</div>
            </div>

            <div className="bg-amber-950/30 border border-amber-500/30 p-4 rounded-xl">
              <div className="text-xs text-amber-400 flex items-center gap-1 font-semibold">
                <AlertTriangle className="w-3.5 h-3.5" />
                موجود به اختلافات
              </div>
              <div className="text-2xl font-black text-amber-300 mt-1">{previewData.summary.totalExistingChanged}</div>
              <div className="text-[10px] text-amber-400/80 mt-0.5">محمي من الكتابة العمياء</div>
            </div>

            <div className="bg-purple-950/30 border border-purple-500/30 p-4 rounded-xl">
              <div className="text-xs text-purple-400 flex items-center gap-1 font-semibold">
                <AlertOctagon className="w-3.5 h-3.5" />
                مكرر بالملف
              </div>
              <div className="text-2xl font-black text-purple-300 mt-1">{previewData.summary.totalDuplicates}</div>
              <div className="text-[10px] text-purple-400/80 mt-0.5">تم استبعاد التكرار</div>
            </div>

            <div className="bg-rose-950/30 border border-rose-500/30 p-4 rounded-xl">
              <div className="text-xs text-rose-400 flex items-center gap-1 font-semibold">
                <X className="w-3.5 h-3.5" />
                غير صالح
              </div>
              <div className="text-2xl font-black text-rose-300 mt-1">{previewData.summary.totalInvalid}</div>
              <div className="text-[10px] text-rose-400/80 mt-0.5">بيانات ناقصة (قابلة للتصحيح)</div>
            </div>
          </div>

          {/* Quick Fix Banner if there are invalid records */}
          {previewData.summary.totalInvalid > 0 && (
            <div className="bg-amber-950/40 border border-amber-500/40 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-bold text-amber-200">
                    يوجد {previewData.summary.totalInvalid} سجلاً بحالة "غير صالح" بسبب نقص حقل الاسم أو الكود في الملف
                  </h4>
                  <p className="text-xs text-amber-300/80 mt-0.5">
                    يمكنك تصحيح أي سجل يدوياً بالنقر على زر التعديل ✏️ في الجدول، أو استخدام التصحيح التلقائي السريع.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {activeEntityTab === 'students' && (
                  <button
                    onClick={handleAutoFixMissingNames}
                    className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold text-xs flex items-center gap-2 transition-all shadow-md active:scale-95 whitespace-nowrap"
                  >
                    <Sparkles className="w-4 h-4" />
                    تصحيح الأسماء المفقودة تلقائياً
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Detected Sheets Bar */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
            <div className="text-xs font-semibold text-slate-400 mb-3 flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-indigo-400" />
              الأوراق المكتشفة في الملف ({previewData.detectedSheets.length})
            </div>
            <div className="flex flex-wrap gap-2">
              {previewData.detectedSheets.map((s, idx) => (
                <div
                  key={idx}
                  className={`px-3 py-1.5 rounded-lg text-xs flex items-center gap-2 border ${
                    s.status === 'CLASSIFIED'
                      ? 'bg-slate-800/90 border-slate-700 text-slate-200'
                      : 'bg-rose-950/30 border-rose-500/30 text-rose-300'
                  }`}
                >
                  <span className="font-medium">{s.sheetName}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-900 text-slate-400 font-mono">
                    {s.recordCount} سجل
                  </span>
                  {s.status === 'CLASSIFIED' ? (
                    <span className="text-[10px] text-emerald-400 font-medium">✓ مصنفة ({s.entityType})</span>
                  ) : (
                    <span className="text-[10px] text-rose-400 font-medium">✕ غير معروفة (معزولة)</span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Policy Banner */}
          <div className="bg-indigo-950/30 border border-indigo-500/30 rounded-xl p-4 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
            <div className="text-xs text-indigo-200">
              <span className="font-bold block mb-0.5">سياسة الأمان الصارمة المطبقة:</span>
              {previewData.summary.policyNotice}
            </div>
          </div>

          {/* Entity Tabs Navigation */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="flex border-b border-slate-800 bg-slate-950/50 overflow-x-auto">
              <button
                onClick={() => { setActiveEntityTab('students'); setStatusFilter('ALL'); }}
                className={`px-6 py-4 text-sm font-semibold flex items-center gap-2 transition-colors border-b-2 whitespace-nowrap ${
                  activeEntityTab === 'students'
                    ? 'border-indigo-500 text-indigo-300 bg-indigo-500/5'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <GraduationCap className="w-4 h-4" />
                الطلاب (Students)
                <span className="px-2 py-0.5 rounded-full text-xs bg-slate-800 text-slate-300 font-mono">
                  {previewData.entities.students.total}
                </span>
              </button>

              <button
                onClick={() => { setActiveEntityTab('courses'); setStatusFilter('ALL'); }}
                className={`px-6 py-4 text-sm font-semibold flex items-center gap-2 transition-colors border-b-2 whitespace-nowrap ${
                  activeEntityTab === 'courses'
                    ? 'border-indigo-500 text-indigo-300 bg-indigo-500/5'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <BookOpen className="w-4 h-4" />
                الدورات (Courses)
                <span className="px-2 py-0.5 rounded-full text-xs bg-slate-800 text-slate-300 font-mono">
                  {previewData.entities.courses.total}
                </span>
              </button>

              <button
                onClick={() => { setActiveEntityTab('groups'); setStatusFilter('ALL'); }}
                className={`px-6 py-4 text-sm font-semibold flex items-center gap-2 transition-colors border-b-2 whitespace-nowrap ${
                  activeEntityTab === 'groups'
                    ? 'border-indigo-500 text-indigo-300 bg-indigo-500/5'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Layers className="w-4 h-4" />
                المجموعات (Groups)
                <span className="px-2 py-0.5 rounded-full text-xs bg-slate-800 text-slate-300 font-mono">
                  {previewData.entities.groups.total}
                </span>
              </button>

              <button
                onClick={() => { setActiveEntityTab('trainers'); setStatusFilter('ALL'); }}
                className={`px-6 py-4 text-sm font-semibold flex items-center gap-2 transition-colors border-b-2 whitespace-nowrap ${
                  activeEntityTab === 'trainers'
                    ? 'border-indigo-500 text-indigo-300 bg-indigo-500/5'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Users className="w-4 h-4" />
                المدربين (Trainers)
                <span className="px-2 py-0.5 rounded-full text-xs bg-slate-800 text-slate-300 font-mono">
                  {previewData.entities.trainers.total}
                </span>
              </button>

              {previewData.unknownSheets.length > 0 && (
                <button
                  onClick={() => setActiveEntityTab('unknown')}
                  className={`px-6 py-4 text-sm font-semibold flex items-center gap-2 transition-colors border-b-2 whitespace-nowrap ${
                    activeEntityTab === 'unknown'
                      ? 'border-rose-500 text-rose-300 bg-rose-500/5'
                      : 'border-transparent text-rose-400/70 hover:text-rose-300'
                  }`}
                >
                  <AlertOctagon className="w-4 h-4" />
                  أوراق غير معروفة (معزولة)
                  <span className="px-2 py-0.5 rounded-full text-xs bg-rose-950 text-rose-300 font-mono border border-rose-500/30">
                    {previewData.unknownSheets.length}
                  </span>
                </button>
              )}
            </div>

            {/* Filter and Search Toolbar */}
            {activeEntityTab !== 'unknown' && currentEntityData && (
              <div className="p-4 bg-slate-900/70 border-b border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-slate-400">تصفية حسب الحالة:</span>
                  {[
                    { id: 'ALL', label: `الكل (${currentEntityData.total})` },
                    { id: 'NEW', label: `جديد (${currentEntityData.newCount})` },
                    { id: 'EXISTING_UNCHANGED', label: `متطابق (${currentEntityData.existingUnchangedCount})` },
                    { id: 'EXISTING_CHANGED', label: `اختلافات (${currentEntityData.existingChangedCount})` },
                    { id: 'DUPLICATE', label: `مكرر (${currentEntityData.duplicateCount})` },
                    { id: 'INVALID', label: `غير صالح (${currentEntityData.invalidCount})` },
                  ].map(f => (
                    <button
                      key={f.id}
                      onClick={() => setStatusFilter(f.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                        statusFilter === f.id
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="relative w-full md:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="بحث في السجلات..."
                    className="w-full pl-3 pr-9 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
            )}

            {/* Entity Records Table */}
            {activeEntityTab !== 'unknown' && (
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-950 text-slate-400 uppercase border-b border-slate-800">
                    <tr>
                      <th className="p-3">المعرف التاريخي / الكود</th>
                      <th className="p-3">البيانات الأساسية</th>
                      <th className="p-3">حالة المطابقة مع PostgreSQL</th>
                      <th className="p-3">الفروقات / الملاحظات</th>
                      <th className="p-3 text-center">إجراءات والتصحيح</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {filteredRecords.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-slate-500">
                          لا توجد سجلات تطابق الفلتر الحالي
                        </td>
                      </tr>
                    ) : (
                      filteredRecords.map((r, idx) => (
                        <tr key={idx} className="hover:bg-slate-800/30 transition-colors">
                          <td className="p-3 font-mono font-bold text-indigo-300">
                            {r.key}
                          </td>
                          <td className="p-3 text-slate-200">
                            <div className="font-semibold text-sm">
                              {r.source.fullName || r.source.title || r.source.name ? (
                                <span>{r.source.fullName || r.source.title || r.source.name}</span>
                              ) : (
                                <span className="text-rose-400/90 flex items-center gap-1 font-normal text-xs">
                                  <AlertTriangle className="w-3 h-3" />
                                  الاسم غير محدد
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5 flex flex-wrap gap-2">
                              {r.source.phone && <span className="text-slate-300 font-mono">📱 {r.source.phone}</span>}
                              {r.source.email && <span className="text-slate-400 font-mono">✉️ {r.source.email}</span>}
                              {r.source.gradeLevel && <span className="text-slate-300">الصف: {r.source.gradeLevel}</span>}
                              {r.source.specialty && <span className="text-slate-300">التخصص: {r.source.specialty}</span>}
                            </div>
                          </td>
                          <td className="p-3">
                            {getStatusBadge(r.status)}
                          </td>
                          <td className="p-3">
                            {r.diff.length > 0 ? (
                              <button
                                onClick={() => setInspectingRecord(r)}
                                className="px-2.5 py-1 rounded bg-amber-950/80 border border-amber-500/40 text-amber-300 hover:bg-amber-900/60 flex items-center gap-1.5 text-[11px] transition-colors"
                              >
                                <AlertTriangle className="w-3.5 h-3.5" />
                                {r.diff.length} تغييرات مكتشفة (عرض Diff)
                              </button>
                            ) : r.validationErrors.length > 0 ? (
                              <span className="text-rose-400 text-[11px] font-medium block">
                                {r.validationErrors.join(' • ')}
                              </span>
                            ) : (
                              <span className="text-slate-500 text-[11px]">—</span>
                            )}
                          </td>
                          <td className="p-3">
                            <div className="flex items-center justify-center gap-2">
                              {/* Edit / Manual Correct Button */}
                              <button
                                onClick={() => handleOpenEditRecord(r, idx)}
                                className="px-2.5 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 border border-indigo-500/30 flex items-center gap-1.5 text-xs font-semibold transition-all shadow-sm active:scale-95"
                                title="تعديل وتصحيح هذا السجل يدوياً"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                                <span>تعديل وتصحيح</span>
                              </button>

                              {/* Details inspect */}
                              <button
                                onClick={() => setInspectingRecord(r)}
                                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
                                title="معاينة التفاصيل الكاملة"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* UNKNOWN SHEETS TAB */}
            {activeEntityTab === 'unknown' && (
              <div className="p-6 space-y-4">
                <div className="bg-rose-950/20 border border-rose-500/30 rounded-xl p-4 text-rose-300 text-xs flex items-start gap-3">
                  <AlertOctagon className="w-5 h-5 shrink-0 text-rose-400 mt-0.5" />
                  <div>
                    <span className="font-bold block mb-1">قاعدة إلزامية مفعلة: UNKNOWN ≠ STUDENT</span>
                    الأوراق المذكورة أدناه لم تطابق أياً من الكيانات الأساسية المعتمدة (الطلاب، الدورات، المجموعات، المدربين)، ولذلك تم عزلها بالكامل ولن يتم تحويلها إلى طلاب أو إدخالها إلى قاعدة البيانات تحت أي ظرف.
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {previewData.unknownSheets.map((us, idx) => (
                    <div key={idx} className="bg-slate-950/60 border border-slate-800 p-4 rounded-xl">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-bold text-white text-sm">{us.sheetName}</span>
                        <span className="px-2 py-0.5 rounded bg-rose-950 text-rose-300 text-xs border border-rose-500/30">
                          {us.recordCount} سجل معزول
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mb-3">{us.reason}</p>
                      {us.sampleKeys.length > 0 && (
                        <div className="text-[11px] text-slate-500">
                          <span className="text-slate-400 block mb-1">أعمدة الورقة المكتشفة:</span>
                          <div className="flex flex-wrap gap-1">
                            {us.sampleKeys.map((k, kidx) => (
                              <span key={kidx} className="px-1.5 py-0.5 rounded bg-slate-900 text-slate-300 font-mono text-[10px]">
                                {k}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL 1: Manual Record Edit / Correction Modal */}
      {editingRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto" dir="rtl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                  <Edit2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    تعديل وتصحيح بيانات السجل يدوياً
                  </h3>
                  <div className="text-xs text-slate-400 font-mono mt-0.5">
                    الكيان: {editingRecord.entityType === 'students' ? 'طالب' : editingRecord.entityType === 'courses' ? 'دورة' : editingRecord.entityType === 'groups' ? 'مجموعة' : 'مدرب'}
                  </div>
                </div>
              </div>
              <button
                onClick={() => setEditingRecord(null)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Code / ID */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  المعرف التاريخي / كود القيد <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  value={editingRecord.code}
                  onChange={(e) => setEditingRecord({ ...editingRecord, code: e.target.value })}
                  placeholder="مثال: C001 أو STD-101"
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>

              {/* Full Name / Title */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  {editingRecord.entityType === 'courses' ? 'اسم الدورة التدريبية' : editingRecord.entityType === 'groups' ? 'اسم المجموعة' : 'الاسم بالكامل'} <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  value={editingRecord.fullName}
                  onChange={(e) => setEditingRecord({ ...editingRecord, fullName: e.target.value })}
                  placeholder="مثال: أحمد محمد علي"
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>

              {/* Phone */}
              {editingRecord.entityType === 'students' && (
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    رقم الهاتف / الجوال
                  </label>
                  <input
                    type="text"
                    value={editingRecord.phone}
                    onChange={(e) => setEditingRecord({ ...editingRecord, phone: e.target.value })}
                    placeholder="مثال: 01012345678"
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-indigo-500"
                  />
                </div>
              )}

              {/* Email */}
              {(editingRecord.entityType === 'students' || editingRecord.entityType === 'trainers') && (
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    البريد الإلكتروني
                  </label>
                  <input
                    type="email"
                    value={editingRecord.email}
                    onChange={(e) => setEditingRecord({ ...editingRecord, email: e.target.value })}
                    placeholder="مثال: student@nagah.edu"
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-indigo-500"
                  />
                </div>
              )}

              {/* Grade Level / Specialty */}
              {editingRecord.entityType === 'students' && (
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    الصف الدراسي / المرحلة
                  </label>
                  <input
                    type="text"
                    value={editingRecord.gradeLevel}
                    onChange={(e) => setEditingRecord({ ...editingRecord, gradeLevel: e.target.value })}
                    placeholder="مثال: الصف الأول الثانوي أو عام"
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-indigo-500"
                  />
                </div>
              )}

              {editingRecord.entityType === 'trainers' && (
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    التخصص التدريبي
                  </label>
                  <input
                    type="text"
                    value={editingRecord.specialty}
                    onChange={(e) => setEditingRecord({ ...editingRecord, specialty: e.target.value })}
                    placeholder="مثال: رياضيات / حاسب آلي"
                    className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-indigo-500"
                  />
                </div>
              )}

              <div className="bg-emerald-950/40 border border-emerald-500/30 p-3 rounded-xl text-emerald-300 text-[11px] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                عند حفظ هذا السجل، سيتم تصنيفه فوراً كـ "جديد (NEW)" وجعله مؤهلاً للاستيراد لقاعدة البيانات.
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                onClick={() => setEditingRecord(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium"
              >
                إلغاء
              </button>
              <button
                onClick={handleSaveRecordEdit}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-emerald-900/30"
              >
                <Save className="w-4 h-4" />
                حفظ التصحيح واعتماد السجل
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: In-App Confirmation Modal (Replaces window.confirm) */}
      {showConfirmModal && previewData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4" dir="rtl">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-800">
              <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">تأكيد الاستيراد الآمن إلى PostgreSQL</h3>
                <p className="text-xs text-slate-400 mt-0.5">عملية استيراد آمنة مع الحفاظ على البيانات الحالية</p>
              </div>
            </div>

            <div className="space-y-3 text-xs text-slate-300">
              <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                <div className="flex justify-between font-semibold">
                  <span>إجمالي السجلات الجديدة المؤهلة:</span>
                  <span className="text-emerald-400 font-bold text-sm">{previewData.summary.totalNew} سجل</span>
                </div>
                <div className="text-[11px] text-slate-400 grid grid-cols-2 gap-1 pt-1 border-t border-slate-800">
                  <div>🎓 الطلاب: {previewData.entities.students.newCount}</div>
                  <div>📚 الدورات: {previewData.entities.courses.newCount}</div>
                  <div>👥 المجموعات: {previewData.entities.groups.newCount}</div>
                  <div>👨‍🏫 المدربين: {previewData.entities.trainers.newCount}</div>
                </div>
              </div>

              <div className="text-[11px] text-indigo-300 bg-indigo-950/30 p-3 rounded-xl border border-indigo-500/20 leading-relaxed">
                ✓ سيتم إدخال السجلات الجديدة فقط.<br />
                ✓ السجلات الموجودة مسبقاً والمطابقة أو المعدلة لن يتم المساس بها أو استبدالها.
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setShowConfirmModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium"
              >
                إلغاء
              </button>
              <button
                onClick={handleConfirmAndImport}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-emerald-900/40"
              >
                <Check className="w-4 h-4" />
                تأكيد وبدء الاستيراد الآن
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Record Diff & Inspection Modal */}
      {inspectingRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto" dir="rtl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                  <Database className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">تفاصيل السجل والمقارنة (Diff Inspector)</h3>
                  <div className="text-xs text-slate-400 font-mono mt-0.5">المعرف التاريخي: {inspectingRecord.key}</div>
                </div>
              </div>
              <button
                onClick={() => setInspectingRecord(null)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400">حالة السجل:</span>
              {getStatusBadge(inspectingRecord.status)}
            </div>

            {/* Validation Errors */}
            {inspectingRecord.validationErrors.length > 0 && (
              <div className="bg-rose-950/30 border border-rose-500/30 p-3 rounded-xl space-y-1">
                <span className="text-xs font-bold text-rose-300 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" />
                  أسباب عدم الصلاحية:
                </span>
                <ul className="list-disc list-inside text-xs text-rose-300">
                  {inspectingRecord.validationErrors.map((err, eidx) => (
                    <li key={eidx}>{err}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Field Diff Section */}
            {inspectingRecord.diff.length > 0 ? (
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-amber-300 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" />
                  الاختلافات بين الملف وقاعدة البيانات الحالية (Diff):
                </h4>
                <div className="space-y-2">
                  {inspectingRecord.diff.map((d, didx) => (
                    <div key={didx} className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2">
                      <div className="text-xs font-semibold text-slate-300">
                        الحقل: <span className="text-indigo-300">{d.fieldLabelArabic} ({d.field})</span>
                      </div>
                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div className="bg-blue-950/30 border border-blue-500/30 p-2.5 rounded-lg">
                          <span className="text-[10px] text-blue-400 font-semibold block mb-1">في قاعدة بيانات PostgreSQL الحالية:</span>
                          <div className="font-medium text-white">{String(d.dbValue || "—")}</div>
                        </div>
                        <div className="bg-amber-950/30 border border-amber-500/30 p-2.5 rounded-lg">
                          <span className="text-[10px] text-amber-400 font-semibold block mb-1">في الملف المرفوع الجديد:</span>
                          <div className="font-medium text-amber-200">{String(d.sourceValue || "—")}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="text-[11px] text-amber-400/90 bg-amber-950/30 p-3 rounded-lg border border-amber-500/20">
                  ملاحظة أمان: لن يتم تعديل بيانات هذا السجل في قاعدة البيانات، وستبقى القيمة الحالية محفوظة.
                </div>
              </div>
            ) : inspectingRecord.status === 'NEW' ? (
              <div className="bg-emerald-950/30 border border-emerald-500/30 p-4 rounded-xl text-xs text-emerald-300">
                هذا السجل غير موجود في قاعدة بيانات PostgreSQL، وهو مؤهل للاستيراد كسجل جديد تماماً.
              </div>
            ) : inspectingRecord.status === 'EXISTING_UNCHANGED' ? (
              <div className="bg-blue-950/30 border border-blue-500/30 p-4 rounded-xl text-xs text-blue-300">
                هذا السجل موجود بالفعل في قاعدة البيانات وتتطابق كافة حقوله بدقة، ولا يتطلب أي تعديل.
              </div>
            ) : null}

            {/* Raw JSON Data */}
            <div className="space-y-2 pt-2 border-t border-slate-800">
              <span className="text-xs text-slate-400 font-semibold block">بيانات السجل المقروءة من الملف:</span>
              <pre className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-[11px] font-mono text-slate-300 overflow-x-auto">
                {JSON.stringify(inspectingRecord.source, null, 2)}
              </pre>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => {
                  const r = inspectingRecord;
                  setInspectingRecord(null);
                  handleOpenEditRecord(r, 0);
                }}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <Edit2 className="w-3.5 h-3.5" />
                تعديل وتصحيح السجل
              </button>
              <button
                onClick={() => setInspectingRecord(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
};
