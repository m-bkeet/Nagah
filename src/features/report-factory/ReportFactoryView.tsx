import React, { useState } from 'react';
import { 
  FileSpreadsheet, 
  Download, 
  Printer, 
  Share2, 
  QrCode, 
  Award, 
  FileText, 
  Search, 
  CheckCircle2,
  Filter,
  ShieldAlert,
  Check
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { DEMO_STUDENTS } from '../../core/constants/demoData';
import { EarlyWarningDashboard } from './EarlyWarningDashboard';

export const ReportFactoryView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'REPORTS' | 'EARLY_WARNING' | 'CERTIFICATES' | 'RECEIPTS' | 'QR_VERIFIER'>('EARLY_WARNING');
  const [selectedFormat, setSelectedFormat] = useState<'PDF' | 'EXCEL'>('PDF');
  const [selectedReportType, setSelectedReportType] = useState('ACADEMIC');
  const [certStudentId, setCertStudentId] = useState(DEMO_STUDENTS[0].id);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const handleGenerateReport = () => {
    if (selectedFormat === 'PDF') {
      window.print();
    } else {
      const reportRows = DEMO_STUDENTS.map((s, idx) => ({
        'م': idx + 1,
        'كود الطالب': s.studentCode,
        'اسم الطالب (عربي)': s.nameArabic,
        'المستوى': s.level,
        'نسبة الحضور': `${s.attendanceRatePercent}%`,
        'نقاط التميز (XP)': s.xpPoints,
        'الهاتف': s.parentPhone,
        'الفرع': s.branchId,
        'نوع التقرير': selectedReportType === 'ACADEMIC' ? 'أكاديمي' : selectedReportType === 'FINANCIAL' ? 'مالي' : 'سجل حضور'
      }));

      const worksheet = XLSX.utils.json_to_sheet(reportRows);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'تقرير_المركز');
      XLSX.writeFile(workbook, `تقرير_${selectedReportType}_مركز_النجاح_${new Date().toISOString().slice(0, 10)}.xlsx`);

      setExportNotice('✓ تم تصدير ملف Excel بنجاح وجاري تنزيله');
      setTimeout(() => setExportNotice(null), 4000);
    }
  };

  return (
    <div className="space-y-4 max-w-7xl mx-auto font-sans" dir="rtl">
      {exportNotice && (
        <div className="p-3 bg-emerald-950/90 border border-emerald-500/50 rounded-xl text-emerald-300 text-xs font-bold flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{exportNotice}</span>
        </div>
      )}

      {/* Compact Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0f172a]/70 backdrop-blur-md p-3 rounded-xl border border-slate-700/80 shadow-xs">
        <h1 className="text-lg font-black text-slate-100 flex items-center gap-2">
          <FileSpreadsheet className="w-5 h-5 text-indigo-400" />
          التقارير والإنذار المبكر والشهادات
        </h1>
        
        <div className="flex items-center gap-2">
          <button 
            onClick={handleGenerateReport}
            className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            تصدير سريع
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-slate-700 pb-2 overflow-x-auto no-scrollbar">
        {[
          { id: 'EARLY_WARNING', label: 'الإنذار المبكر والخطط العلاجية', icon: ShieldAlert },
          { id: 'REPORTS', label: 'التقارير الأكاديمية والمالية', icon: FileText },
          { id: 'CERTIFICATES', label: 'إصدار الشهادات', icon: Award },
          { id: 'RECEIPTS', label: 'إيصالات السداد', icon: FileSpreadsheet },
          { id: 'QR_VERIFIER', label: 'التحقق (QR)', icon: QrCode },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-violet-50 text-violet-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-100 hover:bg-slate-900/50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'EARLY_WARNING' && <EarlyWarningDashboard />}

      {activeTab === 'REPORTS' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2 bg-[#0f172a]/70 backdrop-blur-md border border-slate-700/80 rounded-xl p-4 shadow-xs">
            <h3 className="font-bold text-slate-100 text-sm mb-3">نماذج التقارير المتاحة</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { id: 'ACADEMIC', title: 'تقرير أكاديمي شامل', desc: 'درجات وحضور الطلاب' },
                { id: 'FINANCIAL', title: 'تقرير مالي وإيرادات', desc: 'حركة الخزينة والأقساط' },
                { id: 'ATTENDANCE', title: 'سجل الحضور', desc: 'حضور وانصراف الطلاب والمدربين' }
              ].map(rep => (
                <div 
                  key={rep.id} 
                  onClick={() => setSelectedReportType(rep.id)}
                  className={`p-3 rounded-xl border cursor-pointer transition-colors ${
                    selectedReportType === rep.id ? 'bg-violet-50 border-violet-300' : 'bg-slate-900/50 hover:bg-slate-800/50 border-slate-700'
                  }`}
                >
                  <div className="font-bold text-sm text-slate-100">{rep.title}</div>
                  <div className="text-xs text-slate-500 mt-1">{rep.desc}</div>
                </div>
              ))}
            </div>
          </div>
          
          <div className="bg-[#0f172a]/70 backdrop-blur-md border border-slate-700/80 rounded-xl p-4 shadow-xs space-y-4">
             <h3 className="font-bold text-slate-100 text-sm">خيارات التصدير</h3>
             <div className="flex gap-2">
               <button onClick={() => setSelectedFormat('PDF')} className={`flex-1 py-2 rounded-lg text-xs font-bold border ${selectedFormat === 'PDF' ? 'bg-violet-600 text-white border-violet-600' : 'bg-slate-900/50 text-slate-300 border-slate-700'}`}>PDF</button>
               <button onClick={() => setSelectedFormat('EXCEL')} className={`flex-1 py-2 rounded-lg text-xs font-bold border ${selectedFormat === 'EXCEL' ? 'bg-violet-600 text-white border-violet-600' : 'bg-slate-900/50 text-slate-300 border-slate-700'}`}>EXCEL</button>
             </div>
             
             <button 
               onClick={handleGenerateReport}
               className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-md transition-all"
             >
               <Download className="w-4 h-4" /> توليد التقرير
             </button>
          </div>
        </div>
      )}

      {activeTab === 'CERTIFICATES' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
           <div className="bg-[#0f172a]/70 backdrop-blur-md border border-slate-700/80 rounded-xl p-4 shadow-xs space-y-4">
              <h3 className="font-bold text-slate-100 text-sm border-b border-slate-800 pb-2">بيانات الشهادة</h3>
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-500 font-bold mb-1">اسم الطالب:</label>
                  <select
                    value={certStudentId}
                    onChange={(e) => setCertStudentId(e.target.value)}
                    className="w-full p-2 bg-slate-900/50 border border-slate-700 rounded-lg outline-none font-bold text-slate-300"
                  >
                    {DEMO_STUDENTS.map(s => <option key={s.id} value={s.id}>{s.nameArabic}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-500 font-bold mb-1">نوع الشهادة:</label>
                  <select className="w-full p-2 bg-slate-900/50 border border-slate-700 rounded-lg outline-none font-bold text-slate-300">
                    <option>إتمام دورة تدريبية</option>
                    <option>تفوق وتقدير</option>
                  </select>
                </div>
                <button className="w-full py-2 mt-2 bg-violet-700 hover:bg-violet-800 text-white rounded-lg font-bold flex items-center justify-center gap-1.5 cursor-pointer">
                  <Printer className="w-3.5 h-3.5" /> طباعة الشهادة
                </button>
                <button className="w-full py-2 bg-slate-800/50 hover:bg-slate-200 text-slate-200 rounded-lg font-bold flex items-center justify-center gap-1.5 cursor-pointer border border-slate-700">
                  <Share2 className="w-3.5 h-3.5" /> إرسال رابط (WhatsApp)
                </button>
              </div>
           </div>

           <div className="md:col-span-2 bg-slate-900/50 border border-slate-700/80 rounded-xl p-6 shadow-inner flex items-center justify-center min-h-[300px]">
              <div className="bg-[#0f172a]/70 backdrop-blur-md p-8 rounded border border-slate-700 shadow-md w-full max-w-lg text-center relative">
                 <div className="absolute top-4 left-4 w-12 h-12 bg-slate-800/50 rounded flex items-center justify-center">QR</div>
                 <h2 className="text-xl font-black text-slate-100 mb-1">شهادة إتمام دورة تدريبية</h2>
                 <p className="text-xs text-slate-500 mb-6">النجاح للتدريب والاستشارات</p>
                 <p className="text-sm text-slate-300 mb-2">تُمنح هذه الشهادة للطالب:</p>
                 <h3 className="text-2xl font-bold text-violet-700 mb-6">{DEMO_STUDENTS.find(s=>s.id===certStudentId)?.nameArabic}</h3>
                 <p className="text-xs text-slate-600">لاجتيازه دورة (أساسيات البرمجة) بنجاح.</p>
                 <div className="flex justify-between mt-8 text-xs font-bold text-slate-500">
                    <div>إدارة المركز</div>
                    <div>المدرب المعتمد</div>
                 </div>
              </div>
           </div>
        </div>
      )}

      {activeTab === 'RECEIPTS' && (
        <div className="bg-[#0f172a]/70 backdrop-blur-md border border-slate-700/80 rounded-xl shadow-xs overflow-hidden">
           <table className="w-full text-right text-xs">
            <thead className="bg-slate-900/50 border-b border-slate-700/80 text-slate-500 font-bold">
              <tr>
                <th className="p-3">رقم الإيصال</th>
                <th className="p-3">التاريخ</th>
                <th className="p-3">الطالب</th>
                <th className="p-3">البيان</th>
                <th className="p-3">المبلغ</th>
                <th className="p-3 text-center">طباعة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-300">
              <tr className="hover:bg-slate-900/50 transition-colors">
                <td className="p-3 font-mono font-bold text-slate-100">RCPT-2026-089</td>
                <td className="p-3 text-slate-500">2026-08-25</td>
                <td className="p-3 font-bold text-slate-100">محمد أحمد فتحي</td>
                <td className="p-3">قسط دورة علوم الحاسب</td>
                <td className="p-3 font-mono font-bold text-emerald-600">650 ج.م</td>
                <td className="p-3 text-center">
                  <button className="p-1.5 bg-slate-800/50 hover:bg-slate-200 rounded text-slate-600 mx-auto cursor-pointer"><Printer className="w-4 h-4"/></button>
                </td>
              </tr>
            </tbody>
           </table>
        </div>
      )}

      {activeTab === 'QR_VERIFIER' && (
        <div className="bg-[#0f172a]/70 backdrop-blur-md border border-slate-700/80 rounded-xl p-6 shadow-xs max-w-2xl mx-auto space-y-4">
           <h3 className="font-bold text-slate-100 text-center text-lg">التحقق من صحة وثيقة (QR)</h3>
           <p className="text-xs text-slate-500 text-center">أدخل الكود الموجود أسفل رمز QR للتحقق من اعتماد الشهادة أو الإيصال.</p>
           <div className="flex gap-2">
             <input type="text" placeholder="مثال: NGH-CERT-8842" className="flex-1 p-2 bg-slate-900/50 border border-slate-700 rounded-lg outline-none font-mono text-center text-sm" />
             <button className="px-4 py-2 bg-violet-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer">
               <Search className="w-4 h-4"/> فحص
             </button>
           </div>
        </div>
      )}
    </div>
  );
};
