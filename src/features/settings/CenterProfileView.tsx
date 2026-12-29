import React, { useState } from 'react';
import { 
  Building2, 
  MapPin, 
  Phone, 
  Mail, 
  Globe, 
  QrCode, 
  Award, 
  ShieldCheck, 
  CheckCircle2, 
  Edit3, 
  Printer, 
  Sparkles,
  Layers
} from 'lucide-react';
import { NagahCircularLogo, NagahFlatLogo } from '../../components/brand/NagahLogo';
import { Tooltip } from '../../components/ui/Tooltip';
import { useCenterProfile } from '../../core/profile/CenterProfileContext';

export const CenterProfileView: React.FC = () => {
  const [isEditing, setIsEditing] = useState(false);
  const { profileData } = useCenterProfile();

  return (
    <div className="space-y-4">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0f172a]/70 backdrop-blur-md p-3.5 rounded-xl border border-slate-700 shadow-2xs">
        <div>
          <div className="flex items-center gap-2">
            <Building2 className="text-violet-700 w-5 h-5" />
            <h1 className="text-base font-bold text-slate-100">بيانات وهوية المركز والفروع</h1>
            <span className="bg-emerald-500/10 text-emerald-700 text-xs font-bold px-2 py-0.5 rounded-md border border-emerald-500/30">
              اعتماد رسمي
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            الاسم التجاري، الشعار المعتمد، بيانات الفروع، الختم الرسمي وإعدادات ترويسة المستندات
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsEditing(!isEditing)}
            className="px-3 py-1.5 bg-violet-700 hover:bg-violet-800 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Edit3 size={14} />
            <span>{isEditing ? 'حفظ التعديلات' : 'تعديل البيانات'}</span>
          </button>
        </div>
      </div>

      {/* Official Identity & Logos */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Brand Card */}
        <div className="bg-[#0f172a]/70 backdrop-blur-md rounded-xl border border-slate-700 p-5 shadow-2xs space-y-4">
          <h3 className="font-bold text-xs text-slate-100 flex items-center gap-2">
            <Award className="text-violet-700" size={16} />
            <span>الهوية والشعارات الرسمية المعتمدة</span>
          </h3>

          <div className="flex flex-col sm:flex-row items-center gap-4 bg-slate-900/50 p-4 rounded-xl border border-slate-800">
            {profileData.logoUrl ? (
              <img src={profileData.logoUrl} alt="Logo" className="w-16 h-16 object-contain" />
            ) : (
              <NagahCircularLogo size={64} withShadow={true} />
            )}
            <div className="space-y-1 text-center sm:text-right">
              <div className="font-black text-base text-slate-100">{profileData.nameArabic}</div>
              <div className="font-sans font-bold text-xs text-violet-700">{profileData.nameEnglish}</div>
              <div className="text-[11px] text-slate-400">الرمز الرسمي: {profileData.code.split('-')[0]} • السجل التجاري والترخيص الأكاديمي</div>
            </div>
          </div>

          <div className="space-y-2 text-xs text-slate-300">
            <div className="flex items-center justify-between p-2 rounded-lg bg-slate-900/50">
              <span className="text-slate-500">الشعار الدائري (Logo A):</span>
              <span className="font-bold text-slate-100">للبطاقات، الـ QR، والأيقونات المدمجة</span>
            </div>
            <div className="flex items-center justify-between p-2 rounded-lg bg-slate-900/50">
              <span className="text-slate-500">الشعار الرسمي بالشريط (Logo B):</span>
              <span className="font-bold text-slate-100">للشهادات والمستندات المالية والإيصالات</span>
            </div>
          </div>
        </div>

        {/* Verification & Stamp */}
        <div className="bg-[#0f172a]/70 backdrop-blur-md rounded-xl border border-slate-700 p-5 shadow-2xs space-y-4">
          <h3 className="font-bold text-xs text-slate-100 flex items-center gap-2">
            <ShieldCheck className="text-emerald-600" size={16} />
            <span>الختم الرقمي والتحقق المعتمد بالـ QR</span>
          </h3>

          <div className="flex items-center justify-around bg-slate-900/50 p-4 rounded-xl border border-slate-800">
            <div className="flex flex-col items-center gap-1">
              <div className="w-16 h-16 rounded-full border-2 border-dashed border-violet-400 bg-[#0f172a]/70 backdrop-blur-md flex items-center justify-center overflow-hidden">
                {profileData.stampUrl ? (
                  <img src={profileData.stampUrl} alt="Stamp" className="w-full h-full object-contain p-1" />
                ) : (
                  <div className="text-violet-700 font-bold text-[10px] text-center p-1">ختم المركز المعتمد</div>
                )}
              </div>
              <span className="text-[10px] text-slate-500 font-semibold">الختم الأكاديمي</span>
            </div>

            <div className="flex flex-col items-center gap-1">
              <div className="w-16 h-16 rounded-xl border border-slate-700 bg-[#0f172a]/70 backdrop-blur-md flex items-center justify-center p-2">
                <QrCode size={40} className="text-slate-100" />
              </div>
              <span className="text-[10px] text-slate-500 font-semibold">QR التحقق اللحظي</span>
            </div>
          </div>

          <div className="p-3 bg-emerald-500/10 rounded-lg border border-emerald-500/30 text-xs text-emerald-400 flex items-center gap-2">
            <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
            <span>نظام التشفير الرقمي والباركود مفعل تلقائياً لجميع الفواتير والشهادات.</span>
          </div>
        </div>
      </div>

      {/* Branches Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Branch 1 */}
        <div className="bg-[#0f172a]/70 backdrop-blur-md rounded-xl border border-slate-700 p-4 shadow-2xs space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Building2 className="text-violet-700" size={16} />
              <h4 className="font-bold text-xs text-slate-100">فرع النجاح الرئيسي (المقر الإداري)</h4>
            </div>
            <span className="text-[10px] font-bold bg-violet-50 text-violet-700 px-2 py-0.5 rounded">الرئيسي</span>
          </div>

          <div className="space-y-1.5 text-xs text-slate-600">
            <div className="flex items-start gap-1.5">
              <MapPin size={14} className="text-slate-400 shrink-0 mt-0.5" />
              <span>المقر الإداري — المعمل المركزي 1 & 2 (16 جهاز طالب + جهاز مدرب)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Phone size={14} className="text-slate-400 shrink-0" />
              <span className="font-mono">01012345678 / 01123456789</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Mail size={14} className="text-slate-400 shrink-0" />
              <span className="font-mono">nagah.tcn@gmail.com</span>
            </div>
          </div>
        </div>

        {/* Branch 2 */}
        <div className="bg-[#0f172a]/70 backdrop-blur-md rounded-xl border border-slate-700 p-4 shadow-2xs space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Building2 className="text-indigo-400" size={16} />
              <h4 className="font-bold text-xs text-slate-100">فرع مدينة بدر (مجمع الأمل التقني)</h4>
            </div>
            <span className="text-[10px] font-bold bg-indigo-500/10 text-indigo-400 px-2 py-0.5 rounded">فرع بدر</span>
          </div>

          <div className="space-y-1.5 text-xs text-slate-600">
            <div className="flex items-start gap-1.5">
              <MapPin size={14} className="text-slate-400 shrink-0 mt-0.5" />
              <span>مجمع الأمل — المعمل التقني المتطور (15 جهاز طالب + معمل روبوتيكس)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Phone size={14} className="text-slate-400 shrink-0" />
              <span className="font-mono">01234567890 / 01512345678</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Mail size={14} className="text-slate-400 shrink-0" />
              <span className="font-mono">badr.branch@nagah.edu</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
