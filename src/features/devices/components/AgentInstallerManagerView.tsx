import React, { useState } from 'react';
import { 
  Download, 
  KeyRound, 
  Laptop, 
  Plus, 
  RefreshCw, 
  ShieldCheck, 
  Terminal, 
  Copy, 
  Check, 
  HelpCircle, 
  Building2,
  Trash2,
  AlertCircle
} from 'lucide-react';
import { EnrollmentToken } from '../types/deviceTypes';
import { INITIAL_ENROLLMENT_TOKENS } from '../data/mockDeviceData';

export const AgentInstallerManagerView: React.FC = () => {
  const [tokens, setTokens] = useState<EnrollmentToken[]>(INITIAL_ENROLLMENT_TOKENS);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [selectedBranch, setSelectedBranch] = useState<string>('BRANCH_NAGAH');
  const [selectedLab, setSelectedLab] = useState<string>('LAB-A');
  const [isGeneratingToken, setIsGeneratingToken] = useState<boolean>(false);

  const handleGenerateToken = () => {
    setIsGeneratingToken(true);
    setTimeout(() => {
      setIsGeneratingToken(false);
      const newToken: EnrollmentToken = {
        id: `tok-${Date.now()}`,
        token: `NG-${Math.floor(1000 + Math.random() * 9000)}-${selectedBranch === 'BRANCH_NAGAH' ? 'MAIN' : 'BADR'}-${selectedLab === 'LAB-A' ? 'A' : '1'}`,
        branchId: selectedBranch as any,
        labId: selectedLab,
        labName: selectedLab === 'LAB-A' ? 'معمل الأكواد الرئيسي (A)' : 'معمل بدر (1)',
        createdAt: new Date().toLocaleString('ar-EG'),
        expiresAt: new Date(Date.now() + 86400000 * 2).toLocaleString('ar-EG'),
        status: 'ACTIVE',
        generatedBy: 'المدير العام (Nagah Admin)',
      };
      setTokens([newToken, ...tokens]);
    }, 800);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedToken(text);
    setTimeout(() => setCopiedToken(null), 2000);
  };

  return (
    <div className="space-y-6 font-sans" dir="rtl">
      {/* Header Banner */}
      <div className="bg-[#0f172a] p-6 rounded-3xl border border-slate-800 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2 text-right">
          <div className="inline-flex items-center gap-2 bg-purple-950/80 border border-purple-800 text-purple-300 text-xs font-bold px-3 py-1 rounded-full">
            <ShieldCheck size={14} />
            <span>Windows Kiosk Agent & Service Setup v3.2.0</span>
          </div>
          <h2 className="text-xl font-black text-white">حزمة تثبيت وترخيص برنامج أجهزة المعامل (Nagah Windows Agent)</h2>
          <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
            برنامج Windows Agent الحقيقي المسؤول عن الاتصال الآمن بالمنصة، قفل شاشة الأجهزة عند بدء التشغيل، التحقق من كود الطالب، وتسجيل الحضور التلقائي في المعامل.
          </p>
        </div>

        {/* Download Buttons */}
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto shrink-0">
          <a
            href="#download-agent"
            onClick={(e) => {
              e.preventDefault();
              alert('جاري تحميل حزمة التثبيت NagahAgentSetup_v3.2.exe...');
            }}
            className="w-full sm:w-auto py-3 px-5 bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-700 hover:from-purple-500 hover:to-indigo-500 text-white font-black rounded-2xl text-xs flex items-center justify-center gap-2 shadow-xl shadow-purple-950/50 cursor-pointer transition-all"
          >
            <Download size={18} />
            <span>تحميل NagahAgentSetup_v3.2.exe</span>
          </a>

          <a
            href="#download-msi"
            onClick={(e) => {
              e.preventDefault();
              alert('جاري تحميل حزمة الشبكات NagahAgent_Installer.msi...');
            }}
            className="w-full sm:w-auto py-3 px-4 bg-slate-900 hover:bg-slate-800 text-slate-200 font-bold border border-slate-800 rounded-2xl text-xs flex items-center justify-center gap-2 cursor-pointer"
          >
            <Terminal size={16} />
            <span>حزمة MSI للشبكات (.msi)</span>
          </a>
        </div>
      </div>

      {/* Enrollment Token Generator & Instructions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Token Generator Card */}
        <div className="bg-[#0f172a] p-5 rounded-2xl border border-slate-800 shadow-2xl space-y-4">
          <div className="border-b border-slate-800 pb-3">
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              <KeyRound size={18} className="text-amber-400" />
              <span>إنشاء كود تسجيل جهاز جديد (Enrollment Code)</span>
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              يتم إدخال هذا الكود أثناء تثبيت الـ Agent لربط الجهاز بالفرع والمعمل المحددين تلقائياً
            </p>
          </div>

          <div className="space-y-3 text-xs">
            <div className="space-y-1">
              <label className="text-slate-300 font-bold">اختر الفرع المستهدف:</label>
              <select
                value={selectedBranch}
                onChange={(e) => setSelectedBranch(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-purple-500 font-bold"
              >
                <option value="BRANCH_NAGAH">فرع النجاح الرئيسي</option>
                <option value="BRANCH_BADR">فرع بدر</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-slate-300 font-bold">اختر المعمل:</label>
              <select
                value={selectedLab}
                onChange={(e) => setSelectedLab(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-purple-500 font-bold"
              >
                <option value="LAB-A">معمل الأكواد الرئيسي (A)</option>
                <option value="LAB-BADR-1">معمل اللغات والبرمجة (1)</option>
              </select>
            </div>

            <button
              onClick={handleGenerateToken}
              disabled={isGeneratingToken}
              className="w-full py-3 bg-purple-600 hover:bg-purple-500 text-white font-black rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-purple-950/40 cursor-pointer disabled:opacity-50"
            >
              {isGeneratingToken ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Plus size={16} />
                  <span>توليد كود ربط آمن (Generate Token)</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Active Tokens Table */}
        <div className="lg:col-span-2 bg-[#0f172a] p-5 rounded-2xl border border-slate-800 shadow-2xl space-y-4">
          <h3 className="text-sm font-black text-white flex items-center gap-2 border-b border-slate-800 pb-3">
            <ShieldCheck size={18} className="text-emerald-400" />
            <span>أكواد الربط والتسجيل النشطة (Active Enrollment Tokens)</span>
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs text-slate-300">
              <thead className="bg-slate-900 text-slate-400 font-bold text-[11px] uppercase border-b border-slate-800">
                <tr>
                  <th className="p-3">كود التسجيل</th>
                  <th className="p-3">المعمل & الفرع</th>
                  <th className="p-3">تاريخ الصلاحية</th>
                  <th className="p-3">الحالة</th>
                  <th className="p-3 text-center">نسخ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 font-medium">
                {tokens.map((tok) => (
                  <tr key={tok.id} className="hover:bg-slate-900/50">
                    <td className="p-3 font-mono font-black text-amber-300 text-xs">
                      {tok.token}
                    </td>
                    <td className="p-3">
                      <span className="font-bold text-white block">{tok.labName}</span>
                      <span className="text-[10px] text-slate-500">{tok.branchId}</span>
                    </td>
                    <td className="p-3 font-mono text-[11px] text-slate-400">
                      {tok.expiresAt}
                    </td>
                    <td className="p-3">
                      {tok.status === 'ACTIVE' && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-800">
                          نشط (Active)
                        </span>
                      )}
                      {tok.status === 'USED' && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-slate-400">
                          مستخدم
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-center">
                      <button
                        onClick={() => copyToClipboard(tok.token)}
                        className="p-1.5 bg-slate-800 hover:bg-slate-700 text-purple-300 rounded-lg border border-slate-700 cursor-pointer"
                        title="نسخ الكود"
                      >
                        {copiedToken === tok.token ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Step-by-Step Technician Guide */}
      <div className="bg-[#0f172a] p-6 rounded-2xl border border-slate-800 shadow-2xl space-y-4">
        <h3 className="text-sm font-black text-white flex items-center gap-2 border-b border-slate-800 pb-3">
          <Terminal size={18} className="text-purple-400" />
          <span>خطوات تثبيت Nagah Agent على أجهزة المعمل (Lab Technician Walkthrough)</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
          <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-2">
            <span className="w-6 h-6 rounded-full bg-purple-950 text-purple-300 font-mono font-bold flex items-center justify-center border border-purple-800 text-xs">1</span>
            <strong className="block text-white font-bold">تحميل حزمة التثبيت</strong>
            <p className="text-slate-400 leading-relaxed">قم بتحميل ملف NagahAgentSetup_v3.2.exe وضع الملف على فلاشة USB للمعامل.</p>
          </div>

          <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-2">
            <span className="w-6 h-6 rounded-full bg-purple-950 text-purple-300 font-mono font-bold flex items-center justify-center border border-purple-800 text-xs">2</span>
            <strong className="block text-white font-bold">تشغيل التثبيت كأدمن</strong>
            <p className="text-slate-400 leading-relaxed">شغل الملف بصلاحيات المسؤول (Run as Administrator) على جهاز طالب المعمل.</p>
          </div>

          <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-2">
            <span className="w-6 h-6 rounded-full bg-purple-950 text-purple-300 font-mono font-bold flex items-center justify-center border border-purple-800 text-xs">3</span>
            <strong className="block text-white font-bold">إدخال Enrollment Token</strong>
            <p className="text-slate-400 leading-relaxed">أدخل كود الربط المولد أعلاه، فيتعرف النظام تلقائياً على الفرع والمعمل ورقم الجهاز.</p>
          </div>

          <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-2">
            <span className="w-6 h-6 rounded-full bg-emerald-950 text-emerald-300 font-mono font-bold flex items-center justify-center border border-emerald-800 text-xs">4</span>
            <strong className="block text-white font-bold">بدء التشغيل التلقائي</strong>
            <p className="text-slate-400 leading-relaxed">يبدأ برنامج Nagah Kiosk تلقائياً مع تشغيل Windows بانتظار دخول الطالب بكوده (A001).</p>
          </div>
        </div>
      </div>
    </div>
  );
};
