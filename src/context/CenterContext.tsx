import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { Branch, CenterSettings, SystemNotification, Trainee, Trainer, Course, Group } from '../types';
import { api } from '../services/api';
import { useAuth } from './AuthContext';
import { isTrainerSessionActive, setTrainerLabSessionState } from '../utils/labSecurity';
import { normalizeArabicFull } from '../utils/arabicUtils';
import { markRemoteSyncSeenNow } from '../services/localCourseVaultService';
import { offlineSyncQueue } from '../services/offlineSyncQueue';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  text: string;
}

export interface PrintData {
  title: string;
  type: 'trainee_badge' | 'receipt' | 'attendance' | 'certificate' | 'statement' | 'report' | 'exam_results';
  data: any;
}

interface CenterContextType {
  branches: Branch[];
  activeBranchId: string; // 'all' or branch ID
  setActiveBranchId: (id: string) => void;
  settings: CenterSettings | null;
  notifications: SystemNotification[];
  unreadNotifsCount: number;
  toasts: ToastMessage[];
  showToast: (text: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
  removeToast: (id: string) => void;
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;
  isAiModalOpen: boolean;
  setIsAiModalOpen: (open: boolean) => void;
  aiModalTab: 'manager' | 'developer' | 'social_bots' | 'trainer';
  setAiModalTab: (tab: 'manager' | 'developer' | 'social_bots' | 'trainer') => void;
  openAiModal: (tab?: 'manager' | 'developer' | 'social_bots' | 'trainer') => void;
  printData: PrintData | null;
  setPrintData: (data: PrintData | null) => void;
  refreshAll: () => Promise<void>;
  refreshNotifications: (force?: boolean) => Promise<void>;
  markNotificationsRead: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  clearAllNotifications: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  refreshKey: number;
  serverIp: string;
  isTrainerLabActive: boolean;
  labAttendanceCount: number;
  selectedDate: string;
  setSelectedDate: (date: string) => void;
  showDateStatsModal: boolean;
  setShowDateStatsModal: (show: boolean) => void;
  toggleTrainerLabSession: (branchId?: string, trainerName?: string, active?: boolean, roomName?: string) => void;

  // Unified Shared States for Core Entities
  trainees: Trainee[];
  setTrainees: React.Dispatch<React.SetStateAction<Trainee[]>>;
  courses: Course[];
  setCourses: React.Dispatch<React.SetStateAction<Course[]>>;
  groups: Group[];
  setGroups: React.Dispatch<React.SetStateAction<Group[]>>;
  trainers: Trainer[];
  setTrainers: React.Dispatch<React.SetStateAction<Trainer[]>>;
  isLoadingData: boolean;
  refreshCoreData: (force?: boolean) => Promise<void>;

  // Optimistic UI Actions with Background Firebase Sync & Auto-Rollback
  updateTraineeOptimistic: (traineeId: string, updates: Partial<Trainee>) => Promise<boolean>;
  addPointsOptimistic: (traineeIds: string[], points: number, reason: string, meta?: any) => Promise<boolean>;
  createTraineeOptimistic: (trainee: Trainee) => Promise<boolean>;
  deleteTraineeOptimistic: (traineeId: string) => Promise<boolean>;
  updateSettingsOptimistic: (updates: Partial<CenterSettings>) => Promise<boolean>;
  updateCourseOptimistic: (courseId: string, updates: Partial<Course>) => Promise<boolean>;
  updateGroupOptimistic: (groupId: string, updates: Partial<Group>) => Promise<boolean>;
  updateTrainerOptimistic: (trainerId: string, updates: Partial<Trainer>) => Promise<boolean>;
}

const PURGED_DEMO_TRAINER_IDS = new Set(['tr-1']);
const PURGED_DEMO_GROUP_IDS = new Set(['grp-1']);
const PURGED_DEMO_COURSE_IDS = new Set(['crs-1']);
const PURGED_DEMO_TRAINEE_IDS = new Set(['st-1', 'tr-perm-1', 'trainee-1787347401956-karm']);

export function deduplicateTraineeList(list: Trainee[]): Trainee[] {
  if (!Array.isArray(list) || list.length === 0) return [];
  const byId = new Map<string, Trainee>();
  const byCode = new Map<string, Trainee>();
  const result: Trainee[] = [];

  for (const t of list) {
    if (!t || typeof t !== 'object') continue;
    const id = t.id ? String(t.id).trim() : '';
    if (!id || PURGED_DEMO_TRAINEE_IDS.has(id)) continue;

    // Filter out any unwanted test/demo trainees
    if (/تجريبي|test|demo/i.test(t.fullName || '')) {
      continue;
    }

    const tNorm = normalizeArabicFull(t.fullName);

    // Clean any accidental random suffixes from student codes (e.g. C042-CTQ -> C042)
    let cleanCode = t.code ? String(t.code).trim().toUpperCase() : '';
    if (cleanCode && /^[A-Z]\d{3}-[A-Z0-9]{3,4}$/i.test(cleanCode)) {
      cleanCode = cleanCode.split('-')[0].toUpperCase();
    }

    let existing: Trainee | null = null;
    if (byId.has(id)) {
      existing = byId.get(id)!;
    } else if (cleanCode && byCode.has(cleanCode)) {
      const prevWithCode = byCode.get(cleanCode)!;
      const prevNorm = normalizeArabicFull(prevWithCode.fullName);
      if (prevNorm === tNorm || !tNorm || prevNorm.includes(tNorm) || tNorm.includes(prevNorm)) {
        existing = prevWithCode;
      }
    }

    if (!existing && tNorm) {
      for (const prev of result) {
        const prevNorm = normalizeArabicFull(prev.fullName);
        if (prevNorm === tNorm) {
          const prevCode = prev.code ? String(prev.code).trim().toUpperCase() : '';
          if (!cleanCode || !prevCode || prevCode === cleanCode) {
            existing = prev;
            break;
          }
        }
      }
    }

    if (existing) {
      // Merge into existing record safely
      const mergedTotalPoints = Math.max(
        Number(existing.totalPoints !== undefined ? existing.totalPoints : (existing.points || 0)),
        Number(t.totalPoints !== undefined ? t.totalPoints : (t.points || 0))
      );
      const mergedPaidAmount = Math.max(Number(existing.paidAmount || 0), Number(t.paidAmount || 0));
      const mergedPhoto = t.photoUrl || (t as any).photo || existing.photoUrl || (existing as any).photo || '';

      let bestCode = existing.code || cleanCode;
      if (bestCode && bestCode.includes('-') && cleanCode && !cleanCode.includes('-')) {
        bestCode = cleanCode;
      }

      Object.assign(existing, {
        ...t,
        id: existing.id || t.id,
        code: bestCode,
        studentCode: bestCode,
        traineeCode: bestCode,
        fullName: existing.fullName || t.fullName,
        phone: existing.phone || t.phone,
        parentPhone: existing.parentPhone || t.parentPhone,
        nationalId: existing.nationalId || t.nationalId,
        photoUrl: mergedPhoto,
        photo: mergedPhoto,
        totalPoints: mergedTotalPoints,
        points: mergedTotalPoints,
        paidAmount: mergedPaidAmount,
        notes: existing.notes ? (t.notes && !existing.notes.includes(t.notes) ? `${existing.notes} | ${t.notes}` : existing.notes) : (t.notes || '')
      });
    } else {
      const record = { ...t, code: cleanCode, studentCode: cleanCode, traineeCode: cleanCode };
      result.push(record);
      byId.set(id, record);
      if (record.code) byCode.set(String(record.code).trim().toUpperCase(), record);
    }
  }

  return result;
}

const CenterContext = createContext<CenterContextType | undefined>(undefined);

export const CenterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [activeBranchId, setActiveBranchId] = useState<string>('all');
  const [settings, setSettings] = useState<CenterSettings | null>(null);
  const [notifications, setNotifications] = useState<SystemNotification[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [aiModalTab, setAiModalTab] = useState<'manager' | 'developer' | 'social_bots' | 'trainer'>('manager');
  const [printData, setPrintData] = useState<PrintData | null>(null);
  const [isTrainerLabActive, setIsTrainerLabActive] = useState<boolean>(() => isTrainerSessionActive(activeBranchId));
  const [labAttendanceCount, setLabAttendanceCount] = useState<number>(0);
  const [selectedDate, setSelectedDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [showDateStatsModal, setShowDateStatsModal] = useState<boolean>(false);

  const { token, isAuthenticated } = useAuth();
  const prevAuthTokenRef = useRef<string | null>(null);

  // Core entities global states with single localStorage hydration (legacy vault used read-only as fallback)
  const [trainees, setTrainees] = useState<Trainee[]>(() => {
    try {
      const cached = localStorage.getItem('nagah_trainees');
      const raw = cached || localStorage.getItem('nagah_permanent_trainees_vault');
      const parsed = raw ? JSON.parse(raw) : [];
      const cleaned = deduplicateTraineeList(Array.isArray(parsed) ? parsed : []);
      if (cleaned.length > 0 && !cached) {
        try { localStorage.setItem('nagah_trainees', JSON.stringify(cleaned)); } catch {}
      }
      return cleaned;
    } catch {
      return [];
    }
  });
  const [courses, setCourses] = useState<Course[]>(() => {
    try {
      const cached = localStorage.getItem('nagah_courses');
      const parsed = cached ? JSON.parse(cached) : [];
      return Array.isArray(parsed)
        ? parsed.filter((c: any) => c && !PURGED_DEMO_COURSE_IDS.has(String(c.id || '').trim()) && !/^python basics$/i.test(String(c.name || '').trim()))
        : [];
    } catch {
      return [];
    }
  });
  const [groups, setGroups] = useState<Group[]>(() => {
    try {
      const cached = localStorage.getItem('nagah_groups');
      const parsed = cached ? JSON.parse(cached) : [];
      return Array.isArray(parsed)
        ? parsed.filter((g: any) => g && !PURGED_DEMO_GROUP_IDS.has(String(g.id || '').trim()) && !PURGED_DEMO_COURSE_IDS.has(String(g.courseId || '').trim()))
        : [];
    } catch {
      return [];
    }
  });
  const [trainers, setTrainers] = useState<Trainer[]>(() => {
    try {
      const cached = localStorage.getItem('nagah_trainers');
      const parsed = cached ? JSON.parse(cached) : [];
      return Array.isArray(parsed)
        ? parsed.filter((t: any) => t && !PURGED_DEMO_TRAINER_IDS.has(String(t.id || '').trim()))
        : [];
    } catch {
      return [];
    }
  });
  const [isLoadingData, setIsLoadingData] = useState(false);
  const traineesCountRef = useRef(trainees.length);
  traineesCountRef.current = trainees.length;

  // Automatic LocalStorage sync when core entities change
  useEffect(() => {
    if (trainees && trainees.length > 0) {
      try {
        localStorage.setItem('nagah_trainees', JSON.stringify(trainees));
      } catch {}
    }
  }, [trainees]);

  useEffect(() => {
    if (courses && courses.length > 0) {
      try { localStorage.setItem('nagah_courses', JSON.stringify(courses)); } catch {}
    }
  }, [courses]);

  useEffect(() => {
    if (groups && groups.length > 0) {
      try { localStorage.setItem('nagah_groups', JSON.stringify(groups)); } catch {}
    }
  }, [groups]);

  useEffect(() => {
    if (trainers && trainers.length > 0) {
      try { localStorage.setItem('nagah_trainers', JSON.stringify(trainers)); } catch {}
    }
  }, [trainers]);

  // Synchronize student photos, custom logo, and attendance instantly across all portals, modals, and tabs
  useEffect(() => {
    const applyPhotoToTrainees = (traineeId?: string, code?: string, photoUrl?: string) => {
      if (!photoUrl) return;
      const upperCode = code ? String(code).trim().toUpperCase() : '';
      const upperId = traineeId ? String(traineeId).trim().toUpperCase() : '';
      setTrainees(prev => {
        const next = prev.map(t => {
          const tCode = t.code ? String(t.code).trim().toUpperCase() : '';
          if (
            t.id === traineeId ||
            (upperCode && tCode === upperCode) ||
            (upperId && tCode === upperId)
          ) {
            return { ...t, photoUrl, photo: photoUrl };
          }
          return t;
        });
        try {
          localStorage.setItem('nagah_trainees', JSON.stringify(next));
        } catch {}
        return next;
      });
    };

    const handlePhotoUpdated = (e: any) => {
      const { traineeId, code, photoUrl } = e.detail || {};
      applyPhotoToTrainees(traineeId, code, photoUrl);
    };

    const handleLogoUpdated = (e: any) => {
      const newLogo = typeof e.detail === 'string' ? e.detail : e.detail?.logoUrl;
      if (newLogo) {
        setSettings(prev => prev ? { ...prev, logoUrl: newLogo } : { logoUrl: newLogo } as any);
        try {
          localStorage.setItem('nagah_center_logo', newLogo);
          localStorage.setItem('nagah_custom_logo', newLogo);
        } catch {}
      }
    };

    const handleAttendanceUpdated = () => {
      setRefreshKey(k => k + 1);
    };

    const handleStorageEvent = (e: StorageEvent) => {
      if (e.key && e.key.startsWith('student_session_photo_') && e.newValue) {
        const idOrCode = e.key.replace('student_session_photo_', '');
        applyPhotoToTrainees(idOrCode, idOrCode, e.newValue);
      }
      if ((e.key === 'nagah_custom_logo' || e.key === 'nagah_center_logo') && e.newValue) {
        setSettings(prev => prev ? { ...prev, logoUrl: e.newValue! } : { logoUrl: e.newValue! } as any);
      }
    };

    let syncChannel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        syncChannel = new BroadcastChannel('nagah_sync');
        syncChannel.onmessage = (ev: MessageEvent) => {
          const msg = ev?.data;
          if (!msg || typeof msg !== 'object') return;
          if (msg.type === 'photo_updated' && msg.photoUrl) {
            applyPhotoToTrainees(msg.traineeId, msg.code, msg.photoUrl);
          } else if (msg.type === 'trainee_mutated' && msg.traineeId && msg.updates) {
            setTrainees(prev =>
              prev.map(t => (t.id === msg.traineeId || t.code === msg.traineeId) ? { ...t, ...msg.updates } : t)
            );
          }
        };
      }
    } catch {}

    window.addEventListener('nagah_photo_updated', handlePhotoUpdated);
    window.addEventListener('nagah_logo_updated', handleLogoUpdated);
    window.addEventListener('nagah_attendance_updated', handleAttendanceUpdated);
    window.addEventListener('storage', handleStorageEvent);

    return () => {
      try { syncChannel?.close(); } catch {}
      window.removeEventListener('nagah_photo_updated', handlePhotoUpdated);
      window.removeEventListener('nagah_logo_updated', handleLogoUpdated);
      window.removeEventListener('nagah_attendance_updated', handleAttendanceUpdated);
      window.removeEventListener('storage', handleStorageEvent);
    };
  }, []);

  // Ref tracking pending optimistic updates & recently created/updated trainees (30s guard against stale reads)
  const pendingUpdatesRef = useRef<Set<string>>(new Set());
  const recentlyCreatedTraineesRef = useRef<Map<string, { trainee: Trainee; expiresAt: number }>>(new Map());
  const recentlyUpdatedTraineesRef = useRef<Map<string, { trainee: Trainee; expiresAt: number }>>(new Map());

  useEffect(() => {
    const handleTraineeCreated = (e: Event) => {
      const created = (e as CustomEvent)?.detail as Trainee | undefined;
      if (created && created.id) {
        recentlyCreatedTraineesRef.current.set(created.id, {
          trainee: created,
          expiresAt: Date.now() + 30000
        });
      }
    };
    const handleTraineeUpdated = (e: Event) => {
      const updated = (e as CustomEvent)?.detail as Trainee | undefined;
      if (updated && updated.id) {
        recentlyUpdatedTraineesRef.current.set(updated.id, {
          trainee: updated,
          expiresAt: Date.now() + 30000
        });
      }
    };
    // Smart exit flush: pushes any pending server-side dirty collections ONLY when a staff session is active
    const handleBackgroundFlush = () => {
      if (typeof window === 'undefined') return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      const staffToken =
        sessionStorage.getItem('success_v7_token') ||
        localStorage.getItem('success_v7_token') ||
        localStorage.getItem('token');
      if (!staffToken) return;
      api.flushPendingSync(true).catch(() => {});
    };
    const handleVisibilityFlush = () => {
      if (document.visibilityState === 'hidden') {
        handleBackgroundFlush();
      }
    };

    window.addEventListener('nagah_trainee_created', handleTraineeCreated);
    window.addEventListener('nagah_trainee_updated', handleTraineeUpdated);
    window.addEventListener('pagehide', handleBackgroundFlush);
    document.addEventListener('visibilitychange', handleVisibilityFlush);
    return () => {
      window.removeEventListener('nagah_trainee_created', handleTraineeCreated);
      window.removeEventListener('nagah_trainee_updated', handleTraineeUpdated);
      window.removeEventListener('pagehide', handleBackgroundFlush);
      document.removeEventListener('visibilitychange', handleVisibilityFlush);
    };
  }, []);

  // Toast notification helper (slim, non-stacking, auto-coalescing)
  const toastTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const removeToast = useCallback((id: string) => {
    const existingTimer = toastTimersRef.current.get(id);
    if (existingTimer) {
      clearTimeout(existingTimer);
      toastTimersRef.current.delete(id);
    }
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const showToast = useCallback((text: string, type: 'success' | 'error' | 'info' | 'warning' = 'success') => {
    const id = 'toast-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
    const duration = type === 'error' || type === 'warning' ? 3200 : 1900;

    setToasts(prev => {
      // Drop identical or rapid consecutive success/info toasts so clicking +10 multiple times never stacks a tower
      const filtered = prev.filter(t => {
        if (t.text === text) return false;
        if ((type === 'success' || type === 'info') && t.type === type && prev.length >= 1) {
          const oldTimer = toastTimersRef.current.get(t.id);
          if (oldTimer) {
            clearTimeout(oldTimer);
            toastTimersRef.current.delete(t.id);
          }
          return false;
        }
        return true;
      });
      // Keep max 2 toasts at any moment
      const trimmed = filtered.slice(-1);
      return [...trimmed, { id, type, text }];
    });

    const timer = setTimeout(() => {
      toastTimersRef.current.delete(id);
      setToasts(prev => prev.filter(t => t.id !== id));
    }, duration);
    toastTimersRef.current.set(id, timer);
  }, []);

  // Sync lab active state with server status on branch change or custom event
  useEffect(() => {
    const updateLabState = () => {
      setIsTrainerLabActive(isTrainerSessionActive(activeBranchId));
    };
    updateLabState();

    api.getLabStatus(activeBranchId === 'all' ? 'global' : activeBranchId)
      .then((res) => {
        if (res && typeof res.isOpen === 'boolean') {
          setIsTrainerLabActive(res.isOpen);
          setTrainerLabSessionState(
            activeBranchId === 'all' ? 'global' : activeBranchId,
            res.trainerName || 'المحاضر المشرف',
            res.isOpen,
            res.roomName || 'المعمل الرئيسي'
          );
        }
      })
      .catch(() => {});

    window.addEventListener('nagah_lab_session_changed', updateLabState);
    window.addEventListener('storage', updateLabState);

    return () => {
      window.removeEventListener('nagah_lab_session_changed', updateLabState);
      window.removeEventListener('storage', updateLabState);
    };
  }, [activeBranchId]);

  const toggleTrainerLabSession = useCallback((
    targetBranchId: string = activeBranchId === 'all' ? 'b1' : activeBranchId,
    trainerName: string = 'المحاضر المشرف',
    active?: boolean,
    roomName: string = 'المعمل الرئيسي'
  ) => {
    const nextState = active !== undefined ? active : !isTrainerSessionActive(targetBranchId);
    setTrainerLabSessionState(targetBranchId, trainerName, nextState, roomName);
    setIsTrainerLabActive(nextState);
    api.setLabStatus({ isOpen: nextState, branchId: targetBranchId, trainerName, roomName }).catch(() => {});
    if (!nextState) {
      api.sessionCleanup().catch(() => {});
    }
    showToast(
      nextState ? '🟢 تم فتح المعمل وتفعيل الأجهزة بنجاح' : '🔒 تم إغلاق المعمل وقفل الأجهزة ومنع الدخول',
      nextState ? 'success' : 'info'
    );
  }, [activeBranchId, showToast]);

  const openAiModal = useCallback((tab: 'manager' | 'developer' | 'social_bots' | 'trainer' = 'manager') => {
    setAiModalTab(tab);
    setIsAiModalOpen(true);
  }, []);
  const [refreshKey, setRefreshKey] = useState(0);
  const [serverIp, setServerIp] = useState('127.0.0.1');

  // =========================================================================
  // OPTIMISTIC MUTATIONS (Instant UI response + Background Firebase Sync)
  // =========================================================================

  // 1. Optimistic Trainee Update (Names, codes, statuses, settings, fees)
  const updateTraineeOptimistic = useCallback(async (traineeId: string, updates: Partial<Trainee>): Promise<boolean> => {
    if (!traineeId) return false;
    pendingUpdatesRef.current.add(traineeId);

    const normalizedUpdates: Partial<Trainee> = updates.code
      ? {
          ...updates,
          code: String(updates.code).trim().toUpperCase(),
          studentCode: String(updates.code).trim().toUpperCase(),
          traineeCode: String(updates.code).trim().toUpperCase()
        }
      : { ...updates };

    let previousSnapshot: Trainee[] = [];
    setTrainees(prev => {
      previousSnapshot = [...prev];
      const targetBefore = prev.find(t => t.id === traineeId || t.code === traineeId);
      if (targetBefore?.code && normalizedUpdates.code && targetBefore.code !== normalizedUpdates.code) {
        try {
          const oldCachedPhoto = localStorage.getItem('student_session_photo_' + targetBefore.code);
          if (oldCachedPhoto) {
            localStorage.setItem('student_session_photo_' + normalizedUpdates.code, oldCachedPhoto);
          }
        } catch {}
      }
      const updatedList = prev.map(t => (t.id === traineeId || t.code === traineeId) ? { ...t, ...normalizedUpdates } : t);
      try {
        localStorage.setItem('nagah_trainees', JSON.stringify(updatedList));
      } catch {}
      return updatedList;
    });

    // Broadcast across windows & tabs
    window.dispatchEvent(new CustomEvent('nagah_trainee_mutated', { detail: { traineeId, updates: normalizedUpdates } }));
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const ch = new BroadcastChannel('nagah_sync');
        ch.postMessage({ type: 'trainee_mutated', traineeId, updates: normalizedUpdates });
        ch.close();
      }
    } catch {}

    try {
      await api.updateTrainee(traineeId, normalizedUpdates);
      pendingUpdatesRef.current.delete(traineeId);
      return true;
    } catch (err: any) {
      console.warn('[Optimistic] Trainee update cloud sync deferred — retaining local value in syncOutbox:', err);
      try {
        offlineSyncQueue.enqueue(`/trainees/${traineeId}`, 'PUT', normalizedUpdates);
      } catch {}
      pendingUpdatesRef.current.delete(traineeId);
      showToast('تم حفظ التعديل محلياً وجدولته للمزامنة التلقائية', 'info');
      return true;
    }
  }, [showToast]);

  // 2. Optimistic Points Award / Deduction (Idempotent + Non-Destructive Local-First Sync)
  const recentPointGestureRef = useRef<{ signature: string; ts: number }>({ signature: '', ts: 0 });
  const addPointsOptimistic = useCallback(async (
    traineeIds: string[],
    points: number,
    reason: string,
    meta?: any
  ): Promise<boolean> => {
    if (!traineeIds || traineeIds.length === 0 || isNaN(points)) return false;
    const pVal = Number(points);
    const cleanReason = reason || 'نشاط تدريبي وتفاعل متميز';

    // Double-click / rapid duplicate gesture guard (within 900ms for identical targets & value unless explicit distinct operationId)
    const gestureSig = `${[...traineeIds].sort().join(',')}|${pVal}|${cleanReason}`;
    const nowMs = Date.now();
    if (
      !meta?.allowRapidRepeat &&
      recentPointGestureRef.current.signature === gestureSig &&
      nowMs - recentPointGestureRef.current.ts < 900
    ) {
      return true;
    }
    recentPointGestureRef.current = { signature: gestureSig, ts: nowMs };

    const operationId = String(
      meta?.operationId ||
      meta?.idempotencyKey ||
      `pts-${nowMs}-${Math.random().toString(36).slice(2, 7)}`
    );
    const idSet = new Set(traineeIds);

    traineeIds.forEach(id => pendingUpdatesRef.current.add(id));

    setTrainees(prev => {
      const updatedList = prev.map(t => {
        if (idSet.has(t.id) || (t.code && idSet.has(t.code))) {
          const current = Number(t.totalPoints !== undefined ? t.totalPoints : (t.points || 0));
          const nextTotal = Math.max(0, current + pVal);
          const nextStars = Math.max(0, Math.floor(nextTotal / 10));
          return { ...t, totalPoints: nextTotal, points: nextTotal, starsCount: nextStars };
        }
        return t;
      });
      try { localStorage.setItem('nagah_trainees', JSON.stringify(updatedList)); } catch {}
      window.dispatchEvent(new CustomEvent('nagah_points_mutated', { detail: { traineeIds, points: pVal, reason: cleanReason, operationId } }));
      return updatedList;
    });

    showToast(pVal > 0 ? `تمت إضافة ${pVal} نقطة بنجاح! 🌟` : `تم خصم ${Math.abs(pVal)} نقطة بنجاح`, 'success');

    const payload = {
      traineeIds,
      points: pVal,
      reason: cleanReason,
      ...meta,
      operationId,
      idempotencyKey: operationId
    };

    try {
      const result = await api.addPoints(payload);
      if (Array.isArray(result?.updatedTrainees) && result.updatedTrainees.length > 0) {
        const byId = new Map<string, { totalPoints: number; points: number; starsCount: number }>();
        const byCode = new Map<string, { totalPoints: number; points: number; starsCount: number }>();
        for (const ut of result.updatedTrainees) {
          if (ut.id) byId.set(ut.id, ut);
          if (ut.code) byCode.set(String(ut.code).toUpperCase(), ut);
        }
        setTrainees(prev => {
          const syncedList = prev.map(t => {
            const match = byId.get(t.id) || (t.code ? byCode.get(String(t.code).toUpperCase()) : undefined);
            if (!match) return t;
            return {
              ...t,
              totalPoints: match.totalPoints,
              points: match.points,
              starsCount: match.starsCount
            };
          });
          try { localStorage.setItem('nagah_trainees', JSON.stringify(syncedList)); } catch {}
          return syncedList;
        });
      }
      traineeIds.forEach(id => pendingUpdatesRef.current.delete(id));
      return true;
    } catch (err: any) {
      // Non-destructive local-first guarantee: NEVER roll back visible points to a stale snapshot!
      // Retain the local points as source of truth and persist the idempotent operation in syncOutbox.
      console.warn('[Optimistic] Cloud sync failed — retaining local points & queueing idempotent outbox op:', err);
      try {
        offlineSyncQueue.enqueue('/points/add', 'POST', payload, {
          idempotencyKey: `POST:/points/add:${operationId}`,
          entityType: 'points'
        });
      } catch {}
      traineeIds.forEach(id => pendingUpdatesRef.current.delete(id));
      return true;
    }
  }, [showToast]);

  // 3. Optimistic Trainee Creation
  const createTraineeOptimistic = useCallback(async (trainee: Trainee): Promise<boolean> => {
    if (!trainee.id) return false;
    pendingUpdatesRef.current.add(trainee.id);

    let previousSnapshot: Trainee[] = [];
    setTrainees(prev => {
      previousSnapshot = [...prev];
      const normNew = normalizeArabicFull(trainee.fullName);
      const newCode = (trainee.code || '').trim().toUpperCase();
      const filtered = prev.filter(t => 
        t.id !== trainee.id &&
        (!newCode || String(t.code || '').trim().toUpperCase() !== newCode) &&
        (!normNew || normalizeArabicFull(t.fullName) !== normNew)
      );
      const updatedList = deduplicateTraineeList([trainee, ...filtered]);
      try {
        localStorage.setItem('nagah_trainees', JSON.stringify(updatedList));
      } catch {}
      return updatedList;
    });

    try {
      const res: any = await api.createTrainee(trainee);
      const savedTrainee = res?.trainee || res;
      if (savedTrainee && savedTrainee.id) {
        setTrainees(prev => {
          const updatedList = deduplicateTraineeList(prev.map(t => (t.id === trainee.id ? { ...t, ...savedTrainee } : t)));
          try {
            localStorage.setItem('nagah_trainees', JSON.stringify(updatedList));
          } catch {}
          return updatedList;
        });
      }
      pendingUpdatesRef.current.delete(trainee.id);
      return true;
    } catch (err: any) {
      console.error('[Optimistic] Trainee create cloud sync failed:', err);
      setTrainees(previousSnapshot);
      try {
        localStorage.setItem('nagah_trainees', JSON.stringify(previousSnapshot));
      } catch {}
      pendingUpdatesRef.current.delete(trainee.id);
      showToast(err?.message || 'فشل حفظ المتدرب في الخادم والسحابة! يرجى إعادة المحاولة.', 'error');
      return false;
    }
  }, [showToast]);

  // 4. Optimistic Trainee Deletion
  const deleteTraineeOptimistic = useCallback(async (traineeId: string): Promise<boolean> => {
    if (!traineeId) return false;
    pendingUpdatesRef.current.add(traineeId);

    let previousSnapshot: Trainee[] = [];
    setTrainees(prev => {
      previousSnapshot = [...prev];
      const updatedList = prev.filter(t => t.id !== traineeId && t.code !== traineeId);
      try { localStorage.setItem('nagah_trainees', JSON.stringify(updatedList)); } catch {}
      return updatedList;
    });

    try {
      await api.deleteTrainee(traineeId);
      pendingUpdatesRef.current.delete(traineeId);
      return true;
    } catch (err: any) {
      console.warn('[Optimistic] Trainee delete sync failed, rolling back:', err);
      setTrainees(previousSnapshot);
      try { localStorage.setItem('nagah_trainees', JSON.stringify(previousSnapshot)); } catch {}
      pendingUpdatesRef.current.delete(traineeId);
      showToast('تعذر حذف المتدرب من السحابة', 'error');
      return false;
    }
  }, [showToast]);

  // 5. Optimistic Settings Update
  const updateSettingsOptimistic = useCallback(async (updates: Partial<CenterSettings>): Promise<boolean> => {
    let prevSettings = settings;
    setSettings(prev => {
      const next = prev ? { ...prev, ...updates } : updates as CenterSettings;
      try {
        if (next.logoUrl) localStorage.setItem('nagah_center_logo', next.logoUrl);
      } catch {}
      return next;
    });

    try {
      await api.updateSettings(updates);
      showToast('تم حفظ الإعدادات بنجاح في السحابة', 'success');
      return true;
    } catch (err: any) {
      console.warn('[Optimistic] Settings update failed, rolling back:', err);
      setSettings(prevSettings);
      showToast('تعذر حفظ الإعدادات في السحابة', 'error');
      return false;
    }
  }, [settings, showToast]);

  // 6. Optimistic Course Update
  const updateCourseOptimistic = useCallback(async (courseId: string, updates: Partial<Course>): Promise<boolean> => {
    let prevCourses: Course[] = [];
    setCourses(prev => {
      prevCourses = [...prev];
      const next = prev.map(c => c.id === courseId ? { ...c, ...updates } : c);
      try { localStorage.setItem('nagah_courses', JSON.stringify(next)); } catch {}
      return next;
    });

    try {
      await api.updateCourse(courseId, updates);
      return true;
    } catch (err: any) {
      console.warn('[Optimistic] Course update failed, rolling back:', err);
      setCourses(prevCourses);
      try { localStorage.setItem('nagah_courses', JSON.stringify(prevCourses)); } catch {}
      showToast('تعذر تحديث بيانات الدورة في السحابة', 'error');
      return false;
    }
  }, [showToast]);

  // 7. Optimistic Group Update
  const updateGroupOptimistic = useCallback(async (groupId: string, updates: Partial<Group>): Promise<boolean> => {
    let prevGroups: Group[] = [];
    setGroups(prev => {
      prevGroups = [...prev];
      const next = prev.map(g => g.id === groupId ? { ...g, ...updates } : g);
      try { localStorage.setItem('nagah_groups', JSON.stringify(next)); } catch {}
      return next;
    });

    try {
      await api.updateGroup(groupId, updates);
      return true;
    } catch (err: any) {
      console.warn('[Optimistic] Group update failed, rolling back:', err);
      setGroups(prevGroups);
      try { localStorage.setItem('nagah_groups', JSON.stringify(prevGroups)); } catch {}
      showToast('تعذر تحديث بيانات المجموعة في السحابة', 'error');
      return false;
    }
  }, [showToast]);

  // 8. Optimistic Trainer Update
  const updateTrainerOptimistic = useCallback(async (trainerId: string, updates: Partial<Trainer>): Promise<boolean> => {
    let prevTrainers: Trainer[] = [];
    setTrainers(prev => {
      prevTrainers = [...prev];
      const next = prev.map(t => t.id === trainerId ? { ...t, ...updates } : t);
      try { localStorage.setItem('nagah_trainers', JSON.stringify(next)); } catch {}
      return next;
    });

    try {
      await api.updateTrainer(trainerId, updates);
      return true;
    } catch (err: any) {
      console.warn('[Optimistic] Trainer update failed, rolling back:', err);
      setTrainers(prevTrainers);
      try { localStorage.setItem('nagah_trainers', JSON.stringify(prevTrainers)); } catch {}
      showToast('تعذر تحديث بيانات المدرب في السحابة', 'error');
      return false;
    }
  }, [showToast]);

  // =========================================================================
  // CORE DATA REFRESH & REAL-TIME LISTENERS
  // =========================================================================

  const refreshCoreData = useCallback(async (force = false) => {
    if (typeof document !== 'undefined' && document.hidden && !force) {
      return;
    }
    const hasStaffOrTrainerToken = Boolean(
      typeof window !== 'undefined' &&
      (sessionStorage.getItem('success_v7_token') ||
        localStorage.getItem('success_v7_token') ||
        localStorage.getItem('token') ||
        sessionStorage.getItem('nagah_trainer_portal_token') ||
        localStorage.getItem('nagah_trainer_portal_token'))
    );
    if (!hasStaffOrTrainerToken && !force) {
      return;
    }

    const now = Date.now();
    const lastFetch = (window as any).lastCoreDataFetchTime || 0;
    const currentTraineesCount = traineesCountRef.current;

    if (!force && currentTraineesCount > 0 && (now - lastFetch < 60000)) {
      return;
    }

    setIsLoadingData(currentTraineesCount === 0);
    try {
      const traineeParams = force ? { fresh: 'true' } : undefined;
      const [traineesRes, coursesRes, groupsRes, trainersRes] = await Promise.all([
        api.getTrainees(traineeParams).catch((e) => { console.warn('getTrainees failed:', e); return null; }),
        api.getCourses().catch((e) => { console.warn('getCourses failed:', e); return null; }),
        api.getGroups().catch((e) => { console.warn('getGroups failed:', e); return null; }),
        api.getTrainers().catch((e) => { console.warn('getTrainers failed:', e); return null; })
      ]);

      if (Array.isArray(traineesRes)) {
        setTrainees(prev => {
          const serverList = traineesRes;
          // Zero-count flash & local-first truth guard:
          // Never wipe or downgrade a populated local trainee roster if a transient/empty or minimal 3-trainee seed response arrives!
          if ((serverList.length === 0 && prev.length > 0) || (prev.length > 5 && serverList.length <= 5)) {
            return prev;
          }

          // Preserve local optimistic points/stars/paidAmount when local state has active outbox items or newer updatedAt
          const hasPendingPointsOutbox = (() => {
            try {
              return offlineSyncQueue
                .getQueue()
                .some((op) => op.status !== 'synced' && (op.entityType === 'points' || op.entityType === 'trainee' || op.entityType === 'grade'));
            } catch {
              return false;
            }
          })();

          const prevById = new Map<string, Trainee>();
          const prevByCode = new Map<string, Trainee>();
          for (const p of prev) {
            if (p?.id) prevById.set(p.id, p);
            if (p?.code) prevByCode.set(String(p.code).trim().toUpperCase(), p);
          }

          const merged = serverList.map((srv) => {
            const localMatch =
              (srv.id ? prevById.get(srv.id) : undefined) ||
              (srv.code ? prevByCode.get(String(srv.code).trim().toUpperCase()) : undefined);
            if (!localMatch) return srv;

            const localTs = Date.parse(String((localMatch as any).updatedAt || '')) || 0;
            const srvTs = Date.parse(String((srv as any).updatedAt || '')) || 0;
            const localPts = Number(localMatch.totalPoints !== undefined ? localMatch.totalPoints : (localMatch.points || 0));
            const srvPts = Number(srv.totalPoints !== undefined ? srv.totalPoints : (srv.points || 0));

            if ((hasPendingPointsOutbox && localPts !== srvPts) || (localTs > srvTs && localPts > srvPts)) {
              const bestStars = Math.max(Number(srv.starsCount || 0), Math.floor(localPts / 10));
              return {
                ...srv,
                totalPoints: localPts,
                points: localPts,
                starsCount: bestStars
              };
            }
            return srv;
          });

          // Apply pending optimistic updates if user modified any trainee locally
          pendingUpdatesRef.current.forEach((tId) => {
            const localT = prev.find(p => p.id === tId || p.code === tId);
            if (!localT) return;
            const idx = merged.findIndex(m => m.id === tId || m.code === tId);
            if (idx >= 0) merged[idx] = localT;
            else merged.unshift(localT);
          });

          // Preserve recently created/updated trainees (within 30s) in case refresh races with multi-instance sync
          const nowTs = Date.now();
          recentlyCreatedTraineesRef.current.forEach((entry, id) => {
            if (entry.expiresAt < nowTs) {
              recentlyCreatedTraineesRef.current.delete(id);
              return;
            }
            const existsInMerged = merged.some(m => m.id === id);
            if (!existsInMerged) {
              merged.unshift(entry.trainee);
            }
          });
          recentlyUpdatedTraineesRef.current.forEach((entry, id) => {
            if (entry.expiresAt < nowTs) {
              recentlyUpdatedTraineesRef.current.delete(id);
              return;
            }
            const idx = merged.findIndex(m => m.id === id);
            if (idx >= 0) {
              merged[idx] = { ...merged[idx], ...entry.trainee };
            } else {
              merged.unshift(entry.trainee);
            }
          });

          const deduped = deduplicateTraineeList(merged);
          try {
            localStorage.setItem('nagah_trainees', JSON.stringify(deduped));
          } catch {}

          return deduped;
        });
        (window as any).lastCoreDataFetchTime = Date.now();
      }
      if (Array.isArray(coursesRes)) {
        const cleanCourses = coursesRes.filter((c: any) => c && !PURGED_DEMO_COURSE_IDS.has(String(c.id || '').trim()) && !/^python basics$/i.test(String(c.name || '').trim()));
        setCourses(cleanCourses);
        try { localStorage.setItem('nagah_courses', JSON.stringify(cleanCourses)); } catch {}
      }
      if (Array.isArray(groupsRes)) {
        const cleanGroups = groupsRes.filter((g: any) => g && !PURGED_DEMO_GROUP_IDS.has(String(g.id || '').trim()) && !PURGED_DEMO_COURSE_IDS.has(String(g.courseId || '').trim()));
        setGroups(cleanGroups);
        try { localStorage.setItem('nagah_groups', JSON.stringify(cleanGroups)); } catch {}
      }
      if (Array.isArray(trainersRes)) {
        const cleanTrainers = trainersRes.filter((t: any) => t && !PURGED_DEMO_TRAINER_IDS.has(String(t.id || '').trim()));
        setTrainers(cleanTrainers);
        try { localStorage.setItem('nagah_trainers', JSON.stringify(cleanTrainers)); } catch {}
      }
    } catch (err) {
      console.error('Error refreshing core data:', err);
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  const refreshAll = useCallback(async () => {
    try {
      const safeCall = async <T,>(p: Promise<T>): Promise<T | null> => {
        try { return await p; } catch (e) { console.warn('[CenterContext] API fetch warning:', e); return null; }
      };

      const hasStaffToken = isAuthenticated || (
        typeof window !== 'undefined' &&
        Boolean(sessionStorage.getItem('success_v7_token') || localStorage.getItem('success_v7_token'))
      );

      const [branchesRes, settingsRes, notifsRes, sysRes, devRes] = await Promise.all([
        safeCall(api.getBranches()),
        safeCall(api.getSettings()),
        hasStaffToken ? safeCall(api.getNotifications()) : Promise.resolve(null),
        hasStaffToken ? safeCall(api.getSystemInfo()) : Promise.resolve(null),
        hasStaffToken ? safeCall(api.getDevices()) : Promise.resolve(null)
      ]);

      if (Array.isArray(branchesRes)) {
        setBranches(branchesRes);
      }
      if (settingsRes && typeof settingsRes === 'object' && !Array.isArray(settingsRes)) {
        const s = { ...settingsRes } as any;
        if (!s.logoUrl) {
          const cachedLogo = localStorage.getItem('nagah_custom_logo') || localStorage.getItem('nagah_center_logo');
          if (cachedLogo) {
            s.logoUrl = cachedLogo;
          }
        } else {
          localStorage.setItem('nagah_center_logo', s.logoUrl);
          localStorage.setItem('nagah_custom_logo', s.logoUrl);
        }
        setSettings(s);
      } else {
        const cachedLogo = localStorage.getItem('nagah_custom_logo') || localStorage.getItem('nagah_center_logo');
        if (cachedLogo) {
          setSettings({ logoUrl: cachedLogo } as any);
        }
      }
      if (notifsRes && Array.isArray(notifsRes.notifications)) {
        setNotifications(notifsRes.notifications);
      }
      if (sysRes?.serverIp) {
        setServerIp(sysRes.serverIp);
      }

      let onlineDevCount = 0;
      if (Array.isArray(devRes)) {
        const activeKeys = new Set<string>();
        const nowMs = Date.now();
        for (const d of devRes) {
          if (!d || !d.isOnline || d.connectionStatus === 'offline') continue;
          if (!(d.currentTraineeId || d.currentTraineeCode || d.currentTraineeName)) continue;
          if (d.networkScope === 'home_online' || d.isLabLan === false) continue;
          const src = String(d.portalSource || '').toLowerCase();
          if (src === 'student_portal' || src === 'exam_portal') continue;
          const roleNorm = String(d.appRole || d.role || '').toLowerCase();
          if (['nagah_tr', 'tr', 'teacher', 'trainer', 'admin', 'super_admin'].includes(roleNorm)) continue;
          if (d.lastHeartbeat && !d.wsOnline) {
            const hbMs = Date.parse(String(d.lastHeartbeat));
            if (Number.isFinite(hbMs) && hbMs > 0 && nowMs - hbMs > 6 * 60 * 1000) continue;
          }
          const key = String(d.currentTraineeCode || d.deviceId || d.id || '').trim().toUpperCase();
          if (key) activeKeys.add(key);
        }
        onlineDevCount = activeKeys.size;
      }

      // Reflect only currently connected online student lab LAN devices
      setLabAttendanceCount(onlineDevCount);
      setRefreshKey(k => k + 1);

      // Centralized core data refresh (served from server RAM/local disk with 0 forced Firestore scans)
      await refreshCoreData(false);
    } catch (err) {
      console.error('Error refreshing center data:', err);
    }
  }, [refreshCoreData]);

  const lastNotifFetchRef = React.useRef<number>(0);

  const refreshNotifications = useCallback(async (force = false) => {
    const hasToken =
      isAuthenticated ||
      (typeof window !== 'undefined' &&
        Boolean(sessionStorage.getItem('success_v7_token') || localStorage.getItem('success_v7_token')));
    if (!hasToken) return;
    const now = Date.now();
    // Allow immediate initial load; throttle only repeated passive refreshes (60s passive, 3s manual)
    if (!force && lastNotifFetchRef.current > 0 && now - lastNotifFetchRef.current < 60000) {
      return;
    }
    if (force && lastNotifFetchRef.current > 0 && now - lastNotifFetchRef.current < 3000) {
      return;
    }
    lastNotifFetchRef.current = now;
    try {
      const notifsRes = await api.getNotifications();
      if (notifsRes && Array.isArray(notifsRes.notifications)) {
        setNotifications(notifsRes.notifications);
      }
    } catch {
      lastNotifFetchRef.current = 0;
    }
  }, [isAuthenticated]);

  const markNotificationsRead = useCallback(async () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true, isRead: true })));
    try {
      await api.markNotificationsRead();
      lastNotifFetchRef.current = 0;
    } catch {}
  }, []);

  const markNotificationRead = useCallback(async (id: string) => {
    if (!id) return;
    setNotifications(prev => prev.map(n => (n.id === id ? { ...n, read: true, isRead: true } : n)));
    try {
      await api.markSingleNotificationRead(id);
    } catch {}
  }, []);

  const clearAllNotifications = useCallback(async () => {
    setNotifications([]);
    try {
      await api.clearAllNotifications();
      lastNotifFetchRef.current = 0;
    } catch {}
  }, []);

  const deleteNotification = useCallback(async (id: string) => {
    if (!id) return;
    setNotifications(prev => prev.filter(n => n.id !== id));
    try {
      await api.deleteNotification(id);
    } catch {}
  }, []);

  // Multi-Tab & Real-time Storage Listeners
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'nagah_trainees' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) setTrainees(parsed);
        } catch {}
      } else if (e.key === 'nagah_courses' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) setCourses(parsed);
        } catch {}
      } else if (e.key === 'nagah_groups' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) setGroups(parsed);
        } catch {}
      } else if (e.key === 'nagah_trainers' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) setTrainers(parsed);
        } catch {}
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // On-demand sync ONLY when user returns to tab / window focus (throttled to avoid redundant calls)
  useEffect(() => {
    const handleActiveResume = () => {
      if (document.hidden || document.visibilityState !== 'visible') return;
      const now = Date.now();
      const lastFetch = (window as any).lastCoreDataFetchTime || 0;
      // Only refresh if more than 10 minutes have passed since last fetch
      if (now - lastFetch > 600000) {
        refreshCoreData(false);
      }
    };

    window.addEventListener('focus', handleActiveResume);
    document.addEventListener('visibilitychange', handleActiveResume);

    return () => {
      window.removeEventListener('focus', handleActiveResume);
      document.removeEventListener('visibilitychange', handleActiveResume);
    };
  }, [refreshCoreData]);

  // Zero-quota notifications sync: NO background timers/intervals!
  // Fetches on initial open, when returning after >= 5 minutes, via instant BroadcastChannel events, or manual bell click.
  useEffect(() => {
    if (!isAuthenticated) return;

    const handleVisibleNotifs = () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      refreshNotifications(false);
    };

    let bc: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        bc = new BroadcastChannel('nagah_sync');
        bc.onmessage = (msg) => {
          if (msg?.data?.type === 'notifications_updated' || msg?.data?.type === 'homework_submitted' || msg?.data?.type === 'exam_submitted') {
            refreshNotifications(true);
          }
        };
      }
    } catch {}

    window.addEventListener('focus', handleVisibleNotifs);
    document.addEventListener('visibilitychange', handleVisibleNotifs);

    return () => {
      window.removeEventListener('focus', handleVisibleNotifs);
      document.removeEventListener('visibilitychange', handleVisibleNotifs);
      if (bc) {
        try { bc.close(); } catch {}
      }
    };
  }, [isAuthenticated, refreshNotifications]);

  useEffect(() => {
    const timer = setTimeout(() => {
      Promise.resolve(refreshAll())
        .then(() => {
          markRemoteSyncSeenNow();
          window.dispatchEvent(new CustomEvent('nagah_remote_synced'));
        })
        .catch(() => {});
    }, 250);
    return () => clearTimeout(timer);
  }, []);

  // Immediately fetch all center data once authenticated without needing a manual page refresh
  useEffect(() => {
    if (isAuthenticated && token && prevAuthTokenRef.current !== token) {
      prevAuthTokenRef.current = token;
      Promise.resolve(refreshAll())
        .then(() => {
          markRemoteSyncSeenNow();
          window.dispatchEvent(new CustomEvent('nagah_remote_synced'));
        })
        .catch(() => {});
      refreshCoreData(true);
    } else if (!isAuthenticated) {
      prevAuthTokenRef.current = null;
    }
  }, [isAuthenticated, token, refreshAll, refreshCoreData]);

  useEffect(() => {
    const onManualRemoteSync = () => {
      Promise.resolve(refreshAll())
        .then(() => {
          markRemoteSyncSeenNow();
          window.dispatchEvent(new CustomEvent('nagah_remote_synced'));
        })
        .catch(() => {});
    };
    window.addEventListener('nagah_manual_remote_sync', onManualRemoteSync);
    window.addEventListener('refresh-center-data', onManualRemoteSync);
    return () => {
      window.removeEventListener('nagah_manual_remote_sync', onManualRemoteSync);
      window.removeEventListener('refresh-center-data', onManualRemoteSync);
    };
  }, [refreshAll]);

  // Keyboard shortcut Ctrl+K for search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchOpen(open => !open);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const unreadNotifsCount = notifications.filter(n => !n.read && (n as any).isRead !== true).length;

  return (
    <CenterContext.Provider
      value={{
        branches,
        activeBranchId,
        setActiveBranchId,
        settings,
        notifications,
        unreadNotifsCount,
        toasts,
        showToast,
        removeToast,
        isSearchOpen,
        setIsSearchOpen,
        isAiModalOpen,
        setIsAiModalOpen,
        aiModalTab,
        setAiModalTab,
        openAiModal,
        printData,
        setPrintData,
        refreshAll,
        refreshNotifications,
        markNotificationsRead,
        markNotificationRead,
        clearAllNotifications,
        deleteNotification,
        refreshKey,
        serverIp,
        isTrainerLabActive,
        labAttendanceCount,
        selectedDate,
        setSelectedDate,
        showDateStatsModal,
        setShowDateStatsModal,
        toggleTrainerLabSession,

        // Exposing global core states
        trainees,
        setTrainees,
        courses,
        setCourses,
        groups,
        setGroups,
        trainers,
        setTrainers,
        isLoadingData,
        refreshCoreData,

        // Exposing optimistic mutation actions
        updateTraineeOptimistic,
        addPointsOptimistic,
        createTraineeOptimistic,
        deleteTraineeOptimistic,
        updateSettingsOptimistic,
        updateCourseOptimistic,
        updateGroupOptimistic,
        updateTrainerOptimistic
      }}
    >
      {children}
    </CenterContext.Provider>
  );
};

export const useCenter = () => {
  const context = useContext(CenterContext);
  if (!context) {
    throw new Error('useCenter must be used within a CenterProvider');
  }
  return context;
};
