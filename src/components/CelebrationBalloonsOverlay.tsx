import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';

interface BalloonItem {
  id: string;
  x: number;
  color: string;
  size: number;
  duration: number;
  delay: number;
  emoji: string;
}

interface CelebrationBalloonsOverlayProps {
  isActive: boolean;
  title?: string;
  subtitle?: string;
  pointsBadge?: string;
  durationMs?: number;
  onComplete?: () => void;
}

const BALLOON_COLORS = [
  'from-rose-500 to-pink-600',
  'from-amber-400 to-yellow-500',
  'from-emerald-400 to-green-600',
  'from-cyan-400 to-blue-600',
  'from-purple-500 to-indigo-600',
  'from-orange-400 to-amber-600'
];

const FUN_EMOJIS = ['🎈', '🎉', '⭐', '🏆', '👑', '✨', '👏', '🚀'];

export const CelebrationBalloonsOverlay: React.FC<CelebrationBalloonsOverlayProps> = ({
  isActive,
  title,
  subtitle,
  pointsBadge,
  durationMs = 5000,
  onComplete
}) => {
  const [balloons, setBalloons] = useState<BalloonItem[]>([]);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const dismissNow = () => {
    setBalloons([]);
    onCompleteRef.current?.();
  };

  useEffect(() => {
    if (!isActive) {
      setBalloons([]);
      return;
    }

    const items: BalloonItem[] = Array.from({ length: 20 }).map((_, i) => ({
      id: 'bal-' + i + '-' + Math.random(),
      x: Math.random() * 92 + 4,
      color: BALLOON_COLORS[i % BALLOON_COLORS.length],
      size: Math.random() * 24 + 34,
      duration: Math.random() * 1.8 + 2.2,
      delay: Math.random() * 0.6,
      emoji: FUN_EMOJIS[i % FUN_EMOJIS.length]
    }));

    setBalloons(items);

    const safeDuration = Math.max(3500, Math.min(10000, Number(durationMs) || 5000));
    const timer = window.setTimeout(() => {
      setBalloons([]);
      onCompleteRef.current?.();
    }, safeDuration);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        setBalloons([]);
        onCompleteRef.current?.();
      }
    };
    window.addEventListener('keydown', onKey);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [isActive, durationMs]);

  if (!isActive && balloons.length === 0) return null;

  return (
    <div
      aria-label="إشعار النقاط"
      className="fixed inset-0 pointer-events-none z-[9999] overflow-hidden flex flex-col items-start sm:items-center justify-start pt-4 px-3"
    >
      {/* Floating Balloons */}
      <AnimatePresence>
        {balloons.map((b) => (
          <motion.div
            key={b.id}
            initial={{ y: '110vh', opacity: 0, x: `${b.x}vw`, scale: 0.5 }}
            animate={{
              y: '-20vh',
              opacity: [0, 1, 1, 0.8, 0],
              scale: [0.5, 1.1, 1, 1],
              rotate: [0, (Math.random() - 0.5) * 40]
            }}
            transition={{
              duration: b.duration,
              delay: b.delay,
              ease: 'easeOut'
            }}
            className="absolute bottom-0 flex flex-col items-center pointer-events-none"
            style={{ left: 0 }}
          >
            <div
              className={`rounded-full bg-gradient-to-tr ${b.color} shadow-lg shadow-amber-500/20 flex items-center justify-center text-white font-black border-2 border-white/60`}
              style={{ width: b.size, height: b.size * 1.2, borderRadius: '50% 50% 50% 50% / 40% 40% 60% 60%' }}
            >
              <span className="text-base select-none drop-shadow">{b.emoji}</span>
            </div>
            <div className="w-0.5 h-8 bg-white/40 -mt-0.5" />
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Item 9: small lightweight bright stars toast — not a large black blocking modal */}
      {isActive && (title || pointsBadge) && (
        <motion.div
          initial={{ scale: 0.85, opacity: 0, y: -16 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: -12 }}
          transition={{ type: 'spring', damping: 18 }}
          onClick={(e) => {
            e.stopPropagation();
            dismissNow();
          }}
          className="bg-amber-50/98 border-2 border-amber-400 px-3.5 py-2 rounded-2xl shadow-lg max-w-[92vw] sm:max-w-md relative z-10 pointer-events-auto flex items-center gap-2.5 text-slate-900 cursor-pointer"
          dir="rtl"
        >
          <span className="text-xl leading-none shrink-0">⭐</span>
          <div className="min-w-0 flex-1 text-right">
            {pointsBadge && (
              <span className="inline-block px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 font-black text-[11px] shadow-xs">
                {pointsBadge}
              </span>
            )}
            {title && <div className="text-xs sm:text-sm font-black text-slate-900 leading-snug">{title}</div>}
            {subtitle && <div className="text-[10px] sm:text-[11px] text-amber-800 font-bold line-clamp-2">{subtitle}</div>}
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              dismissNow();
            }}
            aria-label="إغلاق"
            title="إغلاق"
            className="w-6 h-6 rounded-full bg-white hover:bg-rose-100 text-slate-700 hover:text-rose-700 flex items-center justify-center cursor-pointer border border-amber-200 shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </motion.div>
      )}
    </div>
  );
};
