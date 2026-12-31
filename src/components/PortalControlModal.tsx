import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Lock,
  Unlock,
  X,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Trash2,
  Wrench,
  Monitor,
  Users,
  UserCheck,
  GraduationCap,
  FilePlus,
  Globe,
  MessageSquare,
  Upload,
  BookOpen,
  ClipboardCheck,
  UserCog,
  Shield,
  HardDrive,
  Cloud,
  Plus
} from 'lucide-react';
import {
  ClientPortalControlState,
  ClientPortalFlags,
  ClientPortalPermissionFlags,
  ClientCloudFirewallConfig,
  ClientLabConnectionMode,
  fetchPortalControlApi,
  notifyPortalControlUpdated
} from '../hooks/usePortalControl';
import { buildNagahLanNetworkFixBat } from '../utils/lanNetworkFixBatGenerator';

interface PortalControlModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLabSynced?: (isOpen: boolean) => void;
  showToast?: (msg: string, type?: 'success' | 'error' | 'warning' | 'info') => void;
}

const PORTAL_ITEMS: Array<{ key: keyof ClientPortalFlags; label: string; icon: React.ReactNode }> = [
  { key: 'lab', label: 'المعمل', icon: <Monitor className="w-3.5 h-3.5" /> },
  { key: 'student', label: 'الطالب', icon: <GraduationCap className="w-3.5 h-3.5" /> },
  { key: 'parent', label: 'ولي الأمر', icon: <Users className="w-3.5 h-3.5" /> },
  { key: 'trainer', label: 'المدرب', icon: <UserCheck className="w-3.5 h-3.5" /> },
  { key: 'register', label: 'التسجيل', icon: <FilePlus className="w-3.5 h-3.5" /> },
  { key: 'wall', label: 'النجاح بوك', icon: <Globe className="w-3.5 h-3.5" /> }
];

const PERM_ITEMS: Array<{ key: keyof ClientPortalPermissionFlags; label: string; icon: React.ReactNode }> = [
  { key: 'allowWallPost', label: 'النشر', icon: <MessageSquare className="w-3.5 h-3.5" /> },
  { key: 'allowHomeworkSubmit', label: 'الواجبات', icon: <BookOpen className="w-3.5 h-3.5" /> },
  { key: 'allowMediaUpload', label: 'رفع الملفات', icon: <Upload className="w-3.5 h-3.5" /> },
  { key: 'allowExamStart', label: 'الاختبارات', icon: <ClipboardCheck className="w-3.5 h-3.5" /> },
  { key: 'allowRegistration', label: 'تسجيل جدد', icon: <FilePlus className="w-3.5 h-3.5" /> },
  { key: 'allowProfileEdit', label: 'تعديل الملف', icon: <UserCog className="w-3.5 h-3.5" /> }
];

function getAuthHeaders(): Record<string, string> {
  const token =
    sessionStorage.getItem('success_v7_token') ||
    localStorage.getItem('success_v7_token') ||
    localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
}

export const PortalControlModal: React.FC<PortalControlModalProps> = ({
  isOpen,
  onClose,
  onLabSynced,
  showToast
}) => {
  const [state, setState] = useState<ClientPortalControlState | null>(null);
  const [messageDraft, setMessageDraft] = useState('');
  const [invitedCodeDraft, setInvitedCodeDraft] = useState('');
  const [invitedDeviceDraft, setInvitedDeviceDraft] = useState('');
  const [saving, setSaving] = useState(false);

  const loadState = async () => {
    const fresh = await fetchPortalControlApi(true);
    if (fresh) {
      setState(fresh);
      setMessageDraft(fresh.maintenanceMessage || '');
    }
  };

  useEffect(() => {
    if (isOpen) loadState();
  }, [isOpen]);

  if (!isOpen) return null;

  const commitPatch = async (
    patch: {
      portals?: Partial<ClientPortalFlags>;
      permissions?: Partial<ClientPortalPermissionFlags>;
      labConnectionMode?: ClientLabConnectionMode;
      maintenanceMessage?: string;
      cloudFirewall?: Partial<ClientCloudFirewallConfig>;
    },
    successLabel: string
  ) => {
    setSaving(true);
    try {
      const res = await fetch('/api/system/portal-control', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(patch)
      });
      const data = await res.json();
      if (!res.ok || !data?.portals) {
        throw new Error(data?.error || 'تعذر حفظ التعديل');
      }
      setState(data);
      setMessageDraft(data.maintenanceMessage || '');
      notifyPortalControlUpdated(data);
      if (typeof patch.portals?.lab === 'boolean') {
        onLabSynced?.(patch.portals.lab);
      }
      showToast?.(successLabel, 'success');
    } catch (err: any) {
      showToast?.(err?.message || 'تعذر الحفظ', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleClearAttempts = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/system/portal-control/clear-attempts', {
        method: 'POST',
        headers: getAuthHeaders()
      });
      const data = await res.json();
      if (res.ok && data?.portals) {
        setState(data);
        notifyPortalControlUpdated(data);
        showToast?.('تم مسح سجل المحاولات', 'info');
      }
    } catch {
      showToast?.('تعذر المسح', 'error');
    } finally {
      setSaving(false);
    }
  };

  const totalAttempts = state?.totalBlockedAttempts || 0;
  const attemptsList = state?.blockedAttempts || [];

  return (
    <div
      className="fixed inset-0 z-[140] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3"
      dir="rtl"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90dvh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl text-xs"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-4 py-3 bg-white/95 dark:bg-slate-900/95 border-b border-slate-100 dark:border-slate-800 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                التحكم بالمعمل والبوابات
              </h3>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                ضغطة: التحكم • ضغطتين: المعمل فقط • ضغطة طويلة: فتح الكل
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={loadState}
              className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
              title="تحديث"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
              title="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 space-y-4">
          {/* Master Gateway Lease & Cloud Mirror Banner */}
          {(() => {
            const lease = state?.masterLease;
            const isLocalMaster = lease?.mode === 'local_gateway' && Number(lease?.expiresAt || 0) > Date.now();
            return (
              <div
                className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 text-[11px] font-bold ${
                  isLocalMaster
                    ? 'bg-emerald-50/90 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800/50 text-emerald-900 dark:text-emerald-100'
                    : 'bg-sky-50/90 dark:bg-sky-950/35 border-sky-200 dark:border-sky-800/50 text-sky-900 dark:text-sky-100'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  {isLocalMaster ? (
                    <HardDrive className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  ) : (
                    <Cloud className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                  )}
                  <span className="truncate">
                    {isLocalMaster
                      ? `بوابة الماستر المحلية متصلة (${lease?.hostLabel || 'جهاز الماستر'})`
                      : 'الوضع السحابي الاحتياطي نشط — الحفظ مؤمّن ومستمر'}
                  </span>
                </span>
                <span className="text-[10px] font-black shrink-0 px-2 py-0.5 rounded-lg bg-white/80 dark:bg-slate-900/80">
                  {isLocalMaster ? 'محلي أولاً' : 'سحابي'}
                </span>
              </div>
            );
          })()}

          {/* Lab Connection Mode Switcher (Auto Smart / Local LAN / Cloud) */}
          {(() => {
            const currentMode: ClientLabConnectionMode = state?.labConnectionMode || 'auto';
            const modes: Array<{
              id: ClientLabConnectionMode;
              label: string;
              hint: string;
              activeCls: string;
            }> = [
              {
                id: 'auto',
                label: 'ذكي (محلي ← سحابة)',
                hint: 'محلي فوراً لو السيرفر مفتوح، وسحابة تلقائياً لو جهاز المدرب مغلق',
                activeCls: 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
              },
              {
                id: 'local',
                label: 'محلي فقط (LAN)',
                hint: 'اتصال شبكي داخلي فقط بدون إنترنت',
                activeCls: 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
              },
              {
                id: 'cloud',
                label: 'سحابة (Cloud)',
                hint: 'توجيه أجهزة المعمل مباشرة للسحابة',
                activeCls: 'bg-sky-600 text-white border-sky-600 shadow-sm'
              }
            ];
            const activeInfo = modes.find((m) => m.id === currentMode) || modes[0];
            return (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-black text-slate-800 dark:text-slate-100 text-xs flex items-center gap-1.5">
                    <Monitor className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                    <span>وضع اتصال أجهزة المعمل</span>
                  </span>
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                    {currentMode === 'local' ? 'محلي فقط' : currentMode === 'cloud' ? 'سحابة مباشرة' : 'ذكي تلقائي'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {modes.map((m) => {
                    const isActive = currentMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        disabled={saving}
                        onClick={() =>
                          commitPatch(
                            { labConnectionMode: m.id },
                            `تم تحويل وضع اتصال المعمل إلى: ${m.label}`
                          )
                        }
                        className={`py-2 px-2 rounded-xl border text-[10.5px] font-black transition-all cursor-pointer disabled:opacity-60 ${
                          isActive
                            ? m.activeCls
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[10.5px] text-slate-600 dark:text-slate-400 leading-relaxed">
                  {activeInfo.hint}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    try {
                      const content = buildNagahLanNetworkFixBat(3000);
                      const blob = new Blob([content], { type: 'application/octet-stream' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = 'Nagah-LAN-Network-Fix.bat';
                      document.body.appendChild(a);
                      a.click();
                      document.body.removeChild(a);
                      URL.revokeObjectURL(url);
                      showToast?.(
                        'تم تنزيل أداة تهيئة الشبكة المحلية (Nagah-LAN-Network-Fix.bat) — شغّلها على جهاز المدرب وأجهزة الطلاب!',
                        'success'
                      );
                    } catch {
                      window.location.href = '/api/download/lan-network-fix-bat';
                    }
                  }}
                  className="w-full py-1.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[11px] flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  title="يضبط الشبكة كـ Private ويفتح المنفذ 3000 ويفعّل اكتشاف أجهزة المعمل تلقائياً بعد موافقة ويندوز"
                >
                  <Wrench className="w-3.5 h-3.5 shrink-0" />
                  <span>تنزيل أداة تهيئة وإصلاح الشبكة المحلية واكتشاف الأجهزة</span>
                </button>
              </div>
            );
          })()}

          {/* Quick Presets */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() =>
                commitPatch(
                  {
                    portals: { lab: true, student: true, parent: true, trainer: true, register: true, wall: true },
                    permissions: {
                      allowWallPost: true,
                      allowHomeworkSubmit: true,
                      allowMediaUpload: true,
                      allowExamStart: true,
                      allowRegistration: true,
                      allowProfileEdit: true
                    }
                  },
                  'تم فتح جميع البوابات والصلاحيات'
                )
              }
              className="py-2 px-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[11px] flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
            >
              <Unlock className="w-3.5 h-3.5" />
              <span>فتح الكل</span>
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() =>
                commitPatch(
                  {
                    portals: { lab: false, student: false, parent: false, trainer: false, register: false, wall: false }
                  },
                  'تم إغلاق المعمل وكل البوابات مؤقتاً'
                )
              }
              className="py-2 px-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-[11px] flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>قفل الكل</span>
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() =>
                commitPatch(
                  {
                    portals: { lab: !(state?.portals.lab ?? true) }
                  },
                  state?.portals.lab ? 'تم قفل المعمل فقط' : 'تم فتح المعمل'
                )
              }
              className="py-2 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-black text-[11px] flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>{state?.portals.lab === false ? 'فتح المعمل' : 'قفل المعمل'}</span>
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() =>
                commitPatch(
                  {
                    portals: { lab: true, student: true, parent: true, trainer: true, register: false, wall: true },
                    permissions: {
                      allowWallPost: false,
                      allowHomeworkSubmit: false,
                      allowMediaUpload: false,
                      allowExamStart: true,
                      allowRegistration: false,
                      allowProfileEdit: false
                    }
                  },
                  'تم تفعيل وضع القراءة فقط (إراحة المنصة)'
                )
              }
              className="py-2 px-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[11px] flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>قراءة فقط</span>
            </button>
          </div>

          {/* Individual Portals */}
          <div className="space-y-2">
            <h4 className="font-black text-slate-800 dark:text-slate-200 text-xs">حالة البوابات الخارجية</h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {PORTAL_ITEMS.map((item) => {
                const isOpenItem = state?.portals[item.key] !== false;
                return (
                  <button
                    key={item.key}
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      commitPatch(
                        { portals: { [item.key]: !isOpenItem } },
                        !isOpenItem ? `تم فتح ${item.label}` : `تم إغلاق ${item.label}`
                      )
                    }
                    className={`p-2.5 rounded-xl border font-bold flex items-center justify-between gap-2 transition-all cursor-pointer disabled:opacity-60 ${
                      isOpenItem
                        ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200'
                        : 'bg-rose-50 dark:bg-rose-950/40 border-rose-400 dark:border-rose-700 text-rose-800 dark:text-rose-200'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      {item.icon}
                      <span>{item.label}</span>
                    </span>
                    <span className="text-[10px] font-black">{isOpenItem ? 'مفتوح' : 'مغلق'}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Granular Permissions */}
          <div className="space-y-2">
            <h4 className="font-black text-slate-800 dark:text-slate-200 text-xs">صلاحيات الطلاب والزوار</h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {PERM_ITEMS.map((item) => {
                const allowed = state?.permissions[item.key] !== false;
                return (
                  <button
                    key={item.key}
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      commitPatch(
                        { permissions: { [item.key]: !allowed } },
                        !allowed ? `تم السماح بـ ${item.label}` : `تم إيقاف ${item.label}`
                      )
                    }
                    className={`p-2 rounded-xl border font-bold flex items-center justify-between gap-1.5 transition-all cursor-pointer disabled:opacity-60 ${
                      allowed
                        ? 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                        : 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 dark:border-amber-700 text-amber-800 dark:text-amber-200'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      {item.icon}
                      <span className="text-[11px]">{item.label}</span>
                    </span>
                    {allowed ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cloud Firewall (Invited Devices / Student Codes Gate) */}
          {(() => {
            const fw = state?.cloudFirewall || {
              enabled: false,
              allowRegisteredStudents: true,
              invitedDeviceIds: [],
              invitedStudentCodes: []
            };
            const addInvitedCode = () => {
              const cleaned = invitedCodeDraft.trim().toUpperCase();
              if (!cleaned) return;
              const nextCodes = Array.from(new Set([...(fw.invitedStudentCodes || []), cleaned]));
              setInvitedCodeDraft('');
              commitPatch({ cloudFirewall: { ...fw, invitedStudentCodes: nextCodes } }, `تمت إضافة الكود ${cleaned} لقائمة السماح`);
            };
            const removeInvitedCode = (code: string) => {
              const nextCodes = (fw.invitedStudentCodes || []).filter((c) => c !== code);
              commitPatch({ cloudFirewall: { ...fw, invitedStudentCodes: nextCodes } }, `تمت إزالة ${code}`);
            };
            const addInvitedDevice = () => {
              const cleaned = invitedDeviceDraft.trim();
              if (!cleaned) return;
              const nextDevs = Array.from(new Set([...(fw.invitedDeviceIds || []), cleaned]));
              setInvitedDeviceDraft('');
              commitPatch({ cloudFirewall: { ...fw, invitedDeviceIds: nextDevs } }, `تمت إضافة الجهاز ${cleaned} لقائمة السماح`);
            };
            const removeInvitedDevice = (devId: string) => {
              const nextDevs = (fw.invitedDeviceIds || []).filter((d) => d !== devId);
              commitPatch({ cloudFirewall: { ...fw, invitedDeviceIds: nextDevs } }, `تمت إزالة الجهاز ${devId}`);
            };
            return (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-black text-slate-800 dark:text-slate-100 text-xs">
                    <Shield className={`w-4 h-4 ${fw.enabled ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'}`} />
                    <span>جدار الحماية السحابي (قائمة الدعوة فقط)</span>
                  </div>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      commitPatch(
                        { cloudFirewall: { ...fw, enabled: !fw.enabled } },
                        !fw.enabled ? 'تم تفعيل فلتر الحماية السحابي' : 'تم إيقاف فلتر الحماية السحابي'
                      )
                    }
                    className={`px-2.5 py-1 rounded-lg font-black text-[10px] cursor-pointer disabled:opacity-60 ${
                      fw.enabled
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {fw.enabled ? 'مفعّل' : 'متوقف'}
                  </button>
                </div>

                {fw.enabled && (
                  <div className="space-y-2 pt-1 border-t border-slate-200/80 dark:border-slate-800">
                    <label className="flex items-center justify-between gap-2 cursor-pointer text-[11px] font-bold text-slate-700 dark:text-slate-300">
                      <span>السماح تلقائياً للطلاب المسجلين بالمركز</span>
                      <input
                        type="checkbox"
                        checked={fw.allowRegisteredStudents !== false}
                        onChange={(e) =>
                          commitPatch(
                            { cloudFirewall: { ...fw, allowRegisteredStudents: e.target.checked } },
                            e.target.checked ? 'تم السماح للطلاب المسجلين' : 'تم حصر الدخول على المدعوين فقط'
                          )
                        }
                        className="accent-indigo-600 w-4 h-4"
                      />
                    </label>

                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={invitedCodeDraft}
                        onChange={(e) => setInvitedCodeDraft(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && addInvitedCode()}
                        placeholder="أضف كود طالب مدعو (مثل ST-101)..."
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] outline-none"
                      />
                      <button
                        type="button"
                        disabled={saving || !invitedCodeDraft.trim()}
                        onClick={addInvitedCode}
                        className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <Plus className="w-3 h-3" />
                        <span>إضافة</span>
                      </button>
                    </div>
                    {(fw.invitedStudentCodes || []).length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {fw.invitedStudentCodes.map((code) => (
                          <button
                            key={code}
                            type="button"
                            onClick={() => removeInvitedCode(code)}
                            className="px-2 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-200 text-[10px] font-mono font-bold flex items-center gap-1 cursor-pointer hover:bg-rose-100 hover:text-rose-700"
                            title="إزالة"
                          >
                            <span>{code}</span>
                            <X className="w-2.5 h-2.5" />
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={invitedDeviceDraft}
                        onChange={(e) => setInvitedDeviceDraft(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && addInvitedDevice()}
                        placeholder="أضف معرف جهاز مسموح (مثل LAB-PC-101)..."
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] outline-none"
                      />
                      <button
                        type="button"
                        disabled={saving || !invitedDeviceDraft.trim()}
                        onClick={addInvitedDevice}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        <Plus className="w-3 h-3" />
                        <span>جهاز</span>
                      </button>
                    </div>
                    {(fw.invitedDeviceIds || []).length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {fw.invitedDeviceIds.map((devId) => (
                          <button
                            key={devId}
                            type="button"
                            onClick={() => removeInvitedDevice(devId)}
                            className="px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-[10px] font-mono font-bold flex items-center gap-1 cursor-pointer hover:bg-rose-100 hover:text-rose-700"
                            title="إزالة"
                          >
                            <span>{devId}</span>
                            <X className="w-2.5 h-2.5" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Maintenance Message */}
          <div className="space-y-1.5">
            <label className="block font-bold text-slate-700 dark:text-slate-300 text-[11px]">
              رسالة الإغلاق المؤقت للزوار
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={messageDraft}
                onChange={(e) => setMessageDraft(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs outline-none focus:border-amber-500"
                placeholder="مثال: المنصة في صيانة مؤقتة..."
              />
              <button
                type="button"
                disabled={saving}
                onClick={() => commitPatch({ maintenanceMessage: messageDraft }, 'تم حفظ الرسالة')}
                className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs cursor-pointer shrink-0 disabled:opacity-60"
              >
                حفظ
              </button>
            </div>
          </div>

          {/* Blocked Attempts Log */}
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-black text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <AlertTriangle className={`w-3.5 h-3.5 ${totalAttempts > 0 ? 'text-rose-500' : 'text-slate-400'}`} />
                <span>محاولات الدخول أثناء الإغلاق ({totalAttempts})</span>
              </span>
              {totalAttempts > 0 && (
                <button
                  type="button"
                  onClick={handleClearAttempts}
                  className="text-[10px] font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1 cursor-pointer hover:underline"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>مسح</span>
                </button>
              )}
            </div>
            {attemptsList.length === 0 ? (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                لا توجد محاولات دخول مرفوضة حالياً.
              </p>
            ) : (
              <div className="max-h-28 overflow-y-auto space-y-1">
                {attemptsList.slice().reverse().slice(0, 10).map((entry, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 text-[10px]"
                  >
                    <span className="font-bold text-rose-700 dark:text-rose-300 truncate">
                      {entry.portal} — {entry.action}
                      {entry.userHint ? ` (${entry.userHint})` : ''}
                    </span>
                    <span className="text-slate-400 font-mono shrink-0">
                      {new Date(entry.timestamp).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
