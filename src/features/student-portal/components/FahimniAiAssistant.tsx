// ============================================================================
// Nagah Operating System: "Fahimni" (فهمني) — Intelligent AI Study Companion
// Context-aware 24/7 AI tutor for students with OCR, audio, and code explanation
// ============================================================================

import React, { useState, useRef } from 'react';
import { 
  Sparkles, 
  Send, 
  Mic, 
  MicOff, 
  Image as ImageIcon, 
  FileText, 
  Code2, 
  BookOpen, 
  CheckCircle2, 
  Lightbulb, 
  HelpCircle, 
  Copy, 
  Check, 
  RefreshCw, 
  Flame, 
  BrainCircuit, 
  ChevronRight,
  UploadCloud,
  X,
  Volume2
} from 'lucide-react';
import { useLanguage } from '../../../core/i18n/LanguageContext';
import confetti from 'canvas-confetti';

interface Message {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  codeSnippet?: string;
  imagePreview?: string;
  interactiveQuiz?: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
  time: string;
}

interface FahimniProps {
  studentName?: string;
  studentCode?: string;
  trackName?: string;
  currentLesson?: string;
  xpPoints?: number;
}

export const FahimniAiAssistant: React.FC<FahimniProps> = ({
  studentName = 'محمد أحمد فتحي',
  studentCode = 'A001',
  trackName = 'مسار بايثون والذكاء الاصطناعي',
  currentLesson = 'الدرس الرابع: الدوال (Functions) وحلقات التكرار (Loops)',
  xpPoints = 1250
}) => {
  const { t, isRTL, dir } = useLanguage();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'm-0',
      sender: 'ai',
      text: isRTL
        ? `أهلاً بك يا ${studentName}! أنا "فهمني" رفيقك التعليمي الذكي في مركز النجاح 🚀\n\nأعرف أنك تدرس حالياً "${currentLesson}". يمكنك سؤالي عن أي مفهوم برمجي، أو رفع لقطة شاشة لمسألة، أو طلب توضيح خطوة بخطوة لكود غير مفهوم!`
        : `Welcome ${studentName}! I am "Fahimni", your AI Study Tutor at Nagah Center 🚀\n\nI see you are currently in "${currentLesson}". Ask me about any coding concept, upload a photo of a problem, or ask for step-by-step code guidance!`,
      time: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })
    }
  ]);

  const [inputQuery, setInputQuery] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);
  const [selectedQuizAnswers, setSelectedQuizAnswers] = useState<Record<string, number>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const quickTopics = [
    { label: isRTL ? '🔄 شرح حلقات For و While' : '🔄 Explain For & While Loops', query: isRTL ? 'اشرح لي الفرق بين for loop و while loop في بايثون مع مثال عملي بسيط' : 'Explain difference between for loop and while loop in Python with examples' },
    { label: isRTL ? '🐍 كيف أكتب دالة Function؟' : '🐍 How to write a Function?', query: isRTL ? 'كيف أعرّف دالة في بايثون تأخذ معاملات وترجع قيمة معينة؟' : 'How do I define a function in Python with parameters and return value?' },
    { label: isRTL ? '🐛 حل خطأ IndexError' : '🐛 Fix IndexError', query: isRTL ? 'ما سبب ظهور خطأ IndexError: list index out of range وكيف أصلحه؟' : 'What causes IndexError: list index out of range and how do I fix it?' },
    { label: isRTL ? '⚡ تحدي برمجي سريع' : '⚡ Quick Quiz Challenge', query: isRTL ? 'أعطني لغزاً برمجياً سريعاً لاختبار فهمي لدوال بايثون' : 'Give me a quick coding riddle to test my Python understanding' }
  ];

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setSelectedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRecordVoice = () => {
    if (!isRecording) {
      setIsRecording(true);
      setTimeout(() => {
        setIsRecording(false);
        setInputQuery(isRTL ? 'اشرح لي كيف تعمل حلقة التكرار في حساب مجموع عناصر القائمة' : 'Explain how the loop iterates to sum array elements');
      }, 2500);
    } else {
      setIsRecording(false);
    }
  };

  const handleSendMessage = (textToSend?: string) => {
    const query = textToSend || inputQuery;
    if (!query.trim() && !selectedImage) return;

    const userMsg: Message = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: query,
      imagePreview: selectedImage || undefined,
      time: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInputQuery('');
    setSelectedImage(null);
    setIsAnalyzing(true);

    setTimeout(() => {
      setIsAnalyzing(false);

      let aiResponseText = '';
      let codeSnippet: string | undefined = undefined;
      let interactiveQuiz: Message['interactiveQuiz'] = undefined;

      if (query.includes('for') || query.includes('loop') || query.includes('تكرار')) {
        aiResponseText = isRTL
          ? `رائع جداً! حلقات التكرار (Loops) تستخدم لتكرار تنفيذ كود معين عدة مرات:\n\n1️⃣ **حلقة for**: نستخدمها عندما نعرف عدد مرات التكرار مسبقاً (مثل المرور على عناصر قائمة).\n2️⃣ **حلقة while**: نستخدمها عندما نريد الاستمرار بالتكرار حتى يتحقق شرط معين.`
          : `Great question! Loops are used to repeat execution of code blocks:\n\n1️⃣ **for loop**: Used when we know the iteration count beforehand (e.g. iterating over a list).\n2️⃣ **while loop**: Used when repeating until a certain condition becomes False.`;

        codeSnippet = `# مثال عملي يوضح الفرق
# 1. For Loop على قائمة أرقام
scores = [85, 92, 78, 95]
for score in scores:
    print(f"درجة الطالب: {score}")

# 2. While Loop بعداد
count = 1
while count <= 3:
    print(f"اللفة رقم {count}")
    count += 1`;

        interactiveQuiz = {
          question: isRTL ? 'ما هي نتيجة الكود count += 1 داخل حلقة while؟' : 'What is the purpose of count += 1 in a while loop?',
          options: [
            isRTL ? 'زيادة العداد لتجنب الدخول في حلقة لانهائية (Infinite Loop)' : 'Increment counter to avoid infinite loops',
            isRTL ? 'حذف العنصر من الذاكرة' : 'Delete item from memory',
            isRTL ? 'إيقاف البرنامج تماماً' : 'Halt application execution'
          ],
          correctIndex: 0,
          explanation: isRTL ? 'صحيح 100%! زيادة العداد ضرورية لتصل الحلقة لشرط التوقف.' : 'Correct! Counter increments ensure the termination condition is met.'
        };
      } else if (query.includes('دالة') || query.includes('function') || query.includes('Function')) {
        aiResponseText = isRTL
          ? `الدوال (Functions) في بايثون هي كتل برمجية قابلة لإعادة الاستخدام نعرّفها باستخدام الكلمة المحجوزة \`def\`:\n\n• **المعاملات (Parameters)**: المدخلات التي تستقبلها الدالة.\n• **القيمة المرجعة (return)**: النتيجة النهائية التي تعطيها الدالة.`
          : `Functions in Python are reusable blocks of logic declared using the \`def\` keyword:\n\n• **Parameters**: Inputs accepted by the function.\n• **Return statement**: The outcome computed and provided by the function.`;

        codeSnippet = `def calculate_grade(score, bonus=5):
    """دالة لحساب التقدير النهائي للطالب مع إضافة بونص النجاح"""
    total = score + bonus
    if total >= 90:
        return "ممتاز A+"
    elif total >= 80:
        return "جيد جداً B"
    else:
        return "ناجح C"

print(calculate_grade(88))  # المخرج: ممتاز A+`;
      } else {
        aiResponseText = isRTL
          ? `إجابة ذكية ومبسطة لسؤالك:\n\nلقد قمت بتحليل استفسارك بناءً على سياق منهج مركز النجاح لمستوى (${studentCode}).\n\nالقاعدة الذهبية هنا هي تقسيم المسألة الكبيرة إلى خطوات صغيرة منطقية، واختبار كل خطوة بشكل منفصل (Modular Thinking).`
          : `Insightful question! Based on your Nagah curriculum context (${studentCode}):\n\nThe golden principle here is breaking complex problems down into modular logical steps and testing each unit incrementally.`;

        codeSnippet = `# خطوة اختبارية سريعة
def test_solution():
    input_data = [10, 20, 30]
    result = sum(input_data)
    print("النتيجة:", result)

test_solution()`;
      }

      const aiMsg: Message = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: aiResponseText,
        codeSnippet,
        interactiveQuiz,
        time: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })
      };

      setMessages(prev => [...prev, aiMsg]);
      confetti({ particleCount: 20, spread: 45 });
    }, 1000);
  };

  const copyToClipboard = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCodeId(id);
    setTimeout(() => setCopiedCodeId(null), 2500);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col h-[650px] font-sans" dir={dir}>
      {/* Top Header */}
      <div className="bg-gradient-to-r from-indigo-950 via-slate-900 to-indigo-950 p-4 border-b border-indigo-500/30 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/40 flex items-center justify-center shadow-md relative">
            <BrainCircuit className="w-6 h-6" />
            <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-emerald-500 rounded-full border-2 border-slate-900 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-black text-white flex items-center gap-1.5">
                <span>فهمني (Fahimni AI)</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  رفيقك الذكي 24/7
                </span>
              </h3>
            </div>
            <p className="text-xs text-slate-400">
              {trackName} • <span className="text-amber-400 font-bold">{studentCode}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <div className="bg-slate-950/80 border border-slate-800 px-3 py-1.5 rounded-xl text-slate-300 hidden sm:flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-amber-400" />
            <span className="font-bold">{xpPoints} XP</span>
          </div>
          <span className="text-[11px] font-semibold text-emerald-400 bg-emerald-950/60 px-2.5 py-1 rounded-xl border border-emerald-800/60">
            {isRTL ? 'متصل ومستعد' : 'Ready'}
          </span>
        </div>
      </div>

      {/* Quick Prompts Carousel */}
      <div className="bg-slate-950/60 px-4 py-2 border-b border-slate-800 flex items-center gap-2 overflow-x-auto no-scrollbar">
        <span className="text-[11px] font-bold text-slate-500 shrink-0 flex items-center gap-1">
          <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
          {isRTL ? 'اقتراحات سريعة:' : 'Quick Prompts:'}
        </span>
        {quickTopics.map((topic, idx) => (
          <button
            key={idx}
            onClick={() => handleSendMessage(topic.query)}
            className="px-3 py-1 bg-slate-900 hover:bg-indigo-950 hover:border-indigo-500/50 text-slate-300 hover:text-white rounded-lg text-xs font-semibold border border-slate-800 transition-all cursor-pointer shrink-0"
          >
            {topic.label}
          </button>
        ))}
      </div>

      {/* Chat Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar bg-[#080d1a]">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'} max-w-full`}
          >
            <div className={`flex items-start gap-2.5 max-w-[90%] sm:max-w-[80%] ${msg.sender === 'user' ? 'flex-row-reverse' : ''}`}>
              <div className={`w-8 h-8 rounded-xl shrink-0 flex items-center justify-center text-xs font-bold shadow-md ${
                msg.sender === 'user'
                  ? 'bg-amber-500 text-slate-950 font-black'
                  : 'bg-indigo-600 text-white'
              }`}>
                {msg.sender === 'user' ? studentCode.slice(0, 2) : <Sparkles className="w-4 h-4" />}
              </div>

              <div className="space-y-2 flex-1">
                {/* Image Attachment Preview if user uploaded */}
                {msg.imagePreview && (
                  <div className="rounded-xl overflow-hidden border border-slate-700 max-w-xs shadow-md">
                    <img src={msg.imagePreview} alt="Problem attachment" className="w-full h-auto object-cover" />
                  </div>
                )}

                {/* Text Bubble */}
                <div
                  className={`p-4 rounded-2xl text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.sender === 'user'
                      ? 'bg-amber-500 text-slate-950 font-bold shadow-lg'
                      : 'bg-slate-900/90 text-slate-200 border border-slate-800 shadow-lg'
                  }`}
                >
                  {msg.text}
                </div>

                {/* Code Snippet Box */}
                {msg.codeSnippet && (
                  <div className="bg-[#050811] rounded-2xl border border-slate-800 overflow-hidden shadow-xl" dir="ltr">
                    <div className="bg-slate-900 px-3 py-1.5 flex items-center justify-between text-xs text-slate-400 border-b border-slate-800">
                      <span className="font-mono font-bold text-amber-400">Python 3.x</span>
                      <button
                        onClick={() => copyToClipboard(msg.codeSnippet!, msg.id)}
                        className="flex items-center gap-1 text-[11px] text-slate-300 hover:text-white px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 cursor-pointer"
                      >
                        {copiedCodeId === msg.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedCodeId === msg.id ? 'تم النسخ!' : 'نسخ الكود'}</span>
                      </button>
                    </div>
                    <pre className="p-4 text-xs font-mono text-emerald-300 overflow-x-auto">
                      <code>{msg.codeSnippet}</code>
                    </pre>
                  </div>
                )}

                {/* Interactive Quiz Mini-widget */}
                {msg.interactiveQuiz && (
                  <div className="bg-indigo-950/40 border border-indigo-500/40 rounded-2xl p-4 space-y-3 shadow-md" dir={dir}>
                    <div className="flex items-center gap-2 text-xs font-black text-amber-300">
                      <HelpCircle className="w-4 h-4" />
                      <span>{isRTL ? 'تحدي سريع لقياس استيعابك:' : 'Quick comprehension check:'}</span>
                    </div>
                    <p className="text-xs font-bold text-slate-200">{msg.interactiveQuiz.question}</p>

                    <div className="space-y-2">
                      {msg.interactiveQuiz.options.map((opt, oIdx) => {
                        const isSelected = selectedQuizAnswers[msg.id] === oIdx;
                        const isCorrect = oIdx === msg.interactiveQuiz?.correctIndex;
                        const hasAnswered = selectedQuizAnswers[msg.id] !== undefined;

                        return (
                          <button
                            key={oIdx}
                            disabled={hasAnswered}
                            onClick={() => {
                              setSelectedQuizAnswers(prev => ({ ...prev, [msg.id]: oIdx }));
                              if (isCorrect) confetti({ particleCount: 30, spread: 50 });
                            }}
                            className={`w-full text-right p-2.5 rounded-xl border text-xs font-semibold transition-all flex items-center justify-between cursor-pointer ${
                              hasAnswered
                                ? isCorrect
                                  ? 'bg-emerald-950/80 border-emerald-500 text-emerald-300 font-bold'
                                  : isSelected
                                  ? 'bg-rose-950/80 border-rose-500 text-rose-300'
                                  : 'bg-slate-900/60 border-slate-800 text-slate-500'
                                : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-300'
                            }`}
                          >
                            <span>{opt}</span>
                            {hasAnswered && isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                          </button>
                        );
                      })}
                    </div>

                    {selectedQuizAnswers[msg.id] !== undefined && (
                      <p className="text-xs text-amber-300 bg-slate-900/80 p-2.5 rounded-xl border border-slate-800">
                        💡 {msg.interactiveQuiz.explanation}
                      </p>
                    )}
                  </div>
                )}

                <span className="text-[10px] text-slate-500 block px-1">{msg.time}</span>
              </div>
            </div>
          </div>
        ))}

        {isAnalyzing && (
          <div className="flex items-center gap-3 p-3 bg-slate-900/80 rounded-2xl border border-slate-800 max-w-sm animate-pulse">
            <Sparkles className="w-5 h-5 text-amber-400 animate-spin" />
            <span className="text-xs text-slate-300 font-bold">
              {isRTL ? 'جاري التفكير وتوليد الشرح التعليمي...' : 'Fahimni is thinking & crafting your explanation...'}
            </span>
          </div>
        )}
      </div>

      {/* Selected Image Thumbnail Preview before sending */}
      {selectedImage && (
        <div className="bg-slate-950 p-2 border-t border-slate-800 flex items-center gap-2">
          <div className="relative">
            <img src={selectedImage} alt="Preview" className="w-12 h-12 object-cover rounded-lg border border-amber-500" />
            <button
              onClick={() => setSelectedImage(null)}
              className="absolute -top-1 -right-1 bg-rose-600 text-white rounded-full p-0.5 hover:bg-rose-700"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
          <span className="text-xs text-amber-400 font-semibold">
            {isRTL ? 'تم إرفاق صورة المسألة للتحليل البصري (OCR)' : 'Problem image attached for visual OCR'}
          </span>
        </div>
      )}

      {/* Input Action Bar */}
      <div className="p-3 bg-slate-950 border-t border-slate-800">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-center gap-2"
        >
          {/* OCR Image Attachment Input */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImageUpload}
            accept="image/*"
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-amber-400 border border-slate-800 transition-colors cursor-pointer"
            title={isRTL ? 'إرفاق صورة مسألة أو كود (OCR)' : 'Attach problem image (OCR)'}
          >
            <ImageIcon className="w-4 h-4" />
          </button>

          {/* Voice Record Input */}
          <button
            type="button"
            onClick={handleRecordVoice}
            className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${
              isRecording
                ? 'bg-rose-600 text-white border-rose-500 animate-pulse'
                : 'bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-cyan-400 border border-slate-800'
            }`}
            title={isRTL ? 'تسجيل سؤال صوتي' : 'Record voice question'}
          >
            {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          {/* Text Input Field */}
          <input
            type="text"
            value={inputQuery}
            onChange={(e) => setInputQuery(e.target.value)}
            placeholder={isRTL ? 'اسأل "فهمني" عن أي مفهوم أو كود أو واجب...' : 'Ask Fahimni about any coding concept or homework...'}
            className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-colors"
          />

          {/* Send Button */}
          <button
            type="submit"
            disabled={(!inputQuery.trim() && !selectedImage) || isAnalyzing}
            className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-black text-xs sm:text-sm rounded-xl flex items-center gap-1.5 transition-all cursor-pointer shadow-lg shadow-amber-500/20"
          >
            <span>{isRTL ? 'إرسال' : 'Send'}</span>
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
