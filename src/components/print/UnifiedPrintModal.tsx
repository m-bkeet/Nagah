// ============================================================================
// Nagah Domain: Unified Print System & Card Layouts
// Official Nagah Golden Print Format - Phase 9
// ============================================================================

import React, { useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Printer, Download, X, Award, CheckCircle2, MapPin, Calendar, Clock, User, BookOpen, Building2 } from 'lucide-react';
import { PortfolioEntityType } from '../../types/portfolio';

export interface PrintCardPayload {
  type: PortfolioEntityType | 'SCHEDULE';
  title: string;
  subtitle?: string;
  code?: string;
  branchName?: string;
  trainerName?: string;
  courseName?: string;
  groupName?: string;
  scheduleDetails?: string;
  assessmentFrequency?: 'DAILY' | 'WEEKLY';
  qrUrl: string;
  metadata?: Record<string, string | number>;
  tableData?: Array<{
    col1: string;
    col2: string;
    col3?: string;
    col4?: string;
    col5?: string;
  }>;
  tableHeaders?: string[];
  notes?: string;
}

interface UnifiedPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: PrintCardPayload | null;
}

export const UnifiedPrintModal: React.FC<UnifiedPrintModalProps> = ({ isOpen, onClose, data }) => {
  const printRef = useRef<HTMLDivElement>(null);

  if (!isOpen || !data) return null;

  const handlePrint = () => {
    window.print();
  };

  const getTypeLabel = (type: PortfolioEntityType | 'SCHEDULE') => {
    switch (type) {
      case 'CENTER': return 'بطاقة المركز الرسمية — Nagah Official Center Card';
      case 'BRANCH': return 'بطاقة الفرع المعتمدة — Official Branch Card';
      case 'COURSE': return 'بطاقة الدورة والمقرر التدريبي — Course Card';
      case 'GROUP': return 'بطاقة المجموعة الصفية وجدول التقييم — Group Card';
      case 'TRAINER': return 'بطاقة المدرب المعتمد — Certified Trainer Card';
      case 'STUDENT': return 'بطاقة الطالب وسجل التميز — Student Card';
      case 'SCHEDULE': return 'الجدول الزمني الرسمي للحصص والمعامل — Official Schedule';
      default: return 'وثيقة رسمية معتمدة';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto print:p-0 print:bg-white">
      <div className="relative w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-8 print:border-none print:shadow-none print:m-0 print:w-full">
        {/* Modal Controls (Hidden in Print) */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-950 border-b border-slate-800 print:hidden">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Printer size={16} />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-white">معاينة الطباعة وتصدير البطاقة</h3>
              <p className="text-xs text-slate-400 font-mono">{getTypeLabel(data.type)}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 rounded-xl text-xs font-extrabold shadow-lg shadow-amber-500/20 transition-all cursor-pointer"
            >
              <Printer size={14} />
              <span>طباعة المستند الآن (Print)</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Printable Area */}
        <div ref={printRef} className="p-8 bg-white text-slate-900 font-sans print:p-6 print:w-full">
          {/* Header with Golden Accent & Official Brand */}
          <div className="flex items-center justify-between border-b-2 border-amber-500 pb-5 mb-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border-2 border-amber-500 flex items-center justify-center text-amber-600 font-black text-2xl shadow-inner">
                N
              </div>
              <div>
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">Nagah | النجاح للتدريب والاستشارات</h1>
                <p className="text-xs font-bold text-amber-700 uppercase tracking-widest mt-0.5">
                  Official Academic & Training Systems Registry
                </p>
                <p className="text-[11px] text-slate-500 mt-1 font-medium">
                  {getTypeLabel(data.type)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 bg-amber-50/80 p-2.5 rounded-2xl border border-amber-200">
              <QRCodeSVG value={data.qrUrl} size={64} level="H" />
              <div className="text-right">
                <span className="text-[9px] font-bold text-amber-800 block">رمز التحقق الذكي</span>
                <span className="text-[11px] font-mono font-black text-slate-800 block">{data.code || 'NAGAH-VERIFIED'}</span>
                <span className="text-[8px] text-slate-500 block">Scan for verified public profile</span>
              </div>
            </div>
          </div>

          {/* Title & Key Badge */}
          <div className="mb-6 bg-slate-50 p-4 rounded-2xl border border-slate-200 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black text-slate-900">{data.title}</h2>
                {data.code && (
                  <span className="bg-amber-100 text-amber-900 border border-amber-300 text-xs px-2.5 py-0.5 rounded-lg font-mono font-black">
                    {data.code}
                  </span>
                )}
              </div>
              {data.subtitle && (
                <p className="text-xs text-slate-600 mt-1 font-medium">{data.subtitle}</p>
              )}
            </div>

            {data.assessmentFrequency && (
              <div className="bg-purple-100 text-purple-900 border border-purple-300 px-3 py-1.5 rounded-xl text-xs font-bold text-center">
                <span className="text-[10px] text-purple-700 block">دورية التقييم المعتمدة</span>
                <span>{data.assessmentFrequency === 'DAILY' ? 'تقييم يومي (Daily)' : 'تقييم أسبوعي (Weekly)'}</span>
              </div>
            )}
          </div>

          {/* Key Attributes Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
            {data.branchName && (
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="text-[10px] font-bold text-slate-500 block">الفرع</span>
                <span className="text-xs font-extrabold text-slate-900 mt-0.5 block">{data.branchName}</span>
              </div>
            )}
            {data.trainerName && (
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="text-[10px] font-bold text-slate-500 block">المدرب المسؤول</span>
                <span className="text-xs font-extrabold text-slate-900 mt-0.5 block">{data.trainerName}</span>
              </div>
            )}
            {data.courseName && (
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="text-[10px] font-bold text-slate-500 block">المقرر التدريبي</span>
                <span className="text-xs font-extrabold text-slate-900 mt-0.5 block">{data.courseName}</span>
              </div>
            )}
            {data.scheduleDetails && (
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="text-[10px] font-bold text-slate-500 block">المواعيد والقاعة</span>
                <span className="text-xs font-extrabold text-slate-900 mt-0.5 block">{data.scheduleDetails}</span>
              </div>
            )}
            {data.metadata && Object.entries(data.metadata).map(([key, val]) => (
              <div key={key} className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="text-[10px] font-bold text-slate-500 block">{key}</span>
                <span className="text-xs font-extrabold text-slate-900 mt-0.5 block">{val}</span>
              </div>
            ))}
          </div>

          {/* Table Data (e.g. Students Roster or Schedule Table) */}
          {data.tableData && data.tableData.length > 0 && (
            <div className="mb-6 border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-100 border-b border-slate-200 font-extrabold text-slate-700">
                  <tr>
                    <th className="p-2.5">#</th>
                    <th className="p-2.5">{data.tableHeaders?.[0] || 'البيان'}</th>
                    <th className="p-2.5">{data.tableHeaders?.[1] || 'الكود / القيمة'}</th>
                    {data.tableHeaders?.[2] && <th className="p-2.5">{data.tableHeaders[2]}</th>}
                    {data.tableHeaders?.[3] && <th className="p-2.5">{data.tableHeaders[3]}</th>}
                    {data.tableHeaders?.[4] && <th className="p-2.5">{data.tableHeaders[4]}</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-medium text-slate-800">
                  {data.tableData.map((row, idx) => (
                    <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/60'}>
                      <td className="p-2.5 font-bold font-mono text-slate-500">{idx + 1}</td>
                      <td className="p-2.5 font-bold">{row.col1}</td>
                      <td className="p-2.5 font-mono font-bold text-amber-700">{row.col2}</td>
                      {row.col3 && <td className="p-2.5">{row.col3}</td>}
                      {row.col4 && <td className="p-2.5">{row.col4}</td>}
                      {row.col5 && <td className="p-2.5">{row.col5}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Notes & Security Stamp */}
          <div className="mt-8 pt-4 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-500">
            <div>
              <p className="font-bold text-slate-700">النجاح للتدريب والاستشارات — نظام التوثيق الأكاديمي الرقمي</p>
              <p>هذه الوثيقة صادرة ومعتمدة إلكترونيًا عبر منصة Nagah الرسمية وتخضع لسياسات الجودة والاعتماد.</p>
            </div>
            <div className="text-left font-mono">
              <p>تاريخ الإصدار: {new Date().toLocaleDateString('ar-EG')}</p>
              <p>حالة التوثيق: معتمد ومحمي (VERIFIED)</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
