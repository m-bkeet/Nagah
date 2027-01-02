import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Trainee } from '../../types';

interface RegisteredLabPc {
  deviceId: string;
  machineName: string;
  labSeatLabel?: string;
  labName?: string;
  branchId?: string;
  status: 'online' | 'offline' | 'revoked' | string;
  currentStudentCode?: string | null;
  currentStudentName?: string | null;
  ipAddress?: string;
  agentVersion?: string;
  lastHeartbeatAt?: string | null;
  appRole?: string;
}

interface LabOnlineDevicesPanelProps {
  onlineLabDevices: any[];
  trainees: Trainee[];
  activeBroadcast: any;
  trainerWsConnected: boolean;
  trainerWsLatencyMs: number | null;
  liveConnectedStudents: Array<{ studentCode: string; studentName: string; latencyMs?: number; wsOnline?: boolean }>;
  onRefreshDevices: () => void;
  onOpenMaintenanceModal?: () => void;
  branchId?: string;
  authHeaders?: Record<string, string>;
}

function buildFallbackAuthHeaders(): Record<string, string> {
  try {
    const token =
      localStorage.getItem('nagah_auth_token') ||
      localStorage.getItem('token') ||
      sessionStorage.getItem('nagah_auth_token') ||
      '';
    if (token) return { Authorization: `Bearer ${token}` };
  } catch {}
  return {};
}

function resolveRealStudentPhoto(trainee?: any, fallbackPhoto?: string): string {
  const candidates = [trainee?.photoUrl, trainee?.photo, trainee?.avatarUrl, fallbackPhoto];
  for (const raw of candidates) {
    const val = String(raw || '').trim();
    if (!val) continue;
    const low = val.toLowerCase();
    // Skip default center logos / yellow placeholder coins — show a clean green dot when no real photo exists
    if (
      low.includes('nagah-logo') ||
      low.includes('center-logo') ||
      low.includes('icon-512') ||
      low.includes('icon-192') ||
      low.includes('default-avatar') ||
      low.startsWith('data:image/svg+xml')
    ) {
      continue;
    }
    if (val.startsWith('http://') || val.startsWith('https://') || val.startsWith('/') || val.startsWith('data:image/')) {
      return val;
    }
  }
  return '';
}

function formatCleanDeviceLabel(dev: any, registeredPcs: RegisteredLabPc[], studentCodeUpper: string): string {
  const matchedPc = registeredPcs.find(
    (pc) =>
      (dev.deviceId && pc.deviceId === dev.deviceId) ||
      (dev.id && pc.deviceId === dev.id) ||
      (studentCodeUpper && pc.currentStudentCode && String(pc.currentStudentCode).trim().toUpperCase() === studentCodeUpper)
  );
  const preferred =
    matchedPc?.labSeatLabel ||
    matchedPc?.machineName ||
    dev.labSeatLabel ||
    dev.machineName ||
    dev.name ||
    dev.deviceId ||
    '';
  const clean = String(preferred).trim();
  // Shorten auto-generated WIN-LAB-NAGAH-TC1-C467 -> NAGAH-TC1
  const winMatch = clean.match(/^WIN-(?:LAB|TR)-(.+?)-[A-F0-9]{4}$/i);
  if (winMatch && winMatch[1]) {
    return winMatch[1];
  }
  return clean;
}

export const LabOnlineDevicesPanel: React.FC<LabOnlineDevicesPanelProps> = ({
  onlineLabDevices,
  trainees,
  activeBroadcast,
  onRefreshDevices,
  branchId,
  authHeaders
}) => {
  const [registeredPcs, setRegisteredPcs] = useState<RegisteredLabPc[]>([]);
  const [brokenPhotoKeys, setBrokenPhotoKeys] = useState<Record<string, boolean>>({});

  const loadRegisteredPcs = useCallback(async () => {
    try {
      const qs = branchId && branchId !== 'all' ? `?branchId=${encodeURIComponent(branchId)}&refresh=1` : '?refresh=1';
      const headers = authHeaders && Object.keys(authHeaders).length > 0 ? authHeaders : buildFallbackAuthHeaders();
      const res = await fetch(`/api/lab-agents/overview${qs}`, { headers });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data?.devices)) {
        setRegisteredPcs(data.devices.filter((d: RegisteredLabPc) => d && d.status !== 'revoked'));
      }
    } catch {
      // Silent fallback
    }
  }, [branchId, authHeaders]);

  useEffect(() => {
    loadRegisteredPcs();
    const timer = window.setInterval(loadRegisteredPcs, 30000);
    return () => window.clearInterval(timer);
  }, [loadRegisteredPcs]);

  const handleRefreshAll = () => {
    onRefreshDevices();
    loadRegisteredPcs();
  };

  const isHomeOnlineDevice = (dev: any): boolean => {
    if (!dev) return false;
    if (dev.networkScope === 'home_online' || dev.isLabLan === false) return true;
    const src = String(dev.portalSource || '').toLowerCase();
    if (src === 'student_portal' || src === 'exam_portal') return true;
    if (dev.fromCloudRemote === true && !dev.isWindowsAgent && dev.networkScope !== 'lab_lan') return true;
    return false;
  };

  const labLanDevices = onlineLabDevices.filter((dev) => !isHomeOnlineDevice(dev));
  const homeOnlineDevices = onlineLabDevices.filter((dev) => isHomeOnlineDevice(dev));

  const renderDeviceBadge = (dev: any, variant: 'lab' | 'home') => {
    const devKey = `${variant}-${String(dev.id || dev.deviceId || dev.currentTraineeCode || Math.random())}`;
    const liveTrainee = trainees.find(
      (t) =>
        t.id === dev.currentTraineeId ||
        (dev.currentTraineeCode && t.code && String(t.code).toUpperCase() === String(dev.currentTraineeCode).toUpperCase())
    );
    const devDisplayName = liveTrainee?.fullName || dev.currentTraineeName || dev.assignedUser;
    const devDisplayCode = (liveTrainee?.code || dev.currentTraineeCode || '').toUpperCase();
    const realPhoto = !brokenPhotoKeys[devKey] ? resolveRealStudentPhoto(liveTrainee, dev.currentTraineePhoto) : '';
    const cleanDeviceName = variant === 'lab' ? formatCleanDeviceLabel(dev, registeredPcs, devDisplayCode) : '';
    const isReconnecting = dev.connectionStatus === 'reconnecting';
    const isExamPortal =
      String(dev.portalSource || '').toLowerCase() === 'exam_portal' || Boolean(dev.examInProgress);

    const hasActiveActivity = Boolean(activeBroadcast?.id);
    const isActivityAcked =
      hasActiveActivity &&
      String(dev.ackedActivityId || '') === String(activeBroadcast.id || '') &&
      Number(dev.ackedActivityVersion || 0) >= Number(activeBroadcast.version || 0);

    return (
      <span
        key={devKey}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white dark:bg-slate-900 border text-xs font-bold text-slate-800 dark:text-slate-100 shadow-2xs ${
          isReconnecting
            ? 'border-amber-300 dark:border-amber-500/40'
            : variant === 'lab'
              ? 'border-emerald-200 dark:border-emerald-500/30'
              : 'border-sky-200 dark:border-sky-500/30'
        }`}
      >
        {realPhoto ? (
          <img
            src={realPhoto}
            alt={devDisplayName}
            onError={() => setBrokenPhotoKeys((prev) => ({ ...prev, [devKey]: true }))}
            className={`w-5 h-5 rounded-full object-cover border shrink-0 ${
              variant === 'lab' ? 'border-emerald-400' : 'border-sky-400'
            }`}
          />
        ) : (
          <span
            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
              isReconnecting ? 'bg-amber-500 animate-pulse' : variant === 'lab' ? 'bg-emerald-500' : 'bg-sky-500'
            }`}
          />
        )}
        {variant === 'lab' && cleanDeviceName && (
          <>
            <span className="text-[11px] font-black text-slate-600 dark:text-slate-300 dir-ltr">
              {cleanDeviceName}
            </span>
            <span className="text-slate-300 dark:text-slate-600">·</span>
          </>
        )}
        {variant === 'home' && (
          <span
            className={`text-[10px] font-black px-1.5 py-0.5 rounded ${
              isExamPortal
                ? 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-800 dark:text-indigo-200'
                : 'bg-sky-100 dark:bg-sky-500/20 text-sky-800 dark:text-sky-200'
            }`}
          >
            {isExamPortal ? 'بوابة الاختبارات' : 'من المنزل'}
          </span>
        )}
        <span>{devDisplayName}</span>
        {devDisplayCode && (
          <span
            className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
              variant === 'lab'
                ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300'
                : 'bg-sky-100 dark:bg-sky-500/20 text-sky-800 dark:text-sky-300'
            }`}
          >
            {devDisplayCode}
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
            {isActivityAcked ? 'وصلت ✓' : 'جاري الإرسال'}
          </span>
        )}
      </span>
    );
  };

  return (
    <div className="flex flex-col gap-2">
      {/* Section 1: Local Lab LAN Devices Only */}
      <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-500/30 rounded-2xl p-3 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 text-xs font-black text-emerald-800 dark:text-emerald-300">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
            <span>أجهزة المعمل — الشبكة المحلية LAN ({labLanDevices.length} جهاز)</span>
          </div>

          <button
            type="button"
            onClick={handleRefreshAll}
            className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-500/30 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-3 h-3" />
            <span>تحديث الأجهزة</span>
          </button>
        </div>

        {labLanDevices.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {labLanDevices.map((dev: any) => renderDeviceBadge(dev, 'lab'))}
          </div>
        ) : (
          <div className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80 font-medium px-1">
            لا توجد أجهزة معمل محلية متصلة حالياً — اضغط «تحديث الأجهزة» لفحص الشبكة المحلية.
          </div>
        )}
      </div>

      {/* Section 2: Home / Online Students (Exam Portal & Student Portal — strictly separated from Lab LAN) */}
      <div className="bg-sky-50/90 dark:bg-sky-950/25 border border-sky-200 dark:border-sky-500/30 rounded-2xl p-3 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 text-xs font-black text-sky-800 dark:text-sky-300">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-500 shrink-0" />
            <span>طلاب أونلاين / من المنزل — بوابة الاختبارات والمنصة ({homeOnlineDevices.length} طالب)</span>
          </div>
          <span className="text-[10.5px] font-bold text-sky-700/80 dark:text-sky-300/80">
            منفصل تماماً عن أجهزة المعمل المحلية
          </span>
        </div>

        {homeOnlineDevices.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {homeOnlineDevices.map((dev: any) => renderDeviceBadge(dev, 'home'))}
          </div>
        ) : (
          <div className="text-[11px] text-sky-700/75 dark:text-sky-400/75 font-medium px-1">
            لا يوجد طلاب متصلون من المنزل أو بوابة الاختبارات الأونلاين حالياً.
          </div>
        )}
      </div>
    </div>
  );
};
