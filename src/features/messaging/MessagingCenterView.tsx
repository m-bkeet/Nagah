import React, { useState } from 'react';
import { 
  Mail, 
  Send, 
  MessageSquare, 
  Phone, 
  Search, 
  Plus, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Users, 
  GraduationCap, 
  BookOpen, 
  Sparkles, 
  Copy, 
  ExternalLink,
  Filter,
  CheckCheck
} from 'lucide-react';
import { DEMO_STUDENTS } from '../../core/constants/demoData';
import { useToast } from '../../core/notifications/ToastContext';

interface MessageTemplate {
  id: string;
  title: string;
  category: 'ATTENDANCE' | 'FINANCE' | 'EXAM' | 'ANNOUNCEMENT';
  content: string;
}

const TEMPLATES: MessageTemplate[] = [
  {
    id: 'TPL-01',
    title: 'تنبيه غياب متدرب',
    category: 'ATTENDANCE',
    content: 'نحيطكم علماً بأن المتدرب/ة {{name}} تغيب عن حضور محاضرة اليوم في دورة {{course}} بمركز النجاح للتدريب. يرجى المتابعة.',
  },
  {
    id: 'TPL-02',
    title: 'إشعار سداد قسط تدريبي',
    category: 'FINANCE',
    content: 'عزيزي ولي أمر المتدرب {{name}}، نود تذكيركم بموعد استحقاق القسط الشهري لدورة {{course}} بقيمة {{amount}} ج.م. شاكرين تعاونكم.',
  },
  {
    id: 'TPL-03',
    title: 'تهنئة بالتميز ونقاط الشرف',
    category: 'EXAM',
    content: 'ألف مبروك! حصل المتدرب {{name}} على المركز الأول في التقييم العملي لدورة {{course}} وحصد {{points}} نقطة XP إضافية ⭐👏.',
  },
  {
    id: 'TPL-04',
    title: 'تأكيد حجز وبداية الدورة',
    category: 'ANNOUNCEMENT',
    content: 'يسر مركز النجاح للتدريب والاستشارات إبلاغكم بأن موعد انطلاق دورة {{course}} سيكون يوم {{day}} الساعة {{time}} بالمعمل الذكي.',
  }
];

export const MessagingCenterView: React.FC = () => {
  const { success, celebrate, showToast } = useToast();
  const [activeTab, setActiveTab] = useState<'BROADCAST' | 'DIRECT' | 'TEMPLATES' | 'LOGS'>('BROADCAST');
  const [selectedRecipientType, setSelectedRecipientType] = useState<'ALL' | 'COURSE' | 'STUDENT'>('COURSE');
  const [selectedCourse, setSelectedCourse] = useState('مسار الذكاء الاصطناعي وبايثون');
  const [customMessage, setCustomMessage] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [messageLogs, setMessageLogs] = useState([
    {
      id: 'MSG-101',
      recipient: 'مرام محمد رمضان بخيت',
      phone: '01001500686',
      type: 'واتساب',
      subject: 'تقرير التقييم الأسبوعي ونقاط الشرف',
      status: 'DELIVERED',
      time: 'اليوم، 04:30 م'
    },
    {
      id: 'MSG-102',
      recipient: 'مجموعة بايثون (G-Python-01)',
      phone: '18 متدرب',
      type: 'بث جماعي (WhatsApp)',
      subject: 'تحديث رابط المعمل الافتراضي وتكليف المشروع',
      status: 'DELIVERED',
      time: 'اليوم، 02:15 م'
    },
    {
      id: 'MSG-103',
      recipient: 'أولياء أمور دورة الروبوتات',
      phone: '14 ولي أمر',
      type: 'رسائل SMS',
      subject: 'تذكير بموعد المعرض الختامي لمشاريع الطلاب',
      status: 'SENT',
      time: 'أمس، 07:00 م'
    }
  ]);

  const handleApplyTemplate = (tpl: MessageTemplate) => {
    setSelectedTemplate(tpl.id);
    setCustomMessage(tpl.content);
    showToast(`تم تطبيق قالب "${tpl.title}" بنجاح ✨`, 'info');
  };

  const handleSendBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customMessage.trim()) return;

    const newLog = {
      id: `MSG-${Date.now().toString().slice(-4)}`,
      recipient: selectedRecipientType === 'ALL' ? 'جميع الطلاب والأهالي' : selectedCourse,
      phone: 'إرسال جماعي',
      type: 'واتساب / SMS',
      subject: customMessage.slice(0, 45) + '...',
      status: 'SENT',
      time: 'الآن'
    };

    setMessageLogs([newLog, ...messageLogs]);
    celebrate('تم إرسال الرسالة بنجاح عبر بوابة التواصل والواتساب! 💬🚀');
    setCustomMessage('');
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    success('تم نسخ نص الرسالة إلى الحافظة! 📋');
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-4 max-w-7xl mx-auto" dir="rtl">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0f172a] p-4 rounded-2xl border border-slate-800 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center shadow-lg shadow-purple-900/30">
            <Mail className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-black text-white">مركز الرسائل والتواصل الموحد</h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-800">
                بوابة WhatsApp & SMS متصلة
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              إرسال التنبيهات، الإشعارات المالية، تقارير الحضور والغياب، وبث الرسائل الجماعية
            </p>
          </div>
        </div>

        {/* Tab Controls */}
        <div className="flex items-center gap-1 bg-[#131c31] p-1.5 rounded-xl border border-slate-800 text-xs font-bold">
          <button
            onClick={() => setActiveTab('BROADCAST')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              activeTab === 'BROADCAST' ? 'bg-purple-600 text-white shadow-md font-black' : 'text-slate-300 hover:text-white'
            }`}
          >
            إرسال وبث رسالة
          </button>
          <button
            onClick={() => setActiveTab('TEMPLATES')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              activeTab === 'TEMPLATES' ? 'bg-purple-600 text-white shadow-md font-black' : 'text-slate-300 hover:text-white'
            }`}
          >
            قوالب الرسائل
          </button>
          <button
            onClick={() => setActiveTab('LOGS')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              activeTab === 'LOGS' ? 'bg-purple-600 text-white shadow-md font-black' : 'text-slate-300 hover:text-white'
            }`}
          >
            سجل الإرسال ({messageLogs.length})
          </button>
        </div>
      </div>

      {/* Main Tab Content */}
      {activeTab === 'BROADCAST' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Form Column */}
          <div className="lg:col-span-2 bg-[#0f172a] rounded-2xl border border-slate-800 p-5 shadow-xl">
            <h2 className="text-sm font-black text-white mb-4 flex items-center gap-2">
              <Send className="w-4 h-4 text-purple-400" />
              إنشاء رسالة جديدة أو بث فوري
            </h2>

            <form onSubmit={handleSendBroadcast} className="space-y-4">
              {/* Recipient Target */}
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">الجهة المستهدفة بالإرسال:</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'COURSE', label: 'دورة أو مجموعة معينة', icon: BookOpen },
                    { id: 'ALL', label: 'جميع المتدربين وأولياء الأمور', icon: Users },
                    { id: 'STUDENT', label: 'متدرب محدد بالاسم', icon: GraduationCap },
                  ].map(t => {
                    const Icon = t.icon;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedRecipientType(t.id as any)}
                        className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 cursor-pointer transition-all ${
                          selectedRecipientType === t.id
                            ? 'border-purple-500 bg-purple-950/80 text-purple-200 ring-1 ring-purple-500'
                            : 'border-slate-800 bg-[#131c31] text-slate-300 hover:bg-slate-800/80'
                        }`}
                      >
                        <Icon className="w-4 h-4 text-purple-400" />
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Course Selector if selected */}
              {selectedRecipientType === 'COURSE' && (
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">اختر الدورة التدريبية:</label>
                  <select
                    value={selectedCourse}
                    onChange={(e) => setSelectedCourse(e.target.value)}
                    className="w-full p-2.5 bg-[#131c31] border border-slate-800 rounded-xl text-xs font-bold text-slate-100 focus:outline-none focus:border-purple-500 cursor-pointer"
                  >
                    <option>مسار الذكاء الاصطناعي وبايثون</option>
                    <option>مناهج الحاسب الآلي وتكنولوجيا المعلومات</option>
                    <option>مسار سكراتش وتطبيقات الروبوت للناشئين</option>
                    <option>دورة المحادثة واللغة الإنجليزية التفاعلية</option>
                  </select>
                </div>
              )}

              {/* Message Content */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-bold text-slate-300">نص الرسالة:</label>
                  <span className="text-[11px] text-slate-400 font-mono">{customMessage.length} حرف</span>
                </div>
                <textarea
                  rows={5}
                  value={customMessage}
                  onChange={(e) => setCustomMessage(e.target.value)}
                  placeholder="اكتب نص الرسالة هنا، أو اختر قالباً جاهزاً من القائمة الجانبية..."
                  className="w-full p-3 bg-[#131c31] border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-purple-500 transition-all leading-relaxed placeholder:text-slate-500"
                  required
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-xs"
                >
                  <Send className="w-4 h-4" />
                  إرسال فوري عبر المنظومة
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const text = encodeURIComponent(customMessage);
                    window.open(`https://wa.me/?text=${text}`, '_blank');
                  }}
                  className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                >
                  <MessageSquare className="w-4 h-4" />
                  مشاركة عبر WhatsApp Web
                </button>
              </div>
            </form>
          </div>

          {/* Quick Templates Column */}
          <div className="space-y-3">
            <div className="bg-[#0f172a] rounded-2xl border border-slate-800 p-4 shadow-xl">
              <h3 className="text-xs font-black text-white mb-2 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                قوالب رسائل سريعة للاستخدام:
              </h3>
              <div className="space-y-2">
                {TEMPLATES.map((tpl) => (
                  <div
                    key={tpl.id}
                    onClick={() => handleApplyTemplate(tpl)}
                    className={`p-2.5 rounded-xl border text-right cursor-pointer transition-all ${
                      selectedTemplate === tpl.id
                        ? 'border-purple-500 bg-purple-950/80'
                        : 'border-slate-800 bg-[#131c31] hover:bg-slate-800/80'
                    }`}
                  >
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-xs font-bold text-white">{tpl.title}</span>
                      <span className="text-[10px] text-purple-300 font-bold bg-purple-950 px-2 py-0.5 rounded border border-purple-800">
                        استخدام &larr;
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">{tpl.content}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Templates Tab */}
      {activeTab === 'TEMPLATES' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {TEMPLATES.map((tpl) => (
            <div key={tpl.id} className="bg-[#0f172a] rounded-2xl border border-slate-800 p-4 shadow-xl flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-center mb-2 pb-2 border-b border-slate-800">
                  <h3 className="text-sm font-bold text-white">{tpl.title}</h3>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-950 text-purple-300 border border-purple-800">
                    {tpl.category}
                  </span>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed bg-[#131c31] p-3 rounded-xl border border-slate-800 font-mono">
                  {tpl.content}
                </p>
              </div>

              <div className="flex items-center gap-2 mt-3 pt-2 border-t border-slate-800">
                <button
                  onClick={() => {
                    handleApplyTemplate(tpl);
                    setActiveTab('BROADCAST');
                  }}
                  className="flex-1 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
                >
                  استخدام في الإرسال
                </button>
                <button
                  onClick={() => handleCopy(tpl.content, tpl.id)}
                  className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg border border-slate-700 text-xs font-bold transition-colors cursor-pointer"
                  title="نسخ النص"
                >
                  {copiedId === tpl.id ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Logs Tab */}
      {activeTab === 'LOGS' && (
        <div className="bg-[#0f172a] rounded-2xl border border-slate-800 shadow-xl overflow-hidden">
          <table className="w-full text-right text-xs">
            <thead className="bg-[#131c31] border-b border-slate-800 text-slate-400 font-bold">
              <tr>
                <th className="p-3">رقم العملية</th>
                <th className="p-3">المستلم / المجموعة</th>
                <th className="p-3">نوع الإرسال</th>
                <th className="p-3">الموضوع / نص الرسالة</th>
                <th className="p-3">التوقيت</th>
                <th className="p-3 text-center">حالة الإرسال</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-slate-300">
              {messageLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-800/50 transition-colors">
                  <td className="p-3 font-mono font-bold text-slate-400">{log.id}</td>
                  <td className="p-3 font-bold text-white">{log.recipient}</td>
                  <td className="p-3 text-slate-300">{log.type}</td>
                  <td className="p-3 text-slate-300 max-w-xs truncate">{log.subject}</td>
                  <td className="p-3 text-slate-400 font-mono">{log.time}</td>
                  <td className="p-3 text-center">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300 bg-emerald-950 px-2.5 py-0.5 rounded-full border border-emerald-800">
                      <CheckCheck className="w-3.5 h-3.5 text-emerald-400" />
                      تم الإرسال بنجاح
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
