import React, { useState } from 'react';
import { 
  Bot, 
  BookOpen, 
  FileText, 
  Sparkles, 
  ShieldAlert, 
  Lock, 
  CheckCircle2, 
  Layers, 
  HelpCircle, 
  Cpu
} from 'lucide-react';
import { Card, SectionHeader, Badge, Tabs } from '../../core/design-system';

export const AiWorkspaceBoundaryView: React.FC = () => {
  const [activeTab, setActiveTab] = useState('book-compiler');

  return (
    <div className="space-y-6">
      <SectionHeader
        title="الذكاء الاصطناعي ومساعد المدرب (AI Workspace & Boundaries)"
        subtitle="المواصفات المعمارية لخدمات الذكاء الاصطناعي — تشغيل حصري عبر الخادم (Backend-Only) ومترجم الكتب إلى شرائح تفاعلية"
        badgeText="Backend Isolated"
        badgeVariant="accent"
      />

      <Tabs
        items={[
          { id: 'book-compiler', label: 'تحويل صفحات الكتب لشرائح (Digital Book Compiler)' },
          { id: 'question-gen', label: 'توليد الأسئلة التفاعلية (AI Question Generator)' },
          { id: 'code-review', label: 'مساعد مراجعة الأكواد (Code Review Copilot)' },
          { id: 'security', label: 'ضوابط الأمان ومفاتيح API (Security Boundaries)' },
        ]}
        activeId={activeTab}
        onChange={setActiveTab}
      />

      {activeTab === 'book-compiler' && (
        <Card variant="highlight" className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-amber-500 text-slate-950 font-black">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">مترجم صفحات الكتب إلى شرائح تفاعلية (Book Page to Interactive Slide)</h3>
              <p className="text-xs text-amber-300">تحليل محتوى صفحات الـ PDF واستخراج العناوين والمفاهيم والتمارين لتوزيعها تلقائيًا على الشاشة</p>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3 text-xs sm:text-sm text-slate-300 leading-relaxed">
            <div className="text-xs font-bold text-indigo-400 font-mono">FLOW SPECIFICATION:</div>
            <p>
              1. <strong>رفع صفحة الكتاب أو مستند الدرس:</strong> يرفع المدرب صفحة من منهج الحاسب (PDF أو صورة عالية الجودة).
            </p>
            <p>
              2. <strong>الاستخلاص الدلالي الذكي:</strong> يستخرج نموذج Gemini المفاهيم الأساسية، التعاريف، الكود البرمجي، والأنشطة المقترحة.
            </p>
            <p>
              3. <strong>التقسيم للشاشة (Slide Split):</strong> إذا كانت الصفحة طويلة، تُقسّم تلقائيًا إلى شريحتين متناسقتين (Slide A / Slide B).
            </p>
            <p>
              4. <strong>اعتماد وتحرير المدرب:</strong> لا يتم العرض مباشرة للطلاب إلا بعد مراجعة المدرب وتعديل الشريحة أو اعتمادها.
            </p>
          </div>
        </Card>
      )}

      {activeTab === 'question-gen' && (
        <Card className="space-y-4">
          <h3 className="text-base font-bold text-white">محرك توليد الأسئلة التنافسية (AI Quiz Generator)</h3>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            توليد أسئلة اختيار من متعدد وتحديات برمجية موقوتة متوافقة مع محرك Kahoot-like المدمج.
          </p>

          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-300 space-y-2">
            <div className="text-emerald-400 font-bold">// Schema Output Signature:</div>
            <div>
              {`{
  "questionArabic": "ما هي الدالة المستخدمة لطباعة النصوص في بايثون؟",
  "type": "MULTIPLE_CHOICE",
  "options": [
    { "text": "print()", "isCorrect": true },
    { "text": "echo()", "isCorrect": false },
    { "text": "display()", "isCorrect": false }
  ],
  "timeLimitSeconds": 20,
  "basePoints": 10
}`}
            </div>
          </div>
        </Card>
      )}

      {activeTab === 'code-review' && (
        <Card className="space-y-4">
          <h3 className="text-base font-bold text-white">مساعد تقييم النشاط العملي (AI Code Assessment Copilot)</h3>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            يحلل الكود المسلّم من قبل الطالب، ويوفر توصية للمدرب بالأخطاء واقتراح التقييم دون فرض قرار نهائي آلي.
          </p>
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-400">
            • مبدأ السيادة للمدرب: القرار النهائي للدرجات ومنح الأوسمة يبقى دائمًا بيد المدرب.
          </div>
        </Card>
      )}

      {activeTab === 'security' && (
        <Card className="space-y-4">
          <div className="flex items-center gap-2 text-rose-400 font-bold text-sm">
            <Lock className="w-5 h-5" />
            <span>قواعد أمان مفاتيح الذكاء الاصطناعي (Strict AI Security Rules)</span>
          </div>

          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs text-slate-300 leading-relaxed">
            <p>• <strong>حظر الواجهة الأمامية:</strong> لا يتم تضمين <code>GEMINI_API_KEY</code> في أي ملف من ملفات الواجهة الأمامية أو المتصفح.</p>
            <p>• <strong>التوجيه عبر مسارات الخادم:</strong> كل استدعاء يمر عبر <code>/api/ai/*</code> مع التحقق من جلسة المدرب والصلاحيات.</p>
            <p>• <strong>مراقبة الحصص (Rate Limiting):</strong> تتبع استخدام الـ Tokens وتحديد سقف لكل جلسة لمنع الاستهلاك غير المنضبط.</p>
          </div>
        </Card>
      )}
    </div>
  );
};
