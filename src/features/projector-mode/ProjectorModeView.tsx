import React, { useState } from 'react';
import { 
  Tv, 
  Trophy, 
  Users, 
  Sparkles, 
  Flame, 
  Award, 
  Clock, 
  Maximize2, 
  Cast, 
  PenTool, 
  Radio, 
  Layers, 
  ChevronRight,
  RefreshCw,
  Zap,
  Volume2,
  Mic
} from 'lucide-react';
import { NagahCircularLogo, NagahFlatLogo } from '../../components/brand/NagahLogo';
import { DEMO_STUDENTS, DEMO_TRAINERS, DEMO_BRANCHES } from '../../core/constants/demoData';
import { SmartAudioPanel } from '../audio-amplifier/SmartAudioPanel';

export const ProjectorModeView: React.FC = () => {
  const [projectorContent, setProjectorContent] = useState<'LIVE_LECTURE' | 'LEADERBOARD' | 'BUZZER_WINNER' | 'WHEEL_CHALLENGE' | 'WHITEBOARD_PRESENTATION'>('LIVE_LECTURE');
  const [timerSeconds, setTimerSeconds] = useState(180);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [activeBranchId, setActiveBranchId] = useState('BRANCH_BADR');
  const [isAudioPanelOpen, setIsAudioPanelOpen] = useState(false);

  const currentBranch = DEMO_BRANCHES[activeBranchId] || DEMO_BRANCHES.BRANCH_BADR;

  return (
    <div className="space-y-6" dir="rtl">
      {/* Top Projector Controller Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-amber-500 text-slate-950 rounded-2xl font-black shadow-lg shadow-amber-500/20">
            <Tv className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-slate-100">
                وضع البروجيكتور والشاشات الذكية (Smart Display Tools)
              </h1>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/40">
                Live Broadcast 4K
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              عرض عالي التباين مصمم للمسرح والقاعات الكبيرة وشاشات اللمس التفاعلية بالمعامل ومكبر الصوت الذكي.
            </p>
          </div>
        </div>

        {/* Content Quick Selector & Smart Audio Button */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsAudioPanelOpen(true)}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs rounded-xl shadow-lg transition-all flex items-center gap-2 cursor-pointer"
          >
            <Mic className="w-4 h-4 animate-bounce" />
            <span>🎙️ مكبر الصوت الذكي</span>
          </button>

          {[
            { id: 'LIVE_LECTURE', label: 'المحاضرة الحية', icon: Radio },
            { id: 'LEADERBOARD', label: 'لوحة الشرف والتحديات', icon: Trophy },
            { id: 'BUZZER_WINNER', label: 'تتويج البازر', icon: Zap },
            { id: 'WHEEL_CHALLENGE', label: 'عجلة التحدي', icon: Sparkles },
            { id: 'WHITEBOARD_PRESENTATION', label: 'السبورة المعززة', icon: PenTool }
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setProjectorContent(item.id as any)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                projectorContent === item.id
                  ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/30'
                  : 'bg-slate-950 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <item.icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      <SmartAudioPanel isOpen={isAudioPanelOpen} onClose={() => setIsAudioPanelOpen(false)} />

      {/* STAGE SCREEN (Auditorium & Projector Simulator) */}
      <div className="bg-slate-950 border-4 border-slate-800 rounded-3xl p-6 sm:p-10 shadow-2xl min-h-[520px] flex flex-col justify-between relative overflow-hidden text-center">
        {/* Background glow effects */}
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />

        {/* Top Screen HUD */}
        <div className="flex items-center justify-between border-b border-slate-800/80 pb-4 relative z-10">
          <div className="flex items-center gap-3 text-right">
            <NagahCircularLogo size={44} withShadow={false} />
            <div>
              <div className="font-extrabold text-slate-100 text-sm">النجاح للتدريب والاستشارات</div>
              <div className="text-xs text-amber-400">{currentBranch.nameArabic} • معمل الحاسب المتقدم</div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-slate-900/90 px-4 py-2 rounded-xl border border-slate-800">
              <Clock className="w-4 h-4 text-amber-400 animate-spin" style={{ animationDuration: '12s' }} />
              <span className="font-mono text-sm font-bold text-slate-100">01:42:18</span>
            </div>
            <span className="px-3 py-1 bg-rose-500/20 text-rose-400 rounded-lg text-xs font-bold border border-rose-500/40 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
              ON AIR
            </span>
          </div>
        </div>

        {/* CONTENT 1: LIVE LECTURE PRESENTATION */}
        {projectorContent === 'LIVE_LECTURE' && (
          <div className="py-8 space-y-6 relative z-10 max-w-4xl mx-auto">
            <span className="px-4 py-1 bg-indigo-500/20 text-indigo-300 rounded-full text-xs font-bold border border-indigo-500/40">
              الوحدة الثالثة: بنية المعالجات الدقيقة والذاكرة
            </span>

            <h2 className="text-3xl sm:text-5xl font-black text-slate-100 tracking-wide leading-tight">
              كيف يتعامل المعالج (CPU) مع أوامر بايثون في جزء من المليار من الثانية؟
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-6 text-right">
              <div className="p-6 bg-slate-900/90 border-2 border-indigo-500/40 rounded-2xl space-y-2">
                <span className="text-xs font-bold text-indigo-400 font-mono">STEP 1: FETCH</span>
                <h3 className="font-bold text-slate-100 text-lg">جلب التعليمة</h3>
                <p className="text-xs text-slate-400 leading-relaxed">قراءة الكود البرمجي من ذاكرة الكاش ونقله إلى مسجل التعليمات.</p>
              </div>

              <div className="p-6 bg-slate-900/90 border-2 border-amber-500/40 rounded-2xl space-y-2">
                <span className="text-xs font-bold text-amber-400 font-mono">STEP 2: DECODE</span>
                <h3 className="font-bold text-slate-100 text-lg">فك الشفرة</h3>
                <p className="text-xs text-slate-400 leading-relaxed">ترجمة الأمر إلى إشارات كهربائية تفهمها بوابات وحدة الحساب والمنطق ALU.</p>
              </div>

              <div className="p-6 bg-slate-900/90 border-2 border-emerald-500/40 rounded-2xl space-y-2">
                <span className="text-xs font-bold text-emerald-400 font-mono">STEP 3: EXECUTE</span>
                <h3 className="font-bold text-slate-100 text-lg">التنفيذ الفوري</h3>
                <p className="text-xs text-slate-400 leading-relaxed">إجراء العملية وحفظ النتيجة في الذاكرة أو عرضها على الشاشة.</p>
              </div>
            </div>
          </div>
        )}

        {/* CONTENT 2: LEADERBOARD ARENA */}
        {projectorContent === 'LEADERBOARD' && (
          <div className="py-6 space-y-6 relative z-10 max-w-3xl mx-auto">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 p-2 bg-amber-500/20 text-amber-300 rounded-2xl px-4 border border-amber-500/40">
                <Trophy className="w-5 h-5 text-amber-400" />
                <span className="font-bold text-sm">لوحة شرف الأبطال — تحدي المعمل اليوم</span>
              </div>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-100">
                أبطال السرعة والدقة البرمجية
              </h2>
            </div>

            <div className="space-y-3">
              {DEMO_STUDENTS.slice(0, 4).map((student, idx) => (
                <div
                  key={student.id}
                  className={`p-4 rounded-2xl border flex items-center justify-between text-right ${
                    idx === 0
                      ? 'bg-gradient-to-r from-amber-950/60 to-slate-900 border-amber-500 shadow-xl shadow-amber-500/10'
                      : 'bg-slate-900/90 border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <span className={`w-9 h-9 rounded-xl flex items-center justify-center font-black text-base ${
                      idx === 0 ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                    }`}>
                      #{idx + 1}
                    </span>
                    <img
                      src={student.avatarUrl}
                      alt={student.nameArabic}
                      className="w-12 h-12 rounded-xl object-cover border-2 border-slate-700"
                    />
                    <div>
                      <span className="font-bold text-slate-100 text-base block">{student.nameArabic}</span>
                      <span className="text-xs text-slate-400">{student.groupNameArabic}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-6">
                    <div className="text-left">
                      <span className="text-xs text-slate-400 block">نقاط XP</span>
                      <span className="text-base font-bold text-amber-400 font-mono">{student.xpPoints}</span>
                    </div>
                    <div className="text-left">
                      <span className="text-xs text-slate-400 block">العملات</span>
                      <span className="text-base font-bold text-sky-400 font-mono">{student.coinsCount} 🪙</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CONTENT 3: BUZZER WINNER CEREMONY */}
        {projectorContent === 'BUZZER_WINNER' && (
          <div className="py-8 space-y-6 relative z-10 max-w-2xl mx-auto animate-pulse">
            <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 flex items-center justify-center text-4xl font-black mx-auto shadow-2xl shadow-amber-500/30">
              ⚡
            </div>

            <div className="space-y-2">
              <span className="text-sm font-bold text-amber-400 uppercase tracking-wider">
                ★ أسرع إجابة معملية موثقة ★
              </span>
              <h2 className="text-3xl sm:text-5xl font-black text-slate-100">
                محمد أحمد فتحي
              </h2>
              <p className="text-lg text-slate-300">جهاز الطالب رقم (01) • معمل مدينة بدر</p>
            </div>

            <div className="p-6 bg-slate-900/90 rounded-2xl border-2 border-amber-500/50 inline-flex items-center gap-8">
              <div>
                <span className="text-xs text-slate-400 block">زمن الاستجابة</span>
                <span className="text-2xl font-bold text-emerald-400 font-mono">+0.38 ثانية</span>
              </div>
              <div className="border-r border-slate-700 pr-8">
                <span className="text-xs text-slate-400 block">المكافأة المكتسبة</span>
                <span className="text-2xl font-bold text-amber-400 font-mono">+50 XP & 20 🪙</span>
              </div>
            </div>
          </div>
        )}

        {/* CONTENT 4: WHEEL CHALLENGE */}
        {projectorContent === 'WHEEL_CHALLENGE' && (
          <div className="py-8 space-y-6 relative z-10 max-w-xl mx-auto">
            <div className="w-32 h-32 rounded-full border-8 border-dashed border-amber-500 flex items-center justify-center text-3xl font-black text-amber-400 mx-auto animate-spin" style={{ animationDuration: '6s' }}>
              🎯
            </div>
            <div>
              <h2 className="text-2xl sm:text-4xl font-bold text-slate-100">عجلة التحدي العشوائي</h2>
              <p className="text-sm text-slate-400 mt-1">اختيار طالب عشوائي للإجابة وتطبيق التجربة على الشاشة التفاعلية</p>
            </div>
            <div className="p-4 bg-slate-900 rounded-2xl border border-slate-800 text-sm font-bold text-amber-300">
              الدور القادم على: المتدرب (سيف الدين محمود) — جهاز 06
            </div>
          </div>
        )}

        {/* CONTENT 5: WHITEBOARD */}
        {projectorContent === 'WHITEBOARD_PRESENTATION' && (
          <div className="py-8 space-y-6 relative z-10 max-w-3xl mx-auto">
            <div className="p-8 bg-slate-900 rounded-3xl border-2 border-indigo-500/40 text-right space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <span className="text-xs font-bold text-indigo-400 font-mono">INTERACTIVE CANVAS BROADCAST</span>
                <span className="text-xs text-slate-400">ليزر الشرح الذكي نشط ✓</span>
              </div>
              <h3 className="text-xl font-bold text-slate-100">مخطط الدالة البرمجية والمصفوفات (Arrays Memory Mapping):</h3>
              <p className="text-sm text-slate-300 font-mono bg-slate-950 p-4 rounded-xl border border-slate-800 leading-relaxed text-left" dir="ltr">
                def calculate_score(points, multiplier=1.5):<br/>
                &nbsp;&nbsp;&nbsp;&nbsp;return points * multiplier<br/>
                # Memory address: 0x7FFF5FBFF4A0
              </p>
            </div>
          </div>
        )}

        {/* Bottom Screen Bar */}
        <div className="border-t border-slate-800/80 pt-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 relative z-10">
          <span>نظام التشغيل التعليمي الذكي — Nagah Training Center OS</span>
          <span className="font-mono text-slate-400">Edge Gateway: 192.168.10.1 (Secure Isolated LAN)</span>
        </div>
      </div>
    </div>
  );
};
