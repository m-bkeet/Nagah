import React, { useState, useEffect, useRef } from 'react';
import { 
  Trophy, 
  X, 
  Star, 
  Crown, 
  Sparkles, 
  Medal, 
  AlertTriangle, 
  ShieldBan, 
  Bell, 
  CheckCircle2, 
  Play, 
  RotateCcw,
  Volume2,
  Camera
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface StudentCandidate {
  id: string;
  code: string;
  name: string;
  points: number;
  expectedRank: number;
  isBlocked: boolean;
  blockReason?: string;
  avatarUrl?: string;
}

interface PodiumCeremonyModalProps {
  isOpen: boolean;
  onClose: () => void;
  lectureName?: string;
  groupName?: string;
}

export const PodiumCeremonyModal: React.FC<PodiumCeremonyModalProps> = ({
  isOpen,
  onClose,
  lectureName = 'محاضرة المعمل الذكي وتطوير التطبيقات',
  groupName = 'جميع المجموعات (الترتيب العام للمركز)'
}) => {
  // Opens on CONFIG (الإعدادات) first
  const [step, setStep] = useState<'CONFIG' | 'PRE_CEREMONY' | 'CEREMONY'>('CONFIG');
  const [candidates, setCandidates] = useState<StudentCandidate[]>([
    { id: '1', code: 'A001', name: 'مرام محمد رمضان بخيت', points: 287, expectedRank: 1, isBlocked: false, avatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80' },
    { id: '2', code: 'A002', name: 'رفيف محمد رمضان بخيت', points: 200, expectedRank: 2, isBlocked: false, avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80' },
    { id: '3', code: 'A003', name: 'لين محمد رمضان بخيت', points: 133, expectedRank: 3, isBlocked: false, avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80' },
    { id: '4', code: 'A004', name: 'أحمد محمود العطار', points: 120, expectedRank: 4, isBlocked: true, blockReason: 'حضور متأخر جداً (تلقائي من الذكاء الاصطناعي)', avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80' },
    { id: '5', code: 'A005', name: 'نيروز محمد صلاح', points: 110, expectedRank: 5, isBlocked: false, avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80' },
    { id: '6', code: 'A006', name: 'ياسين أحمد حسين', points: 95, expectedRank: 6, isBlocked: false, avatarUrl: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150&auto=format&fit=crop&q=80' },
  ]);
  const [notificationsSent, setNotificationsSent] = useState(false);
  const [revealedRanks, setRevealedRanks] = useState<number[]>([]);
  
  // Audio reference
  const applauseAudio = useRef<HTMLAudioElement | null>(null);

  const [isTakingPhoto, setIsTakingPhoto] = useState(false);
  const [photoTaken, setPhotoTaken] = useState(false);

  const handleTakePhoto = () => {
    setIsTakingPhoto(true);
    // Simulate taking photo flash
    setTimeout(() => {
      setIsTakingPhoto(false);
      setPhotoTaken(true);
      // Simulate sending SMS/Notification
      if (typeof window !== 'undefined') {
         alert('تم التقاط الصورة التذكارية! تم إرسال إشعار للمدرب/ولي الأمر برابط الصورة لتحسينها بالذكاء الاصطناعي.');
      }
    }, 500);
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        applauseAudio.current = new Audio('https://assets.mixkit.co/sfx/preview/mixkit-audience-light-applause-354.mp3');
      } catch (e) {
        console.log('Audio init error:', e);
      }
    }
  }, []);

  // Safe sound player
  const playApplauseSound = () => {
    try {
      if (applauseAudio.current) {
        applauseAudio.current.currentTime = 0;
        const p = applauseAudio.current.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {});
        }
      }
    } catch (e) {
      console.log('Audio play error:', e);
    }
  };

  // Safe Text-To-Speech announcement
  const announceWinner = (name: string, rank: number) => {
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance();
        let rankTitle = '';
        if (rank === 3) rankTitle = 'المركز الثالث، والميدالية البرونزية، البطلة';
        if (rank === 2) rankTitle = 'المركز الثاني، والميدالية الفضية، النجمة';
        if (rank === 1) rankTitle = 'وأما المركز الأول، وبطلة الجلسة الأسطورية، صاحبة الميدالية الذهبية';
        
        utterance.text = `${rankTitle}... ${name}!`;
        utterance.lang = 'ar-EG';
        utterance.rate = 0.88;
        utterance.pitch = 1.1;
        window.speechSynthesis.speak(utterance);
      }
    } catch (e) {
      console.log('Speech error:', e);
    }
  };

  const handleSendNotifications = () => {
    setNotificationsSent(true);
  };

  const toggleBlock = (id: string) => {
    setCandidates(prev => prev.map(c => 
      c.id === id ? { ...c, isBlocked: !c.isBlocked, blockReason: !c.isBlocked ? 'حجب يدوي من المدرب' : undefined } : c
    ));
  };

  // Unblocked top candidates sorted by points
  const eligibleCandidates = [...candidates]
    .filter(c => !c.isBlocked)
    .sort((a, b) => b.points - a.points);
  
  const podiumWinners = eligibleCandidates.slice(0, 3);
  const first = podiumWinners[0];
  const second = podiumWinners[1];
  const third = podiumWinners[2];

  // Reveal a specific rank with grand animation
  const revealRank = (rankToReveal: number) => {
    if (revealedRanks.includes(rankToReveal)) return;

    setRevealedRanks(prev => [...prev, rankToReveal]);
    playApplauseSound();

    // Burst Confetti & Balloons
    try {
      if (rankToReveal === 1) {
        // Multi burst for 1st place
        confetti({ particleCount: 150, spread: 100, origin: { y: 0.4 }, zIndex: 9999 });
        setTimeout(() => confetti({ particleCount: 100, spread: 120, origin: { x: 0.2, y: 0.5 }, zIndex: 9999 }), 300);
        setTimeout(() => confetti({ particleCount: 100, spread: 120, origin: { x: 0.8, y: 0.5 }, zIndex: 9999 }), 600);
      } else {
        confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 }, zIndex: 9999 });
      }
    } catch (e) {
      console.log('Confetti error:', e);
    }

    // TTS Speech
    const winner = rankToReveal === 1 ? first : rankToReveal === 2 ? second : third;
    if (winner) {
      announceWinner(winner.name, rankToReveal);
    }
  };

  const revealNextSequence = () => {
    if (!revealedRanks.includes(3)) {
      revealRank(3);
    } else if (!revealedRanks.includes(2)) {
      revealRank(2);
    } else if (!revealedRanks.includes(1)) {
      revealRank(1);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[150] w-screen h-screen bg-slate-950 text-slate-100 flex flex-col font-sans overflow-hidden select-none" dir="rtl">
      
      {/* BACKGROUND STAGE EFFECTS */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {/* Spotlight Beams */}
        <div className="absolute -top-32 left-1/4 w-96 h-[800px] bg-gradient-to-b from-amber-500/20 via-amber-500/5 to-transparent blur-3xl transform -rotate-12 opacity-70" />
        <div className="absolute -top-32 right-1/4 w-96 h-[800px] bg-gradient-to-b from-amber-500/20 via-amber-500/5 to-transparent blur-3xl transform rotate-12 opacity-70" />
        <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-amber-500/10 rounded-full blur-[120px]" />

        {/* Floating Celebration Balloons & Stars */}
        {revealedRanks.length > 0 && (
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute bottom-10 left-[10%] text-4xl animate-bounce duration-[2500ms]">🎈</div>
            <div className="absolute bottom-20 left-[20%] text-3xl animate-pulse">✨</div>
            <div className="absolute bottom-12 right-[12%] text-4xl animate-bounce duration-[2800ms]">🎈</div>
            <div className="absolute bottom-28 right-[22%] text-3xl animate-pulse">🌟</div>
            <div className="absolute top-1/3 left-[15%] text-2xl animate-spin" style={{ animationDuration: '10s' }}>⭐</div>
            <div className="absolute top-1/4 right-[18%] text-2xl animate-spin" style={{ animationDuration: '12s' }}>⭐</div>
          </div>
        )}
      </div>

      {/* TOP HEADER BAR */}
      <div className="relative z-20 px-4 py-3 bg-slate-900/90 border-b border-slate-800 backdrop-blur-md flex items-center justify-between shrink-0 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/20 flex items-center justify-center border border-amber-500/40 shadow-md">
            <Trophy className="w-5 h-5 text-amber-400 animate-pulse" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
              <span>حفل تتويج وعرض نجوم الجلسة الأسطوري</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
                FULL SCREEN LIVE
              </span>
            </h1>
            <p className="text-xs text-slate-400">مسرح العرض المباشر وتصفيق ومؤثرات كشف الأبطال</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Navigation Tabs */}
          <div className="flex items-center bg-slate-950 p-1 rounded-2xl border border-slate-800 text-xs">
            <button
              onClick={() => setStep('CONFIG')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                step === 'CONFIG' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
              }`}
            >
              ⚙️ الإعدادات
            </button>
            <button
              onClick={() => setStep('PRE_CEREMONY')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                step === 'PRE_CEREMONY' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
              }`}
            >
              👥 المرشحون
            </button>
            <button
              onClick={() => setStep('CEREMONY')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                step === 'CEREMONY' ? 'bg-amber-500 text-slate-950 shadow-md font-black' : 'text-slate-400 hover:text-white'
              }`}
            >
              🏆 مسرح التتويج
            </button>
          </div>

          <button 
            onClick={onClose} 
            className="w-9 h-9 rounded-full bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white transition-all border border-slate-700 flex items-center justify-center cursor-pointer shadow-md"
            title="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* MAIN VIEWPORT BODY */}
      <div className="relative z-10 flex-1 overflow-hidden flex flex-col justify-between p-4 sm:p-8">

        {/* STEP 1: CONFIGURATION (Default initial view) */}
        {step === 'CONFIG' && (
          <div className="max-w-xl mx-auto my-auto space-y-6 animate-in fade-in zoom-in-95 duration-300 w-full bg-slate-900/90 border border-slate-800 p-6 sm:p-8 rounded-3xl shadow-2xl backdrop-blur-xl">
            <div className="text-center space-y-2">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-indigo-500/10 flex items-center justify-center border border-indigo-500/30 text-indigo-400 shadow-inner">
                <Star className="w-8 h-8" />
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-white">إعدادات حفل التتويج والنجوم</h2>
              <p className="text-xs sm:text-sm text-slate-400">قم بتأكيد تفاصيل الجلسة وإرسال التنبيهات التشويقية للطلاب قبل إطلاق العرض.</p>
            </div>

            <div className="bg-slate-950/80 p-4 rounded-2xl border border-slate-800 space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">اسم المحاضرة أو الجلسة:</label>
                <input type="text" value={lectureName} readOnly className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-white font-bold" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">المجموعة أو الفئة:</label>
                <input type="text" value={groupName} readOnly className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-white font-bold" />
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <button 
                onClick={handleSendNotifications}
                disabled={notificationsSent}
                className={`flex items-center justify-center gap-2 w-full py-3.5 rounded-2xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${notificationsSent ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg'}`}
              >
                {notificationsSent ? <CheckCircle2 className="w-5 h-5" /> : <Bell className="w-5 h-5" />}
                <span>{notificationsSent ? 'تم إرسال الإشعارات التشويقية بنجاح' : 'إرسال إشعارات تشويقية للطلاب (قبل العرض بـ 5 دقائق)'}</span>
              </button>

              <div className="flex gap-3">
                <button 
                  onClick={() => setStep('PRE_CEREMONY')}
                  className="flex-1 py-3 rounded-2xl text-xs sm:text-sm font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 transition-all border border-slate-700 cursor-pointer text-center"
                >
                  👥 مراجعة المرشحين
                </button>

                <button 
                  onClick={() => setStep('CEREMONY')}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl text-xs sm:text-sm font-black bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 transition-all shadow-xl cursor-pointer"
                >
                  <Trophy className="w-5 h-5" />
                  <span>دخول مسرح التتويج المباشر 🚀</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: CANDIDATES PREVIEW */}
        {step === 'PRE_CEREMONY' && (
          <div className="max-w-4xl mx-auto my-auto w-full space-y-4 animate-in fade-in zoom-in-95 duration-300 bg-slate-900/90 border border-slate-800 p-6 rounded-3xl shadow-2xl backdrop-blur-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base sm:text-lg font-black text-white">قائمة المرشحين للتتويج (مراجعة المدرب)</h3>
                <p className="text-xs text-slate-400">يمكنك حجب أي طالب به مخالفات قبل الانتقال لمسرح العرض.</p>
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1 bg-rose-500/10 text-rose-300 border border-rose-500/30 rounded-xl text-xs font-bold">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>طالب واحد محجوب تلقائياً</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[50vh] overflow-y-auto p-1">
              {candidates.map((c, idx) => (
                <div key={c.id} className={`p-3.5 rounded-2xl border transition-all ${c.isBlocked ? 'bg-rose-950/20 border-rose-500/30 opacity-70' : 'bg-slate-950/80 border-slate-800 hover:border-amber-500/40'}`}>
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-mono font-bold text-xs ${c.isBlocked ? 'bg-rose-500/20 text-rose-400' : 'bg-slate-800 text-amber-400'}`}>
                        #{idx + 1}
                      </div>
                      <div>
                        <div className="font-bold text-xs sm:text-sm text-white">{c.name}</div>
                        <div className="text-[10px] font-mono text-slate-400">{c.code} • {c.points} نقطة</div>
                      </div>
                    </div>
                    <button 
                      onClick={() => toggleBlock(c.id)}
                      className={`p-1.5 rounded-lg transition-colors cursor-pointer ${c.isBlocked ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-rose-300 hover:bg-slate-700'}`}
                      title={c.isBlocked ? 'إلغاء الحجب' : 'حجب من التتويج'}
                    >
                      <ShieldBan className="w-4 h-4" />
                    </button>
                  </div>
                  {c.isBlocked && c.blockReason && (
                    <div className="text-[10px] text-rose-300 font-bold bg-rose-500/10 p-1.5 rounded-lg border border-rose-500/20">
                      السبب: {c.blockReason}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="flex justify-center pt-3 border-t border-slate-800">
              <button 
                onClick={() => setStep('CEREMONY')}
                className="flex items-center gap-2 px-8 py-3 rounded-2xl text-xs sm:text-sm font-black bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 transition-all shadow-xl cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>الذهاب لمسرح التتويج المباشر 🚀</span>
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: GRAND CEREMONY STAGE (Full Screen + RISING PEDESTALS) */}
        {step === 'CEREMONY' && (
          <div className="relative flex-1 flex flex-col justify-between h-full w-full max-w-6xl mx-auto pt-1 overflow-hidden">
            
            {/* Top Subtitle Tag */}
            <div className="text-center shrink-0 mb-1">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs sm:text-sm font-bold shadow-lg backdrop-blur-md">
                <Sparkles className="w-4 h-4 text-amber-400 animate-spin" style={{ animationDuration: '8s' }} />
                <span>{lectureName}</span>
              </div>
            </div>

            {/* STAGE FLOOR & RISING PEDESTALS CONTAINER */}
            <div className="relative flex-1 flex items-end justify-center gap-3 sm:gap-6 lg:gap-8 w-full pb-2 min-h-0 overflow-hidden">
              
              {/* --- 3RD PLACE PEDESTAL (BRONZE - RIGHT) --- */}
              <div className={`w-1/3 max-w-[260px] flex flex-col items-center justify-end transition-all duration-1000 ease-out transform ${
                revealedRanks.includes(3) 
                  ? 'translate-y-0 opacity-100' 
                  : 'translate-y-[140%] opacity-0 pointer-events-none'
              }`}>
                {/* Winner Card Top */}
                <div className="w-full flex flex-col items-center animate-in zoom-in-90 duration-700">
                  <div className="w-12 sm:w-14 h-12 sm:h-14 rounded-full bg-[#CD7F32]/20 border-2 border-[#CD7F32] flex items-center justify-center text-[#CD7F32] mb-1.5 relative shadow-[0_0_20px_rgba(205,127,50,0.4)]">
                    <div className="absolute inset-0 rounded-full overflow-hidden flex items-center justify-center">
                      {third?.avatarUrl ? (
                        <img src={third.avatarUrl} alt={third.name} className="w-full h-full object-cover" />
                      ) : (
                        <Medal className="w-6 sm:w-7 h-6 sm:h-7 animate-bounce" />
                      )}
                    </div>
                    <div className="absolute -bottom-2 bg-[#CD7F32] text-white text-[9px] font-black px-2 py-0.5 rounded-full whitespace-nowrap shadow-md z-10">
                      المركز الثالث 🥉
                    </div>
                  </div>
                  {third && (
                    <div className="bg-[#1a120c] border border-[#CD7F32]/70 w-full rounded-t-2xl p-3 sm:p-3.5 text-center shadow-xl flex flex-col items-center justify-center relative overflow-hidden backdrop-blur-md">
                      <div className="absolute top-0 left-0 w-full h-1 bg-[#CD7F32]" />
                      <h4 className="font-black text-white text-xs sm:text-sm mb-0.5 line-clamp-1">{third.name}</h4>
                      <p className="text-[10px] text-slate-400 font-mono mb-1.5">{third.code}</p>
                      <div className="bg-slate-900/90 px-3 py-1 rounded-xl border border-slate-800">
                        <div className="text-base sm:text-lg font-black text-[#CD7F32] font-mono">{third.points}</div>
                        <div className="text-[9px] text-slate-400 font-bold">نقطة تميز</div>
                      </div>
                    </div>
                  )}
                </div>
                {/* Pedestal Stand 3 */}
                <div className="w-full bg-gradient-to-b from-[#2a1b12] to-slate-950 border-x-2 border-[#CD7F32]/50 h-10 sm:h-14 flex items-center justify-center text-[#CD7F32] font-black text-2xl sm:text-3xl font-mono shadow-inner rounded-b-lg border-t border-[#CD7F32]/30">
                  3
                </div>
              </div>

              {/* --- 1ST PLACE PEDESTAL (GOLD - CENTER - HIGHEST) --- */}
              <div className={`w-1/3 max-w-[280px] flex flex-col items-center justify-end z-20 transition-all duration-1000 ease-out transform ${
                revealedRanks.includes(1) 
                  ? 'translate-y-0 opacity-100' 
                  : 'translate-y-[140%] opacity-0 pointer-events-none'
              }`}>
                {/* Winner Card Top */}
                <div className="w-full flex flex-col items-center animate-in zoom-in-95 duration-700">
                  <div className="w-14 sm:w-16 h-14 sm:h-16 rounded-full bg-amber-500/20 border-2 sm:border-4 border-amber-400 flex items-center justify-center text-amber-400 mb-2 relative shadow-[0_0_35px_rgba(245,158,11,0.7)]">
                    <div className="absolute inset-0 rounded-full overflow-hidden flex items-center justify-center">
                      {first?.avatarUrl ? (
                        <img src={first.avatarUrl} alt={first.name} className="w-full h-full object-cover" />
                      ) : (
                        <Crown className="w-7 sm:w-9 h-7 sm:h-9 animate-bounce text-amber-400" />
                      )}
                    </div>
                    <div className="absolute -bottom-2.5 bg-gradient-to-r from-amber-600 via-amber-500 to-amber-400 text-slate-950 text-[10px] sm:text-xs font-black px-3 py-0.5 rounded-full shadow-lg whitespace-nowrap z-10">
                      بطل الجلسة الأسطوري 🏆
                    </div>
                  </div>
                  {first && (
                    <div className="bg-[#241a0b] border-2 border-amber-500/80 w-full rounded-t-2xl p-3.5 sm:p-4 text-center shadow-2xl flex flex-col items-center justify-center relative overflow-hidden backdrop-blur-md">
                      <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-500 animate-pulse" />
                      <Sparkles className="absolute top-1.5 right-1.5 text-amber-400/40 w-4 h-4 animate-spin" style={{ animationDuration: '6s' }} />
                      <h4 className="font-black text-white text-sm sm:text-base mb-0.5 line-clamp-1">{first.name}</h4>
                      <p className="text-[10px] sm:text-xs text-amber-300/80 font-mono mb-2">{first.code}</p>
                      <div className="bg-slate-950/95 w-full py-1.5 rounded-xl border border-amber-500/50 shadow-inner">
                        <div className="text-xl sm:text-2xl font-black text-amber-400 font-mono">{first.points}</div>
                        <div className="text-[10px] text-amber-300 font-bold">نقطة ذهبية أسطورية</div>
                      </div>
                    </div>
                  )}
                </div>
                {/* Pedestal Stand 1 (Highest) */}
                <div className="w-full bg-gradient-to-b from-amber-600/40 via-amber-950 to-slate-950 border-x-2 border-amber-500/60 h-24 sm:h-32 flex items-center justify-center text-amber-400 font-black text-3xl sm:text-4xl font-mono shadow-[0_0_30px_rgba(245,158,11,0.3)] rounded-b-lg border-t-2 border-amber-400 relative overflow-hidden">
                  <div className="absolute inset-0 bg-amber-500/10 animate-pulse" />
                  1
                </div>
              </div>

              {/* --- 2ND PLACE PEDESTAL (SILVER - LEFT) --- */}
              <div className={`w-1/3 max-w-[260px] flex flex-col items-center justify-end transition-all duration-1000 ease-out transform ${
                revealedRanks.includes(2) 
                  ? 'translate-y-0 opacity-100' 
                  : 'translate-y-[140%] opacity-0 pointer-events-none'
              }`}>
                {/* Winner Card Top */}
                <div className="w-full flex flex-col items-center animate-in zoom-in-90 duration-700">
                  <div className="w-12 sm:w-14 h-12 sm:h-14 rounded-full bg-slate-300/20 border-2 border-slate-300 flex items-center justify-center text-slate-300 mb-1.5 relative shadow-[0_0_20px_rgba(203,213,225,0.4)]">
                    <div className="absolute inset-0 rounded-full overflow-hidden flex items-center justify-center">
                      {second?.avatarUrl ? (
                        <img src={second.avatarUrl} alt={second.name} className="w-full h-full object-cover" />
                      ) : (
                        <Medal className="w-6 sm:w-7 h-6 sm:h-7 animate-bounce" />
                      )}
                    </div>
                    <div className="absolute -bottom-2 bg-slate-300 text-slate-950 text-[9px] font-black px-2 py-0.5 rounded-full whitespace-nowrap shadow-md z-10">
                      المركز الثاني 🥈
                    </div>
                  </div>
                  {second && (
                    <div className="bg-[#121624] border border-slate-400/70 w-full rounded-t-2xl p-3 sm:p-3.5 text-center shadow-xl flex flex-col items-center justify-center relative overflow-hidden backdrop-blur-md">
                      <div className="absolute top-0 left-0 w-full h-1 bg-slate-300" />
                      <h4 className="font-extrabold text-white text-xs sm:text-sm mb-0.5 line-clamp-1">{second.name}</h4>
                      <p className="text-[10px] text-slate-400 font-mono mb-1.5">{second.code}</p>
                      <div className="bg-slate-900/90 px-3 py-1 rounded-xl border border-slate-700">
                        <div className="text-base sm:text-lg font-black text-slate-200 font-mono">{second.points}</div>
                        <div className="text-[9px] text-slate-400 font-bold">نقطة تميز</div>
                      </div>
                    </div>
                  )}
                </div>
                {/* Pedestal Stand 2 */}
                <div className="w-full bg-gradient-to-b from-slate-800 to-slate-950 border-x-2 border-slate-600 h-16 sm:h-22 flex items-center justify-center text-slate-300 font-black text-2xl sm:text-3xl font-mono shadow-inner rounded-b-lg border-t border-slate-400">
                  2
                </div>
              </div>

            </div>

            {/* UNREVEALED PLACEHOLDER STAGE (When pedestals are hidden) */}
            {revealedRanks.length === 0 && (
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-10 text-center space-y-3">
                <div className="w-20 h-20 rounded-3xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-[0_0_40px_rgba(245,158,11,0.2)] animate-pulse">
                  <Trophy className="w-10 h-10" />
                </div>
                <h3 className="text-xl sm:text-2xl font-black text-white">مسرح التتويج جاهز كلياً 🎉</h3>
                <p className="text-xs sm:text-sm text-amber-300/80 font-bold max-w-md">
                  اضغط على زر <span className="underline">"إظهار المركز الثالث"</span> بالأسفل ليرتفع مسرح البطل من أسفل الشاشة مصحوباً بالتصفيق والألعاب النارية!
                </p>
              </div>
            )}

            {/* BOTTOM CONTROL BUTTONS (Always accessible) */}
            <div className="relative z-30 pt-3 pb-2 border-t border-slate-800/80 bg-slate-950/90 backdrop-blur-md rounded-2xl px-4 flex flex-wrap items-center justify-center gap-3 shrink-0 shadow-2xl">
              
              {/* Main Reveal Action Button */}
              {!revealedRanks.includes(1) ? (
                <button 
                  onClick={revealNextSequence}
                  className="px-8 py-3.5 rounded-2xl text-xs sm:text-base font-black bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:from-amber-300 hover:to-amber-500 text-slate-950 transition-all shadow-xl hover:scale-105 cursor-pointer flex items-center gap-2.5 animate-pulse"
                >
                  {!revealedRanks.includes(3) ? (
                    <><span>🥉</span><span>إظهار المركز الثالث (ترتفع المنصة)</span></>
                  ) : !revealedRanks.includes(2) ? (
                    <><span>🥈</span><span>إظهار المركز الثاني (ترتفع المنصة)</span></>
                  ) : (
                    <><span>🏆</span><span>إظهار بطل الجلسة الأول (ترتفع المنصة الذهبية)</span></>
                  )}
                </button>
              ) : (
                <button 
                  onClick={onClose}
                  className="px-8 py-3.5 rounded-2xl text-xs sm:text-base font-black bg-emerald-600 hover:bg-emerald-500 text-white transition-all shadow-xl cursor-pointer flex items-center gap-2.5"
                >
                  <CheckCircle2 size={20} />
                  <span>🎉 إنهاء الحفل وحفظ التتويج</span>
                </button>
              )}

              {/* Direct Buttons for specific ranks */}
              <div className="flex items-center gap-2 bg-slate-900 p-1.5 rounded-2xl border border-slate-800 text-xs">
                <button
                  onClick={() => revealRank(3)}
                  disabled={revealedRanks.includes(3)}
                  className={`px-3.5 py-2 rounded-xl font-bold transition-all cursor-pointer ${
                    revealedRanks.includes(3)
                      ? 'bg-emerald-950 text-emerald-400 opacity-60'
                      : 'bg-amber-950/60 text-amber-300 hover:bg-amber-900 border border-amber-800/50'
                  }`}
                >
                  🥉 الثالث {revealedRanks.includes(3) ? '✓' : ''}
                </button>

                <button
                  onClick={() => revealRank(2)}
                  disabled={revealedRanks.includes(2)}
                  className={`px-3.5 py-2 rounded-xl font-bold transition-all cursor-pointer ${
                    revealedRanks.includes(2)
                      ? 'bg-emerald-950 text-emerald-400 opacity-60'
                      : 'bg-slate-800 text-slate-200 hover:bg-slate-700 border border-slate-700'
                  }`}
                >
                  🥈 الثاني {revealedRanks.includes(2) ? '✓' : ''}
                </button>

                <button
                  onClick={() => revealRank(1)}
                  disabled={revealedRanks.includes(1)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                    revealedRanks.includes(1)
                      ? 'bg-emerald-950 text-emerald-400 opacity-60'
                      : 'bg-amber-500 text-slate-950 hover:bg-amber-400 font-black'
                  }`}
                >
                  🏆 الأول {revealedRanks.includes(1) ? '✓' : ''}
                </button>
              </div>

              {/* Reset Button */}
              <button 
                onClick={() => setRevealedRanks([])}
                className="px-4 py-2.5 rounded-2xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-slate-300 transition-colors border border-slate-800 flex items-center gap-2 cursor-pointer"
                title="إعادة إخفاء المنصات لبدء العرض مجدداً"
              >
                <RotateCcw size={15} className="text-amber-400" />
                <span className="hidden sm:inline">إعادة الضبط</span>
              </button>

              {/* Take Photo Button */}
              {revealedRanks.length === 3 && (
                <button
                  onClick={handleTakePhoto}
                  className="px-5 py-2.5 rounded-2xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition-all shadow-md flex items-center gap-2 cursor-pointer"
                  title="التقاط صورة تذكارية وإرسالها للمدرب وولي الأمر"
                >
                  <Camera size={16} className={photoTaken ? "text-emerald-300" : ""} />
                  <span className="hidden sm:inline">{photoTaken ? "تم التصوير ✓" : "صورة تذكارية"}</span>
                </button>
              )}
            </div>

            {/* Flash Effect */}
            {isTakingPhoto && (
              <div className="absolute inset-0 bg-white z-[200] opacity-90 animate-pulse pointer-events-none" />
            )}

          </div>
        )}

      </div>
    </div>
  );
};
