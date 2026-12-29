import React, { useEffect, useState } from 'react';

export type UpdateRingPhase =
  | 'idle'
  | 'available'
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

export function getUpdateRingColorByPct(pct: number): string {
  if (pct < 20) return '#EF4444'; // Red early (<20%)
  if (pct < 55) return '#F59E0B'; // Amber / Yellow (20% - 54%)
  if (pct < 85) return '#0EA5E9'; // Sky Blue (55% - 84%)
  return '#10B981';               // Emerald Complete (85% - 100%)
}

export function getUpdateRingVisuals(info?: UpdateProgressInfo | null) {
  const phase: UpdateRingPhase = info?.updatePhase || 'idle';
  const rawPct = Number(
    info?.downloadProgressPct ?? (info as any)?.progressPercent ?? 0
  );
  const pct = Math.max(0, Math.min(100, Math.round(Number.isFinite(rawPct) ? rawPct : 0)));

  let strokeColor = 'transparent';
  if (phase === 'verifying') {
    strokeColor = '#EF4444';
  } else if (phase === 'available') {
    strokeColor = '#F59E0B';
  } else if (phase === 'downloading') {
    strokeColor = getUpdateRingColorByPct(pct);
  } else if (phase === 'installing') {
    strokeColor = '#10B981';
  } else if (phase === 'installed') {
    strokeColor = '#10B981';
  } else if (phase === 'failed' || phase === 'rollback') {
    strokeColor = '#EF4444';
  }

  const tooltip =
    info?.tooltipText ||
    (phase === 'available'
      ? 'يتوفر تحديث جديد جاهز للتحميل'
      : phase === 'downloading'
      ? `جارٍ تنزيل التحديث ${pct}%`
      : phase === 'verifying'
      ? 'جارٍ التحقق من سلامة التحديث'
      : phase === 'installing'
      ? 'جارٍ تثبيت التحديث'
      : phase === 'installed'
      ? 'تم التحديث بنجاح'
      : phase === 'rollback'
      ? 'تم التراجع التلقائي للنسخة المستقرة'
      : phase === 'failed'
      ? 'تعذر إكمال التحديث'
      : 'الإصدار محدث');

  const isActive = phase !== 'idle';
  const displayPct =
    phase === 'installed'
      ? 100
      : phase === 'available'
      ? 22
      : isActive
      ? Math.max(8, pct)
      : 0;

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

    // Receive live differential update progress forwarded from parent Electron shell (Nagah Lab / Nagah TR iframe)
    const onParentMessage = (evt: MessageEvent) => {
      const msg = evt?.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.source === 'nagah-desktop-update' && msg.type === 'nagah-update-progress' && msg.progress?.updatePhase) {
        setLiveProgress(msg.progress as UpdateProgressInfo);
      }
    };
    window.addEventListener('message', onParentMessage);

    // Subscribe to Electron Desktop app live update progress (delta/blockmap auto-updater)
    let unsubDesktop: (() => void) | null = null;
    const desktopBridge = (window as any).nagahDesktop;
    if (desktopBridge) {
      if (typeof desktopBridge.onUpdateProgress === 'function') {
        try {
          unsubDesktop = desktopBridge.onUpdateProgress((p: any) => {
            if (p && p.updatePhase) {
              setLiveProgress(p as UpdateProgressInfo);
            }
          });
        } catch {}
      }
      if (typeof desktopBridge.getReleaseStatus === 'function') {
        desktopBridge
          .getReleaseStatus()
          .then((s: any) => {
            if (s?.updateProgress?.updatePhase) {
              setLiveProgress(s.updateProgress as UpdateProgressInfo);
            } else if (s?.updatePhase) {
              setLiveProgress(s as UpdateProgressInfo);
            }
          })
          .catch(() => {});
      }
    }

    // Subscribe & poll Electron lab/trainer companion agent live differential update status
    let unsubLabAgent: (() => void) | null = null;
    let timer: ReturnType<typeof setInterval> | null = null;
    const bridge = (window as any).nagahLabAgent;
    if (bridge) {
      if (typeof bridge.onUpdateProgress === 'function') {
        try {
          unsubLabAgent = bridge.onUpdateProgress((p: any) => {
            if (p && p.updatePhase) setLiveProgress(p as UpdateProgressInfo);
          });
        } catch {}
      }
      if (typeof bridge.getUpdateProgress === 'function') {
        bridge
          .getUpdateProgress()
          .then((p: any) => {
            if (p?.updatePhase) setLiveProgress(p as UpdateProgressInfo);
          })
          .catch(() => {});
      }
      if (typeof bridge.getStatus === 'function') {
        const pull = () => {
          bridge
            .getStatus()
            .then((s: any) => {
              if (s?.updateProgress) setLiveProgress(s.updateProgress);
            })
            .catch(() => {});
        };
        pull();
        timer = setInterval(pull, 3000);
      }
    }

    return () => {
      window.removeEventListener('nagah-update-progress', onCustomEvent);
      window.removeEventListener('message', onParentMessage);
      try { unsubDesktop?.(); } catch {}
      try { unsubLabAgent?.(); } catch {}
      if (timer) clearInterval(timer);
    };
  }, [progressOverride]);

  useEffect(() => {
    if (progressOverride) return;
    if (liveProgress?.updatePhase === 'installed') {
      const resetTimer = setTimeout(() => {
        setLiveProgress({ updatePhase: 'idle', downloadProgressPct: 0 });
      }, 3500);
      return () => clearTimeout(resetTimer);
    }
  }, [liveProgress?.updatePhase, progressOverride]);

  const { phase, pct, displayPct, strokeColor, tooltip, isActive } = getUpdateRingVisuals(
    progressOverride || liveProgress
  );

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (circumference * displayPct) / 100;
  const isUpdatingNow = phase === 'downloading' || phase === 'verifying' || phase === 'installing';
  const showBanner = showTopBanner && isUpdatingNow;

  return (
    <>
      {showBanner && (
        <div
          dir="rtl"
          className="fixed top-0 inset-x-0 z-[1000] bg-gradient-to-l from-amber-500/95 via-amber-600/95 to-emerald-600/95 text-white text-xs font-black py-1.5 px-4 flex flex-col items-center justify-center gap-1 shadow-lg backdrop-blur-sm"
        >
          <div className="flex items-center justify-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full border-2 border-white border-t-transparent animate-spin motion-reduce:animate-none shrink-0" />
            <span>جاري تحديث التطبيق تلقائياً</span>
            <span className="font-mono tabular-nums bg-black/20 px-2 py-0.5 rounded-full text-[11px]">{tooltip}</span>
          </div>
          <div className="w-full max-w-md h-1.5 rounded-full bg-white/25 overflow-hidden">
            <div
              className="h-full bg-white rounded-full transition-all duration-300"
              style={{ width: `${Math.max(6, displayPct)}%` }}
            />
          </div>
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
            stroke={isActive ? 'rgba(148,163,184,0.28)' : 'transparent'}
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
              style={{ transition: 'stroke-dashoffset 0.35s ease, stroke 0.35s ease' }}
            />
          )}
        </svg>

        {isUpdatingNow && (
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            className="absolute inset-0 pointer-events-none animate-spin motion-reduce:animate-none"
            style={{ animationDuration: '1.25s' }}
          >
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={strokeColor}
              strokeOpacity={0.95}
              strokeWidth={Math.max(2, strokeWidth - 0.3)}
              strokeLinecap="round"
              strokeDasharray={`${Math.max(10, circumference * 0.24)} ${circumference}`}
            />
          </svg>
        )}

        <div className="relative z-10 flex items-center justify-center w-full h-full">
          {children}
        </div>

        {(isUpdatingNow || phase === 'installed') && (
          <span
            className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 z-20 px-1.5 py-[1px] rounded-full text-white font-mono text-[9px] font-black leading-tight shadow border border-white pointer-events-none transition-colors duration-300"
            style={{ backgroundColor: strokeColor }}
          >
            {phase === 'installed' ? '✓ محدّث' : phase === 'downloading' ? `${pct}%` : 'تحديث'}
          </span>
        )}

        {hovered && isActive && (
          <div
            role="tooltip"
            className="absolute top-full mt-2 right-0 whitespace-nowrap px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[10px] font-black border border-slate-700 shadow-xl z-50 pointer-events-none"
          >
            {tooltip}
          </div>
        )}
      </div>
    </>
  );
};
