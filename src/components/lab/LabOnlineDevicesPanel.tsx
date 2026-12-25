import React from 'react';
import { Activity, RefreshCw, ShieldCheck, Wifi } from 'lucide-react';
import { Trainee } from '../../types';
import { getResolvedTraineePhoto, handleTraineePhotoError } from '../../utils/centerLogo';

interface LabOnlineDevicesPanelProps {
  onlineLabDevices: any[];
  trainees: Trainee[];
  activeBroadcast: any;
  trainerWsConnected: boolean;
  trainerWsLatencyMs: number | null;
  liveConnectedStudents: Array<{ studentCode: string; studentName: string; latencyMs?: number; wsOnline?: boolean }>;
  onRefreshDevices: () => void;
  onOpenMaintenanceModal: () => void;
}

export const LabOnlineDevicesPanel: React.FC<LabOnlineDevicesPanelProps> = ({
  onlineLabDevices,
  trainees,
  activeBroadcast,
  trainerWsConnected,
  trainerWsLatencyMs,
  liveConnectedStudents,
  onRefreshDevices,
  onOpenMaintenanceModal
}) => {
  return (
    <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-500/30 rounded-2xl p-3 flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 text-xs font-black text-emerald-800 dark:text-emerald-300 flex-wrap">
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              trainerWsConnected ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'
            }`}
          />
          <span>متصل الآن على أجهزة المعمل ({onlineLabDevices.length} طالب)</span>
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10px] font-mono tabular-nums ${
              trainerWsConnected
                ? 'bg-white dark:bg-slate-900 border-emerald-200 dark:border-emerald-600/40 text-emerald-700 dark:text-emerald-300'
                : 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-600/40 text-amber-800 dark:text-amber-300'
            }`}
            title="حالة الربط المحلي بدون استهلاك كوتا"
          >
            <Wifi className="w-3 h-3" />
            <span>
              {trainerWsConnected
                ? `مباشر ${trainerWsLatencyMs !== null ? `${trainerWsLatencyMs}ms` : ''} · 0 كوتا`
                : 'استدعاء احتياطي'}
            </span>
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={onOpenMaintenanceModal}
            className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-500/30 text-[11px] font-black text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-900/40 flex items-center gap-1 cursor-pointer whitespace-nowrap"
            title="فحص سرعة الشبكة وتنظيف الكاش ومراقبة الكوتا"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>الكاش والسرعة والكوتا</span>
          </button>

          <button
            type="button"
            onClick={onRefreshDevices}
            className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-500/30 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3 h-3" />
            <span>تحديث الأجهزة</span>
          </button>
        </div>
      </div>

      {onlineLabDevices.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {onlineLabDevices.map((dev: any) => {
            const liveTrainee = trainees.find(
              (t) => t.id === dev.currentTraineeId || (dev.currentTraineeCode && t.code === dev.currentTraineeCode)
            );
            const devPhoto = getResolvedTraineePhoto(
              liveTrainee || { id: dev.currentTraineeId, code: dev.currentTraineeCode, photoUrl: dev.currentTraineePhoto }
            );
            const devDisplayName = liveTrainee?.fullName || dev.currentTraineeName || dev.assignedUser;
            const devDisplayCode = (liveTrainee?.code || dev.currentTraineeCode || '').toUpperCase();
            const isReconnecting = dev.connectionStatus === 'reconnecting';
            const wsMatched = devDisplayCode
              ? liveConnectedStudents.find((s) => String(s.studentCode || '').toUpperCase() === devDisplayCode)
              : undefined;
            const lat =
              typeof dev.latencyMs === 'number'
                ? dev.latencyMs
                : typeof wsMatched?.latencyMs === 'number'
                ? wsMatched.latencyMs
                : undefined;

            const hasActiveActivity = Boolean(activeBroadcast?.id);
            const isActivityAcked =
              hasActiveActivity &&
              String(dev.ackedActivityId || '') === String(activeBroadcast.id || '') &&
              Number(dev.ackedActivityVersion || 0) >= Number(activeBroadcast.version || 0);

            const latBadgeClass =
              typeof lat === 'number'
                ? lat <= 60
                  ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300'
                  : lat <= 180
                  ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300'
                  : 'bg-rose-100 dark:bg-rose-500/20 text-rose-800 dark:text-rose-300'
                : '';

            return (
              <span
                key={dev.id || dev.deviceId}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white dark:bg-slate-900 border text-xs font-bold text-slate-800 dark:text-slate-100 shadow-xs ${
                  isReconnecting
                    ? 'border-amber-300 dark:border-amber-500/40'
                    : 'border-emerald-200 dark:border-emerald-500/30'
                }`}
              >
                <span className={`w-2 h-2 rounded-full shrink-0 ${isReconnecting ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'}`} />
                {devPhoto && (
                  <img
                    src={devPhoto}
                    alt={devDisplayName}
                    onError={handleTraineePhotoError}
                    className="w-5 h-5 rounded-full object-cover border border-emerald-300 dark:border-emerald-600 shrink-0"
                  />
                )}
                <span>{devDisplayName}</span>
                {devDisplayCode && (
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300">
                    {devDisplayCode}
                  </span>
                )}
                {typeof lat === 'number' && (
                  <span
                    className={`inline-flex items-center gap-0.5 text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded ${latBadgeClass}`}
                    title={`زمن استجابة الجهاز مع السيرفر: ${lat}ms`}
                  >
                    <Activity className="w-2.5 h-2.5" />
                    <span>{lat}ms</span>
                  </span>
                )}
                {isReconnecting && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-500/25 text-amber-800 dark:text-amber-300">
                    جاري إعادة الاتصال
                  </span>
                )}
                {hasActiveActivity && (
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      isActivityAcked
                        ? 'bg-sky-100 dark:bg-sky-500/20 text-sky-800 dark:text-sky-300'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {isActivityAcked ? 'وصلت المهمة ✓' : 'بانتظار الاستلام'}
                  </span>
                )}
                {dev.overtimeExamActive ? (
                  <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-500/25 text-amber-800 dark:text-amber-300">
                    ⏳ وقت إضافي (اختبار)
                  </span>
                ) : dev.overtimeSince ? (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-500/25 text-sky-800 dark:text-sky-300">
                    ⏰ مهلة خروج
                  </span>
                ) : null}
                <span className="text-[10px] text-slate-400">({dev.name || dev.deviceId})</span>
              </span>
            );
          })}
        </div>
      ) : (
        <div className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80 font-medium px-1">
          لا توجد أجهزة متصلة بالمعمل حالياً — اضغط زر «تحديث الأجهزة» أعلاه لفحص الاتصال وتحديث قائمة الطلاب.
        </div>
      )}
    </div>
  );
};
