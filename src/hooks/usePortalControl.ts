import { useState, useEffect, useCallback } from 'react';

export interface ClientPortalFlags {
  lab: boolean;
  student: boolean;
  parent: boolean;
  trainer: boolean;
  register: boolean;
  wall: boolean;
}

export interface ClientPortalPermissionFlags {
  allowWallPost: boolean;
  allowHomeworkSubmit: boolean;
  allowMediaUpload: boolean;
  allowExamStart: boolean;
  allowRegistration: boolean;
  allowProfileEdit: boolean;
}

export interface BlockedAttemptEntry {
  portal: string;
  action: string;
  timestamp: string;
  userHint?: string;
}

export interface ClientCloudFirewallConfig {
  enabled: boolean;
  invitedDeviceIds: string[];
  invitedStudentCodes: string[];
  allowRegisteredStudents: boolean;
}

export interface ClientMasterGatewayLease {
  masterDeviceId: string;
  hostLabel: string;
  mode: 'local_gateway' | 'cloud_fallback';
  updatedAt: number;
  expiresAt: number;
}

export type ClientLabConnectionMode = 'auto' | 'local' | 'cloud';

export interface ClientPortalControlState {
  portals: ClientPortalFlags;
  permissions: ClientPortalPermissionFlags;
  labConnectionMode: ClientLabConnectionMode;
  maintenanceMessage: string;
  cloudFirewall?: ClientCloudFirewallConfig;
  masterLease?: ClientMasterGatewayLease | null;
  updatedAt?: string;
  updatedBy?: string;
  totalBlockedAttempts?: number;
  blockedAttempts?: BlockedAttemptEntry[];
}

export const DEFAULT_PORTAL_CONTROL: ClientPortalControlState = {
  portals: {
    lab: true,
    student: true,
    parent: true,
    trainer: true,
    register: true,
    wall: true
  },
  permissions: {
    allowWallPost: true,
    allowHomeworkSubmit: true,
    allowMediaUpload: true,
    allowExamStart: true,
    allowRegistration: true,
    allowProfileEdit: true
  },
  labConnectionMode: 'auto',
  maintenanceMessage: 'المنصة في فترة راحة وتحديث مؤقت الآن — سنعود قريباً بإذن الله.',
  cloudFirewall: {
    enabled: false,
    invitedDeviceIds: [],
    invitedStudentCodes: [],
    allowRegisteredStudents: true
  },
  masterLease: null,
  totalBlockedAttempts: 0,
  blockedAttempts: []
};

export function getClosedSummary(state: ClientPortalControlState | null): {
  anyClosed: boolean;
  closedPortals: string[];
  closedPermissions: string[];
} {
  if (!state) return { anyClosed: false, closedPortals: [], closedPermissions: [] };
  const pLabels: Record<keyof ClientPortalFlags, string> = {
    lab: 'المعمل',
    student: 'بوابة الطالب',
    parent: 'ولي الأمر',
    trainer: 'بوابة المدرب',
    register: 'التسجيل',
    wall: 'النجاح بوك'
  };
  const permLabels: Record<keyof ClientPortalPermissionFlags, string> = {
    allowWallPost: 'النشر',
    allowHomeworkSubmit: 'الواجبات',
    allowMediaUpload: 'رفع الملفات',
    allowExamStart: 'الاختبارات',
    allowRegistration: 'التسجيل الجديد',
    allowProfileEdit: 'تعديل الملفات'
  };
  const closedPortals = (Object.keys(pLabels) as (keyof ClientPortalFlags)[])
    .filter((k) => state.portals[k] === false)
    .map((k) => pLabels[k]);
  const closedPermissions = (Object.keys(permLabels) as (keyof ClientPortalPermissionFlags)[])
    .filter((k) => state.permissions[k] === false)
    .map((k) => permLabels[k]);
  return {
    anyClosed: closedPortals.length > 0 || closedPermissions.length > 0,
    closedPortals,
    closedPermissions
  };
}

export async function fetchPortalControlApi(includeStaffAuth = false): Promise<ClientPortalControlState | null> {
  try {
    const headers: Record<string, string> = {};
    if (includeStaffAuth && typeof window !== 'undefined') {
      const token =
        sessionStorage.getItem('success_v7_token') ||
        localStorage.getItem('success_v7_token') ||
        localStorage.getItem('token');
      if (token) headers.Authorization = `Bearer ${token}`;
    }
    const suffix = includeStaffAuth ? '?fresh=1' : '';
    const res = await fetch(`/api/system/portal-control${suffix}`, { headers, cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || !data.portals) return null;
    return {
      portals: { ...DEFAULT_PORTAL_CONTROL.portals, ...data.portals },
      permissions: { ...DEFAULT_PORTAL_CONTROL.permissions, ...data.permissions },
      labConnectionMode:
        data.labConnectionMode === 'local' || data.labConnectionMode === 'cloud'
          ? data.labConnectionMode
          : 'auto',
      maintenanceMessage: data.maintenanceMessage || DEFAULT_PORTAL_CONTROL.maintenanceMessage,
      cloudFirewall: data.cloudFirewall
        ? {
            enabled: Boolean(data.cloudFirewall.enabled),
            allowRegisteredStudents: data.cloudFirewall.allowRegisteredStudents !== false,
            invitedDeviceIds: Array.isArray(data.cloudFirewall.invitedDeviceIds) ? data.cloudFirewall.invitedDeviceIds : [],
            invitedStudentCodes: Array.isArray(data.cloudFirewall.invitedStudentCodes) ? data.cloudFirewall.invitedStudentCodes : []
          }
        : DEFAULT_PORTAL_CONTROL.cloudFirewall,
      masterLease: data.masterLease || null,
      updatedAt: data.updatedAt,
      updatedBy: data.updatedBy,
      totalBlockedAttempts: data.totalBlockedAttempts ?? 0,
      blockedAttempts: Array.isArray(data.blockedAttempts) ? data.blockedAttempts : []
    };
  } catch {
    return null;
  }
}

export function reportBlockedAttempt(portal: string, action = 'فتح البوابة', userHint?: string) {
  try {
    fetch('/api/system/portal-control/attempt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ portal, action, userHint })
    }).catch(() => {});
  } catch {}
}

export function notifyPortalControlUpdated(next: ClientPortalControlState) {
  try {
    window.dispatchEvent(new CustomEvent('nagah_portal_control_changed', { detail: next }));
  } catch {}
}

export function usePortalControl(includeStaffAuth = false) {
  const [control, setControl] = useState<ClientPortalControlState>(DEFAULT_PORTAL_CONTROL);
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(async () => {
    const fresh = await fetchPortalControlApi(includeStaffAuth);
    if (fresh) setControl(fresh);
    setLoaded(true);
  }, [includeStaffAuth]);

  useEffect(() => {
    refresh();
    const onCustom = (e: Event) => {
      const detail = (e as CustomEvent<ClientPortalControlState>).detail;
      if (detail && detail.portals) {
        setControl(detail);
      } else {
        refresh();
      }
    };
    window.addEventListener('nagah_portal_control_changed', onCustom);
    return () => window.removeEventListener('nagah_portal_control_changed', onCustom);
  }, [refresh]);

  return { control, loaded, refresh, setControl };
}
