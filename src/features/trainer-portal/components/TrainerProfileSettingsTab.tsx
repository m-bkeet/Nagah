import React, { useState } from 'react';
import { 
  UserCog, 
  Save, 
  Github, 
  Linkedin, 
  Globe, 
  Bell, 
  Volume2, 
  Mail, 
  Phone, 
  CheckCircle2, 
  ShieldCheck,
  Camera,
  QrCode
} from 'lucide-react';
import { useToast } from '../../../core/notifications/ToastContext';

interface TrainerProfileSettingsTabProps {
  trainerName: string;
  trainerSpecialization: string;
  trainerEmail?: string;
  trainerPhone?: string;
  onUpdateProfile?: (updatedData: any) => void;
}

export const TrainerProfileSettingsTab: React.FC<TrainerProfileSettingsTabProps> = ({
  trainerName: initialName,
  trainerSpecialization: initialSpec,
  trainerEmail = 'trainer.ahmed@najah-academy.edu.eg',
  trainerPhone = '+20 100 123 4567'
}) => {
  const { celebrate, success } = useToast();

  const [name, setName] = useState(initialName);
  const [spec, setSpec] = useState(initialSpec);
  const [bio, setBio] = useState('مهندس برمجيات ومحاضر معتمد في علوم الذكاء الاصطناعي وهياكل البيانات وبايثون بأكاديمية النجاح.');
  const [email, setEmail] = useState(trainerEmail);
  const [phone, setPhone] = useState(trainerPhone);

  const [github, setGithub] = useState('https://github.com/eng-ahmed');
  const [linkedin, setLinkedin] = useState('https://linkedin.com/in/eng-ahmed-ai');
  const [portfolio, setPortfolio] = useState('https://ahmed-portfolio.dev');

  // Preferences toggles
  const [notifyOnSubmission, setNotifyOnSubmission] = useState(true);
  const [notifyOnChat, setNotifyOnChat] = useState(true);
  const [playQrSound, setPlayQrSound] = useState(true);
  const [autoSendGuardianReport, setAutoSendGuardianReport] = useState(true);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    celebrate('💾 تم حفظ وتحديث بيانات الملف الشخصي وإعدادات التنبيهات بنجاح!');
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-black text-white flex items-center gap-2">
            <UserCog className="w-5 h-5 text-indigo-400" />
            <span>الملف المهني وإعدادات التنبيهات (Profile & Preferences)</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            إدارة بيانات المحاضر العامة، روابط التواصل التقني، وضبط تفضيلات المعمل والإشعارات
          </p>
        </div>

        <div className="flex items-center gap-2 bg-indigo-950/60 border border-indigo-800/80 px-4 py-2 rounded-2xl">
          <ShieldCheck className="w-4 h-4 text-indigo-400" />
          <span className="text-xs text-indigo-300 font-bold">محاضر معتمد وموثق</span>
        </div>
      </div>

      {/* Main Profile Form */}
      <form onSubmit={handleSaveProfile} className="space-y-6">
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          
          {/* Avatar & Basic Bio Card */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl text-center">
            <div className="relative w-24 h-24 mx-auto">
              <img
                src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80"
                alt="Trainer"
                className="w-full h-full rounded-3xl object-cover border-2 border-indigo-500 shadow-xl"
              />
              <button
                type="button"
                className="absolute -bottom-1 -right-1 p-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl shadow-md cursor-pointer"
                title="تغيير الصورة الشخصية"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            </div>

            <div>
              <h4 className="text-sm font-black text-white">{name}</h4>
              <p className="text-xs text-indigo-400 font-bold mt-0.5">{spec}</p>
            </div>

            <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 text-[11px] text-slate-400 text-right leading-relaxed">
              {bio}
            </div>

            <div className="border-t border-slate-800 pt-3 flex items-center justify-center gap-3 text-slate-400">
              <a href={github} target="_blank" rel="noreferrer" className="hover:text-white p-1">
                <Github className="w-4 h-4" />
              </a>
              <a href={linkedin} target="_blank" rel="noreferrer" className="hover:text-white p-1">
                <Linkedin className="w-4 h-4" />
              </a>
              <a href={portfolio} target="_blank" rel="noreferrer" className="hover:text-white p-1">
                <Globe className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Detailed Editable Information */}
          <div className="lg:col-span-2 bg-slate-900/90 border border-slate-800 rounded-3xl p-6 space-y-5 shadow-xl">
            <h4 className="text-sm font-black text-white border-b border-slate-800 pb-3">
              البيانات الأكاديمية والمهنية
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">الاسم الكامل:</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">التخصص والمسار التدريبي:</label>
                <input
                  type="text"
                  required
                  value={spec}
                  onChange={(e) => setSpec(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">البريد الإلكتروني المهني:</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">رقم هاتف التواصل:</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">نبذة تعريفية للمتدربين:</label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* Social Links */}
            <div className="space-y-3 pt-2">
              <span className="text-xs font-bold text-slate-300 block">روابط المنصات التقنية:</span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="url"
                  placeholder="رابط GitHub"
                  value={github}
                  onChange={(e) => setGithub(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white"
                />
                <input
                  type="url"
                  placeholder="رابط LinkedIn"
                  value={linkedin}
                  onChange={(e) => setLinkedin(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white"
                />
                <input
                  type="url"
                  placeholder="رابط الموقع الشخصي"
                  value={portfolio}
                  onChange={(e) => setPortfolio(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white"
                />
              </div>
            </div>

          </div>

        </div>

        {/* Notifications & Sound Toggles Card */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <h4 className="text-sm font-black text-white border-b border-slate-800 pb-3 flex items-center gap-2">
            <Bell className="w-4 h-4 text-amber-400" />
            <span>تفضيلات التنبيهات وأصوات المعمل التفاعلية</span>
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            <label className="p-4 bg-slate-950 rounded-2xl border border-slate-800 flex items-center justify-between cursor-pointer hover:border-slate-700">
              <div className="space-y-0.5">
                <span className="text-xs font-bold text-white block">إشعار فوري عند تسليم واجب جديد</span>
                <span className="text-[11px] text-slate-400 block">استلام تنبيه لحظي عند رفع المتدرب لحل التكليف</span>
              </div>
              <input
                type="checkbox"
                checked={notifyOnSubmission}
                onChange={(e) => setNotifyOnSubmission(e.target.checked)}
                className="w-4 h-4 accent-indigo-500 rounded cursor-pointer"
              />
            </label>

            <label className="p-4 bg-slate-950 rounded-2xl border border-slate-800 flex items-center justify-between cursor-pointer hover:border-slate-700">
              <div className="space-y-0.5">
                <span className="text-xs font-bold text-white block">صوت التوثيق عند مسح بطاقة QR</span>
                <span className="text-[11px] text-slate-400 block">تشغيل نغمة تأكيد صوتية عند تسجيل حضور المتدرب</span>
              </div>
              <input
                type="checkbox"
                checked={playQrSound}
                onChange={(e) => setPlayQrSound(e.target.checked)}
                className="w-4 h-4 accent-emerald-500 rounded cursor-pointer"
              />
            </label>

            <label className="p-4 bg-slate-950 rounded-2xl border border-slate-800 flex items-center justify-between cursor-pointer hover:border-slate-700">
              <div className="space-y-0.5">
                <span className="text-xs font-bold text-white block">تنبيهات المحادثات المباشرة</span>
                <span className="text-[11px] text-slate-400 block">إشعار عند تلقي رسالة من الإدارة أو الدعم الفني</span>
              </div>
              <input
                type="checkbox"
                checked={notifyOnChat}
                onChange={(e) => setNotifyOnChat(e.target.checked)}
                className="w-4 h-4 accent-indigo-500 rounded cursor-pointer"
              />
            </label>

            <label className="p-4 bg-slate-950 rounded-2xl border border-slate-800 flex items-center justify-between cursor-pointer hover:border-slate-700">
              <div className="space-y-0.5">
                <span className="text-xs font-bold text-white block">المزامنة التلقائية لتقارير أولياء الأمور</span>
                <span className="text-[11px] text-slate-400 block">تحديث درجات الواجبات وسجل الحضور في بوابة المتدرب فوراً</span>
              </div>
              <input
                type="checkbox"
                checked={autoSendGuardianReport}
                onChange={(e) => setAutoSendGuardianReport(e.target.checked)}
                className="w-4 h-4 accent-emerald-500 rounded cursor-pointer"
              />
            </label>

          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="px-8 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs rounded-2xl cursor-pointer shadow-xl shadow-indigo-600/30 flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>حفظ جميع التعديلات والإعدادات ✓</span>
          </button>
        </div>

      </form>

    </div>
  );
};
