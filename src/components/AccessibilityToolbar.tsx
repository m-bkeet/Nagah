import React, { useState } from 'react';
import {
  Accessibility,
  Eye,
  Type,
  Volume2,
  VolumeX,
  Sparkles,
  RotateCcw,
  Sun,
  Moon,
  Zap,
  HelpCircle,
  X,
  Bot,
  Send,
  Mic,
  MessageSquare,
  ArrowRightLeft,
  ChevronUp,
  Flame,
  FileSpreadsheet
} from 'lucide-react';
import { useTheme } from '../core/theme/ThemeContext';
import { Tooltip } from './ui/Tooltip';

export const AccessibilityToolbar: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [widgetMode, setWidgetMode] = useState<'ACCESSIBILITY' | 'CHATBOT'>('CHATBOT');
  const [isWidgetHidden, setIsWidgetHidden] = useState(false);
  const { settings, updateSettings, resetSettings, speakText, stopSpeaking, isSpeaking } = useTheme();

  // Chatbot State
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<Array<{ sender: 'USER' | 'AI'; text: string; time: string }>>([
    {
      sender: 'AI',
      text: 'أهلاً بك! أنا مساعد Nagah الذكي. كيف يمكنني مساعدتك في إدارة المركز أو تلخيص الحصص أو إصدار التقارير اليوم؟',
      time: 'الآن'
    }
  ]);
  const [isListening, setIsListening] = useState(false);

  const handleSendMessage = (textToSend?: string) => {
    const text = textToSend || chatInput;
    if (!text.trim()) return;

    const userMsg = { sender: 'USER' as const, text, time: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) };
    setChatMessages((prev) => [...prev, userMsg]);
    setChatInput('');

    // Instant contextual response
    setTimeout(() => {
      let reply = 'تم استلام طلبك ومعالجته بنجاح وفق صلاحيات الإدارة المعتمدة.';
      if (text.includes('إيراد') || text.includes('مالي')) {
        reply = 'إجمالي إيرادات اليوم: 84,500 ج.م (فرع النجاح: 48,200 ج.م — فرع بدر: 36,300 ج.م). صافي الخزينة ممتاز ومستقر.';
      } else if (text.includes('حضور') || text.includes('غياب')) {
        reply = 'نسبة الحضور اليوم في الفروع 94.2%. تم تسجيل غياب 3 طلاب وتم إرسال تنبيهات واتساب تلقائية لأولياء أمورهم.';
      } else if (text.includes('تقرير')) {
        reply = 'تم تجهيز مسودة التقرير المعتمد وجاهزة للطباعة أو التصدير PDF من مصنع التقارير.';
      } else if (text.includes('لخص') || text.includes('حصة')) {
        reply = 'ملخص الحصة الأخيرة (بايثون): تم شرح الدوال والمعاملات وبناء 3 أمثلة برمجية تفاعلية. نسبة فهم المتدربين 92%.';
      }

      setChatMessages((prev) => [
        ...prev,
        {
          sender: 'AI' as const,
          text: reply,
          time: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    }, 600);
  };

  const handleVoiceInput = () => {
    setIsListening(true);
    setTimeout(() => {
      setIsListening(false);
      handleSendMessage('اعمل لي تقرير حضور وغياب فرع بدر اليوم');
    }, 1500);
  };

  if (isWidgetHidden) {
    return (
      <div className="fixed bottom-2 left-2 z-40">
        <button
          onClick={() => setIsWidgetHidden(false)}
          className="text-[10px] text-slate-300 hover:text-white bg-slate-900/40 hover:bg-slate-900/70 backdrop-blur-md border border-slate-600/40 px-2 py-1 rounded shadow-lg transition-all cursor-pointer"
        >
          إظهار المساعد / سهولة الوصول
        </button>
      </div>
    );
  }

  return (
    <>
      {/* Floating Transparent Glass Button in Bottom Left */}
      <div className="fixed bottom-20 left-4 z-40 sm:bottom-6 flex items-center gap-1.5" dir="ltr">
        {/* Toggle Mode Button (Transparent Glass) */}
        <Tooltip content={widgetMode === 'CHATBOT' ? 'التبديل إلى أدوات سهولة الوصول' : 'التبديل إلى مساعد الذكاء الاصطناعي'}>
          <button
            onClick={() => setWidgetMode(widgetMode === 'CHATBOT' ? 'ACCESSIBILITY' : 'CHATBOT')}
            className="w-7 h-7 rounded-full bg-slate-900/30 hover:bg-slate-900/60 backdrop-blur-md border border-white/20 text-slate-200 hover:text-amber-400 shadow-md flex items-center justify-center transition-all cursor-pointer"
            aria-label="تبديل النمط"
          >
            <ArrowRightLeft size={13} />
          </button>
        </Tooltip>

        {/* Close / Hide Button (Transparent Glass) */}
        <Tooltip content="إخفاء الزر العائم مؤقتاً">
          <button
            onClick={() => setIsWidgetHidden(true)}
            className="w-6 h-6 rounded-full bg-slate-900/30 hover:bg-slate-900/60 backdrop-blur-md border border-white/20 text-slate-300 hover:text-rose-400 shadow-md flex items-center justify-center transition-all cursor-pointer"
            aria-label="إخفاء"
          >
            <X size={12} />
          </button>
        </Tooltip>

        {/* Main Floating Trigger Button (Ultra-Clean Transparent Glass with Soft Glow) */}
        <Tooltip content={widgetMode === 'CHATBOT' ? 'مساعد Nagah الذكي والصوتي' : 'إمكانية الوصول والاحتياجات الخاصة'}>
          <button
            onClick={() => setIsOpen(!isOpen)}
            className={`w-10 h-10 rounded-full text-slate-100 shadow-lg backdrop-blur-md flex items-center justify-center transition-all hover:scale-110 active:scale-95 cursor-pointer focus:outline-hidden border ${
              widgetMode === 'CHATBOT'
                ? 'bg-violet-600/25 hover:bg-violet-600/45 border-violet-400/50 hover:border-violet-300 shadow-violet-500/20 text-violet-200'
                : 'bg-indigo-600/25 hover:bg-indigo-600/45 border-indigo-400/50 hover:border-indigo-300 shadow-indigo-500/20 text-indigo-200'
            }`}
            aria-label={widgetMode === 'CHATBOT' ? 'المساعد الذكي' : 'إمكانية الوصول'}
          >
            {widgetMode === 'CHATBOT' ? <Bot size={20} /> : <Accessibility size={20} />}
          </button>
        </Tooltip>
      </div>

      {/* Floating Drawer / Panel */}
      {isOpen && (
        <div
          className="fixed inset-y-0 left-0 z-50 w-84 sm:w-96 bg-[#233045] border-r border-[#364761] shadow-2xl p-4 overflow-y-auto flex flex-col justify-between text-slate-100"
          dir="rtl"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              {widgetMode === 'CHATBOT' ? (
                <>
                  <Bot className="text-violet-700" size={20} />
                  <div>
                    <h3 className="font-bold text-xs text-slate-900">مساعد Nagah الذكي</h3>
                    <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      جاهز للأوامر الصوتية
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <Accessibility className="text-indigo-700" size={20} />
                  <div>
                    <h3 className="font-bold text-xs text-slate-900">إمكانية الوصول (Accessibility)</h3>
                    <span className="text-[10px] text-slate-400 font-medium">أدوات مساعدة لجميع الفئات</span>
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => setWidgetMode(widgetMode === 'CHATBOT' ? 'ACCESSIBILITY' : 'CHATBOT')}
                className="p-1 rounded text-slate-400 hover:text-violet-700 hover:bg-slate-100 text-xs font-semibold flex items-center gap-1"
                title="تبديل المحتوى"
              >
                <ArrowRightLeft size={13} />
                <span className="text-[10px]">{widgetMode === 'CHATBOT' ? 'الأدوات' : 'الشات'}</span>
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                aria-label="إغلاق"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Body Content depending on widgetMode */}
          {widgetMode === 'CHATBOT' ? (
            <div className="flex-1 flex flex-col justify-between py-3 space-y-3 min-h-0">
              {/* Chat Messages */}
              <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 max-h-[60vh]">
                {chatMessages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`flex flex-col ${msg.sender === 'USER' ? 'items-start' : 'items-end'}`}
                  >
                    <div
                      className={`max-w-[85%] p-2.5 rounded-xl text-xs ${
                        msg.sender === 'USER'
                          ? 'bg-violet-700 text-white rounded-br-none'
                          : 'bg-slate-100 text-slate-800 rounded-bl-none border border-slate-200'
                      }`}
                    >
                      {msg.text}
                    </div>
                    <span className="text-[9px] text-slate-400 mt-0.5 px-1">{msg.time}</span>
                  </div>
                ))}
              </div>

              {/* Quick Prompt Pills */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold text-slate-400">أوامر سريعة بنقرة واحدة:</div>
                <div className="flex flex-wrap gap-1">
                  <button
                    onClick={() => handleSendMessage('كم إجمالي إيرادات اليوم في المركز؟')}
                    className="px-2 py-1 rounded-md bg-slate-50 hover:bg-violet-50 text-slate-700 hover:text-violet-700 border border-slate-200 text-[10px] font-semibold transition-colors"
                  >
                    💰 إيرادات اليوم
                  </button>
                  <button
                    onClick={() => handleSendMessage('اعمل لي ملخص تقرير حضور فرع بدر')}
                    className="px-2 py-1 rounded-md bg-slate-50 hover:bg-violet-50 text-slate-700 hover:text-violet-700 border border-slate-200 text-[10px] font-semibold transition-colors"
                  >
                    📊 حضور فرع بدر
                  </button>
                  <button
                    onClick={() => handleSendMessage('لخص لي النقاط الأساسية في حصة البرمجة الأخيرة')}
                    className="px-2 py-1 rounded-md bg-slate-50 hover:bg-violet-50 text-slate-700 hover:text-violet-700 border border-slate-200 text-[10px] font-semibold transition-colors"
                  >
                    💡 تلخيص الحصة
                  </button>
                </div>
              </div>

              {/* Input Bar */}
              <div className="flex items-center gap-1.5 pt-2 border-t border-slate-100">
                <button
                  onClick={handleVoiceInput}
                  className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                    isListening
                      ? 'bg-rose-50 border-rose-300 text-rose-600 animate-pulse'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                  title="تحدث بصوتك (Voice Input)"
                >
                  <Mic size={15} />
                </button>
                <input
                  type="text"
                  placeholder="اكتب أمرك أو سؤالك هنا..."
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:outline-hidden focus:border-violet-500"
                />
                <button
                  onClick={() => handleSendMessage()}
                  className="p-2 bg-violet-700 hover:bg-violet-800 text-white rounded-lg transition-colors cursor-pointer shadow-2xs"
                  aria-label="إرسال"
                >
                  <Send size={14} />
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4 py-3">
              {/* Font Scaling */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 flex items-center justify-between">
                  <span>حجم الخط والنصوص</span>
                  <span className="text-[11px] text-slate-400 font-normal">
                    {settings.fontScale === 'normal' ? '100%' : settings.fontScale === 'large' ? '115%' : '130%'}
                  </span>
                </label>
                <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-lg border border-slate-200">
                  <button
                    onClick={() => updateSettings({ fontScale: 'normal' })}
                    className={`flex-1 py-1 text-xs rounded font-medium ${
                      settings.fontScale === 'normal' ? 'bg-white shadow-2xs text-violet-700 font-bold' : 'text-slate-600'
                    }`}
                  >
                    عادي
                  </button>
                  <button
                    onClick={() => updateSettings({ fontScale: 'large' })}
                    className={`flex-1 py-1 text-xs rounded font-medium ${
                      settings.fontScale === 'large' ? 'bg-white shadow-2xs text-violet-700 font-bold' : 'text-slate-600'
                    }`}
                  >
                    كبير
                  </button>
                  <button
                    onClick={() => updateSettings({ fontScale: 'xlarge' })}
                    className={`flex-1 py-1 text-xs rounded font-medium ${
                      settings.fontScale === 'xlarge' ? 'bg-white shadow-2xs text-violet-700 font-bold' : 'text-slate-600'
                    }`}
                  >
                    كبير جداً
                  </button>
                </div>
              </div>

              {/* High Contrast */}
              <div className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 bg-slate-50">
                <div>
                  <div className="text-xs font-semibold text-slate-800">التباين العالي (High Contrast)</div>
                  <div className="text-[11px] text-slate-500">لضعاف البصر وتوضيح الحدود</div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.highContrast}
                  onChange={(e) => updateSettings({ highContrast: e.target.checked })}
                  className="w-4 h-4 accent-violet-700"
                />
              </div>

              {/* Text to Speech */}
              <div className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-slate-800">القارئ الصوتي (TTS)</div>
                    <div className="text-[11px] text-slate-500">قراءة محتوى الشاشة بصوت عربي واضح</div>
                  </div>
                  {isSpeaking ? (
                    <button
                      onClick={stopSpeaking}
                      className="p-1.5 rounded bg-rose-100 text-rose-700 text-xs font-bold"
                    >
                      إيقاف
                    </button>
                  ) : (
                    <button
                      onClick={() => speakText('أهلاً بك في منصة النجاح للتدريب والاستشارات. يمكنك تصفح الدورات والجداول وبوابة الطالب بسهولة.')}
                      className="p-1.5 rounded bg-violet-100 text-violet-700 text-xs font-bold"
                    >
                      نطق
                    </button>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <button
                  onClick={resetSettings}
                  className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1"
                >
                  <RotateCcw size={12} />
                  <span>استعادة الافتراضي</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
};
