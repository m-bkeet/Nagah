import React, { useEffect, useState } from 'react';

export type UpdateRingPhase =
  | 'idle'
  | 'downloading'
  | 'verifying'
  | 'installing'
  | 'installed'
  | 'rollback'
  | 'failed';

export interface UpdateProgressInfo {
  updatePhase: UpdateRingPhase;
  downloadProgressPct: number;
  stagedVersion?: string | null;
  tooltipText?: string;
  bannerVisible?: boolean;
}

interface LogoUpdateProgressRingProps {
  children: React.ReactNode;
  size?: number;
  strokeWidth?: number;
  progressOverride?: UpdateProgressInfo | null;
  showTopBanner?: boolean;
  className?: string;
}

export function getUpdateRingVisuals(info?: UpdateProgressInfo | null) {
  const phase: UpdateRingPhase = info?.updatePhase || 'idle';
  const pct = Math.max(0, Math.min(100, Number(info?.downloadProgressPct) || 0));

  let strokeColor = 'transparent';
  if (phase === 'downloading') {
    strokeColor = pct < 45 ? '#F87171' : '#F59E0B';
  } else if (phase === 'verifying' || phase === 'installing') {
    strokeColor = '#F59E0B';
  } else if (phase === 'installed') {
    strokeColor = '#10B981';
  } else if (phase === 'failed' || phase === 'rollback') {
    strokeColor = '#EF4444';
  }

  const tooltip =
    info?.tooltipText ||
    (phase === 'downloading'
      ? `جارٍ تنزيل التحديث ${pct}%`
      : phase === 'verifying' || phase === 'installing'
      ? 'جارٍ تثبيت التحديث'
      : phase === 'installed'
      ? 'تم التحديث بنجاح'
      : phase === 'rollback'
      ? 'تم التراجع التلقائي للنسخة المستقرة'
      : phase === 'failed'
      ? 'تعذر إكمال التحديث'
      : 'الإصدار محدث');

  const isActive = phase !== 'idle';
  const displayPct = phase === 'installed' ? 100 : isActive ? Math.max(8, pct) : 0;

  return { phase, pct, displayPct, strokeColor, tooltip, isActive };
}

export const LogoUpdateProgressRing: React.FC<LogoUpdateProgressRingProps> = ({
  children,
  size = 44,
  strokeWidth = 3,
  progressOverride = null,
  showTopBanner = false,
  className = ''
}) => {
  const [liveProgress, setLiveProgress] = useState<UpdateProgressInfo | null>(progressOverride);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (progressOverride) {
      setLiveProgress(progressOverride);
      return;
    }

    const onCustomEvent = (evt: Event) => {
      const detail = (evt as CustomEvent).detail;
      if (detail && detail.updatePhase) {
        setLiveProgress(detail as UpdateProgressInfo);
      }
    };
    window.addEventListener('nagah-update-progress', onCustomEvent);

    // Poll Electron desktop companion loopback status ONLY if running inside Nagah Desktop shell
    let timer: ReturnType<typeof setInterval> | null = null;
    const bridge = (window as any).nagahLabAgent;
    if (bridge && typeof bridge.getStatus === 'function') {
      const pull = () => {
        bridge
          .getStatus()
          .then((s: any) => {
            if (s?.updateProgress) setLiveProgress(s.updateProgress);
          })
          .catch(() => {});
      };
      pull();
      timer = setInterval(pull, 4000);
    }

    return () => {
      window.removeEventListener('nagah-update-progress', onCustomEvent);
      if (timer) clearInterval(timer);
    };
  }, [progressOverride]);

  const { phase, displayPct, strokeColor, tooltip, isActive } = getUpdateRingVisuals(
    progressOverride || liveProgress
  );

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (circumference * displayPct) / 100;
  const showBanner = showTopBanner && (phase === 'downloading' || phase === 'verifying' || phase === 'installing');

  return (
    <>
      {showBanner && (
        <div
          dir="rtl"
          className="fixed top-0 inset-x-0 z-[1000] bg-gradient-to-l from-amber-500/90 via-amber-600/90 to-emerald-600/90 text-white text-[11px] font-black py-1 px-4 flex items-center justify-center gap-2 shadow-md backdrop-blur-sm"
        >
          <span className="w-2 h-2 rounded-full bg-white animate-ping" />
          <span>يوجد تحديث جارٍ تثبيته</span>
          <span className="font-mono opacity-95">({tooltip})</span>
        </div>
      )}

      <div
        className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
        style={{ width: size, height: size }}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
        title={tooltip}
        aria-label={tooltip}
      >
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="absolute inset-0 -rotate-90 pointer-events-none"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={isActive ? 'rgba(148,163,184,0.22)' : 'transparent'}
            strokeWidth={strokeWidth}
          />
          {isActive && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={strokeColor}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{ transition: 'stroke-dashoffset 0.45s ease, stroke 0.45s ease' }}
            />
          )}
        </svg>

        <div className="relative z-10 flex items-center justify-center w-full h-full">
          {children}
        </div>

        {hovered && isActive && (
          <div
            role="tooltip"
            className="absolute top-full mt-1.5 right-0 whitespace-nowrap px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[10px] font-black border border-slate-700 shadow-xl z-50 pointer-events-none"
          >
            {tooltip}
          </div>
        )}
      </div>
    </>
  );
};
