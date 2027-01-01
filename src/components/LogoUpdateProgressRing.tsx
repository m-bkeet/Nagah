import React, { useEffect, useState } from 'react';

export type UpdateRingPhase =
  | 'idle'
  | 'available'
  | 'downloading'
  | 'verifying'
  | 'ready_to_install'
  | 'installing'
  | 'installed'
  | 'rollback'
  | 'failed';

export interface UpdateProgressInfo {
  updatePhase: UpdateRingPhase;
  downloadProgressPct: number;
  stagedVersion?: string | null;
  tooltipText?: string;
}

interface LogoUpdateProgressRingProps {
  children: React.ReactNode;
  size?: number;
  strokeWidth?: number;
  progressOverride?: UpdateProgressInfo | null;
  sideLabelMode?: 'beside' | 'hidden';
  className?: string;
}

// 6 clear discrete stage thresholds around the logo: 20%, 40%, 60%, 70%, 80%, 100%
const DISCRETE_SECTORS: Array<{ threshold: number; color: string }> = [
  { threshold: 0, color: '#EF4444' },   // 1..20%: Red
  { threshold: 20, color: '#F97316' },  // 21..40%: Orange
  { threshold: 40, color: '#EAB308' },  // 41..60%: Yellow/Amber
  { threshold: 60, color: '#0EA5E9' },  // 61..70%: Sky Blue
  { threshold: 70, color: '#6366F1' },  // 71..80%: Indigo
  { threshold: 80, color: '#10B981' }   // 81..100%: Emerald
];

export function getUpdateRingColorByPct(pct: number): string {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(pct) ? pct : 0));
  if (clamped <= 20) return '#EF4444';
  if (clamped <= 40) return '#F97316';
  if (clamped <= 60) return '#EAB308';
  if (clamped <= 70) return '#0EA5E9';
  if (clamped <= 80) return '#6366F1';
  return '#10B981';
}

function getActiveSectorCount(phase: UpdateRingPhase, pct: number): number {
  if (phase === 'idle') return 0;
  if (phase === 'ready_to_install' || phase === 'installing' || phase === 'installed') return 6;
  if (phase === 'available') return 1;
  if (phase === 'verifying') return 1;
  if (phase === 'failed' || phase === 'rollback') return 6;
  if (pct <= 20) return 1;
  if (pct <= 40) return 2;
  if (pct <= 60) return 3;
  if (pct <= 70) return 4;
  if (pct <= 80) return 5;
  return 6;
}

function toSingleLine(text?: string): string {
  return String(text || '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function getUpdateRingVisuals(info?: UpdateProgressInfo | null) {
  const phase: UpdateRingPhase = info?.updatePhase || 'idle';
  const rawPct = Number(
    info?.downloadProgressPct ?? (info as any)?.progressPercent ?? 0
  );
  const pct = Math.max(0, Math.min(100, Math.round(Number.isFinite(rawPct) ? rawPct : 0)));
  const stagedVer = info?.stagedVersion ? `v${String(info.stagedVersion).replace(/^v/i, '')}` : '';

  let strokeColor = 'transparent';
  if (phase === 'verifying') {
    strokeColor = '#EF4444';
  } else if (phase === 'available') {
    strokeColor = '#F97316';
  } else if (phase === 'downloading') {
    strokeColor = getUpdateRingColorByPct(pct);
  } else if (phase === 'ready_to_install' || phase === 'installing' || phase === 'installed') {
    strokeColor = '#10B981';
  } else if (phase === 'failed' || phase === 'rollback') {
    strokeColor = '#EF4444';
  }

  const defaultTooltip =
    phase === 'available'
      ? `تحديث ${stagedVer || 'جديد'} متاح — اضغط للتحميل في الخلفية`
      : phase === 'downloading'
      ? `تحميل التحديث ${stagedVer ? stagedVer + ' ' : ''}${pct}%`
      : phase === 'verifying'
      ? 'جارٍ التحقق من التحديثات'
      : phase === 'ready_to_install'
      ? `${stagedVer || 'التحديث'} جاهز — اضغط لإعادة التشغيل`
      : phase === 'installing'
      ? 'جارٍ تثبيت التحديث وإعادة التشغيل...'
      : phase === 'installed'
      ? 'تم التحديث بنجاح'
      : phase === 'rollback'
      ? 'تم التراجع للنسخة المستقرة'
      : phase === 'failed'
      ? 'تعذر إكمال التحديث'
      : 'الإصدار محدّث بالكامل';

  const tooltip = toSingleLine(info?.tooltipText || defaultTooltip);
  const isActive = phase !== 'idle';
  const activeSectors = getActiveSectorCount(phase, pct);

  return { phase, pct, strokeColor, tooltip, isActive, activeSectors };
}

export const LogoUpdateProgressRing: React.FC<LogoUpdateProgressRingProps> = ({
  children,
  size = 44,
  strokeWidth = 3,
  progressOverride = null,
  sideLabelMode = 'beside',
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

    const onParentMessage = (evt: MessageEvent) => {
      const msg = evt?.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.source === 'nagah-desktop-update' && msg.type === 'nagah-update-progress' && msg.progress?.updatePhase) {
        setLiveProgress(msg.progress as UpdateProgressInfo);
      }
    };
    window.addEventListener('message', onParentMessage);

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

  const { phase, pct, strokeColor, tooltip, isActive, activeSectors } = getUpdateRingVisuals(
    progressOverride || liveProgress
  );

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const sectorCount = DISCRETE_SECTORS.length;
  const sectorSpan = circumference / sectorCount;
  const arcLen = Math.max(2, sectorSpan * 0.72);
  const gapLen = Math.max(1, circumference - arcLen);
  const isUpdatingNow = phase === 'downloading' || phase === 'verifying' || phase === 'installing';
  const showSideLabel =
    sideLabelMode === 'beside' &&
    (phase === 'downloading' ||
      phase === 'verifying' ||
      phase === 'ready_to_install' ||
      phase === 'installing' ||
      phase === 'installed');

  const sideLabelText =
    phase === 'ready_to_install' || phase === 'installed'
      ? '100%'
      : phase === 'downloading'
      ? `${pct}%`
      : phase === 'installing'
      ? '...'
      : `${pct}%`;

  return (
    <div
      className={`relative inline-flex items-center gap-1 shrink-0 ${className}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      aria-label={tooltip}
    >
      <div
        className="relative inline-flex items-center justify-center shrink-0"
        style={{ width: size, height: size }}
      >
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className={`absolute inset-0 pointer-events-none ${isUpdatingNow ? 'animate-spin motion-reduce:animate-none' : ''}`}
          style={isUpdatingNow ? { animationDuration: '2.8s' } : undefined}
        >
          {isActive &&
            DISCRETE_SECTORS.map((sector, idx) => {
              const isLit = idx < activeSectors;
              const sectorColor =
                phase === 'failed' || phase === 'rollback'
                  ? '#EF4444'
                  : phase === 'ready_to_install' || phase === 'installed'
                  ? '#10B981'
                  : isLit
                  ? sector.color
                  : 'rgba(148, 163, 184, 0.28)';
              const angleDeg = -90 + idx * (360 / sectorCount);
              return (
                <circle
                  key={sector.threshold}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={sectorColor}
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                  strokeDasharray={`${arcLen} ${gapLen}`}
                  transform={`rotate(${angleDeg} ${size / 2} ${size / 2})`}
                />
              );
            })}
        </svg>

        <div className="relative z-10 flex items-center justify-center w-full h-full">
          {children}
        </div>
      </div>

      {showSideLabel && (
        <span
          dir="ltr"
          className="inline-flex items-center justify-center px-1 py-[1px] rounded bg-white/95 dark:bg-slate-900/95 font-mono text-[9px] font-black leading-none border shadow-2xs tabular-nums whitespace-nowrap shrink-0 pointer-events-none select-none"
          style={{ borderColor: strokeColor, color: strokeColor }}
        >
          {sideLabelText}
        </span>
      )}

      {hovered && (
        <div
          role="tooltip"
          dir="rtl"
          className="absolute top-full mt-1.5 right-0 whitespace-nowrap max-w-[280px] truncate px-2 py-0.5 rounded-md bg-slate-900/95 text-white text-[10px] font-bold border border-slate-700/90 shadow-lg z-[120] pointer-events-none"
        >
          {tooltip}
        </div>
      )}
    </div>
  );
};
