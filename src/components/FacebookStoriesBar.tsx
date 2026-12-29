import React from 'react';
import { Plus, Sparkles, Trophy, Headphones, Building2, Flame } from 'lucide-react';

interface FacebookStoriesBarProps {
  onSelectStory?: (storyId: string) => void;
  onAddStory?: () => void;
}

export const FacebookStoriesBar: React.FC<FacebookStoriesBarProps> = ({
  onSelectStory,
  onAddStory,
}) => {
  const stories = [
    {
      id: 'story-1',
      author: 'أحمد حسام',
      tag: 'نجم الأسبوع ⭐',
      bgGradient: 'from-amber-600/80 via-amber-900/90 to-slate-950',
      avatarChar: 'أ',
      avatarBorder: 'border-amber-400',
      icon: Trophy,
      subtitle: '2,250 نقطة (Python AI)'
    },
    {
      id: 'story-2',
      author: 'حنين علي',
      tag: 'تكريم وتميز 🏆',
      bgGradient: 'from-blue-600/80 via-indigo-950 to-slate-950',
      avatarChar: 'ح',
      avatarBorder: 'border-blue-400',
      icon: Sparkles,
      subtitle: 'المركز الأول ICT5'
    },
    {
      id: 'story-3',
      author: 'معمل اللغات',
      tag: 'بث مباشر 🎧',
      bgGradient: 'from-emerald-600/80 via-teal-950 to-slate-950',
      avatarChar: '🎧',
      avatarBorder: 'border-emerald-400',
      icon: Headphones,
      subtitle: 'محاضرة تفاعلية نشطة'
    },
    {
      id: 'story-4',
      author: 'فرع مدينة بدر',
      tag: 'استلام شهادات 📜',
      bgGradient: 'from-purple-600/80 via-purple-950 to-slate-950',
      avatarChar: 'ب',
      avatarBorder: 'border-purple-400',
      icon: Building2,
      subtitle: 'تخريج دفعة الروبوت'
    },
    {
      id: 'story-5',
      author: 'تحدي البرمجة',
      tag: 'مسابقة نشطة 🔥',
      bgGradient: 'from-rose-600/80 via-rose-950 to-slate-950',
      avatarChar: '🤖',
      avatarBorder: 'border-rose-400',
      icon: Flame,
      subtitle: 'المنافسة الكبرى غداً'
    },
  ];

  return (
    <div className="w-full overflow-x-auto no-scrollbar py-1" dir="rtl">
      <div className="flex items-center gap-2.5 min-w-max px-1">
        {/* Create Story Card (Facebook Style) */}
        <div
          onClick={onAddStory}
          className="relative w-28 h-44 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between overflow-hidden shadow-md cursor-pointer group shrink-0 active:scale-95 transition-transform"
        >
          {/* Top Half / Avatar Preview */}
          <div className="h-28 bg-gradient-to-b from-indigo-950 via-slate-900 to-slate-900 flex items-center justify-center relative">
            <div className="w-12 h-12 rounded-full bg-slate-800 border-2 border-slate-700 flex items-center justify-center text-amber-400 font-black text-base shadow-sm">
              👑
            </div>
          </div>
          
          {/* Plus Badge */}
          <div className="absolute top-24 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-blue-600 border-3 border-slate-900 flex items-center justify-center text-white shadow-md group-hover:bg-blue-500 transition-colors">
            <Plus className="w-4 h-4 stroke-[3]" />
          </div>

          {/* Bottom Label */}
          <div className="p-2 text-center bg-slate-900 pt-3">
            <span className="text-[11px] font-black text-slate-100 block leading-tight">
              إضافة إنجاز
            </span>
            <span className="text-[9px] text-blue-400 font-bold">
              قصة جديدة
            </span>
          </div>
        </div>

        {/* Stories List */}
        {stories.map((s) => {
          const Icon = s.icon;
          return (
            <div
              key={s.id}
              onClick={() => onSelectStory?.(s.id)}
              className={`relative w-28 h-44 rounded-2xl bg-gradient-to-b ${s.bgGradient} border border-white/10 p-2.5 flex flex-col justify-between overflow-hidden shadow-md cursor-pointer shrink-0 active:scale-95 transition-transform`}
            >
              {/* Top Avatar with active ring */}
              <div className="flex items-center justify-between">
                <div className={`w-8 h-8 rounded-full bg-slate-900/90 border-2 ${s.avatarBorder} flex items-center justify-center text-xs font-black text-white shadow-sm`}>
                  {s.avatarChar}
                </div>
                <div className="p-1 rounded-lg bg-black/40 backdrop-blur-xs text-white">
                  <Icon className="w-3 h-3 text-amber-300" />
                </div>
              </div>

              {/* Bottom Story Text */}
              <div className="space-y-0.5 z-10">
                <span className="text-[9px] font-bold text-amber-300 bg-black/40 px-1.5 py-0.5 rounded-full inline-block backdrop-blur-xs">
                  {s.tag}
                </span>
                <h4 className="text-xs font-black text-white line-clamp-1 drop-shadow-xs">
                  {s.author}
                </h4>
                <p className="text-[9px] text-slate-300 line-clamp-1">
                  {s.subtitle}
                </p>
              </div>

              {/* Subtle background glow */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20 pointer-events-none" />
            </div>
          );
        })}
      </div>
    </div>
  );
};
