import React, { useEffect, useState, useCallback } from 'react';
import {
  Monitor,
  Wifi,
  WifiOff,
  RefreshCw,
  Plus,
  Lock,
  Unlock,
  RotateCcw,
  Power,
  Send,
  Download,
  Trash2,
  Settings2,
  Copy,
  Check,
  KeyRound,
  Building2,
  Globe,
  AlertTriangle,
  CheckCircle2,
  PauseCircle,
  PlayCircle,
  Clock,
  UserPlus,
  UserCheck,
  Sparkles,
  History,
  Gauge,
  FileText,
  SlidersHorizontal,
  Pencil
} from 'lucide-react';
import { Branch } from '../../types';
import { LabAgentInstallerModal } from '../lab/LabAgentInstallerModal';
import { LogoUpdateProgressRing } from '../LogoUpdateProgressRing';

interface BranchLabManagementPanelProps {
  branches: Branch[];
  onToast?: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}

function getAuthHeaders(): Record<string, string> {
  const token =
    typeof localStorage !== 'undefined'
      ? localStorage.getItem('nagah_auth_token') ||
        localStorage.getItem('success_v7_token') ||
        localStorage.getItem('token') ||
        ''
      : '';
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
}

const TEMP_ROLE_OPTIONS = [
  { id: 'student_trial', label: 'تجربة (مؤقت)', roleType: 'student', passMode: 'standard_trial' },
  { id: 'one_lecture', label: 'حضور محاضرة واحدة', roleType: 'student', passMode: 'one_lecture' },
  { id: 'temp_pc', label: 'استخدام جهاز مؤقت', roleType: 'temp_lab_user', passMode: 'temp_pc' },
  { id: 'trainer', label: 'مدرب مؤقت', roleType: 'trainer', passMode: 'standard_trial' },
  { id: 'accountant', label: 'محاسب مؤقت', roleType: 'accountant', passMode: 'standard_trial' },
  { id: 'parent', label: 'ولي أمر مؤقت', roleType: 'parent', passMode: 'standard_trial' }
] as const;

export const BranchLabManagementPanel: React.FC<BranchLabManagementPanelProps> = ({
  branches,
  onToast
}) => {
  const [selectedBranchId, setSelectedBranchId] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'devices' | 'temp' | 'advanced'>('devices');
  const [advSection, setAdvSection] = useState<'policy' | 'gateway' | 'conflicts' | 'quota' | 'audit'>('policy');

  const [overview, setOverview] = useState<any>(null);
  const [quotaSummary, setQuotaSummary] = useState<any>(null);
  const [branchProfiles, setBranchProfiles] = useState<any[]>([]);
  const [gatewaySessions, setGatewaySessions] = useState<any[]>([]);
  const [sandboxAccounts, setSandboxAccounts] = useState<any[]>([]);
  const [syncConflicts, setSyncConflicts] = useState<any[]>([]);
  const [groupsList, setGroupsList] = useState<any[]>([]);
  const [activeGroupContext, setActiveGroupContext] = useState<{ activeGroup?: any; todayGroups?: any[] } | null>(null);
  const [loading, setLoading] = useState(false);
  const [installerOpen, setInstallerOpen] = useState(false);

  // Device registration
  const [showRegisterForm, setShowRegisterForm] = useState(false);
  const [newMachineName, setNewMachineName] = useState('');
  const [newLabName, setNewLabName] = useState('معمل 1');
  const [newBranchId, setNewBranchId] = useState(branches[0]?.id || 'branch-1');
  const [newAppRole, setNewAppRole] = useState<'nagah_lab' | 'nagah_tr' | 'nagah'>('nagah_lab');
  const [issuedCredentials, setIssuedCredentials] = useState<{ deviceId: string; deviceToken: string } | null>(null);
  const [copiedToken, setCopiedToken] = useState(false);
  const [editingDeviceId, setEditingDeviceId] = useState<string | null>(null);
  const [editingDeviceName, setEditingDeviceName] = useState<string>('');
  const [savingRename, setSavingRename] = useState(false);

  // Branch setup
  const [showBranchProvision, setShowBranchProvision] = useState(false);
  const [provBranchName, setProvBranchName] = useState('');
  const [provMode, setProvMode] = useState<'local' | 'cloud' | 'dual'>('dual');
  const [provLocalUrl, setProvLocalUrl] = useState('http://192.168.1.100:3000');
  const [issuedBranchProvision, setIssuedBranchProvision] = useState<{
    branchId: string;
    branchName: string;
    branchApiKey: string;
  } | null>(null);

  // Streamlined Temporary Access State
  const [tempChoice, setTempChoice] = useState<string>('one_lecture');
  const [tempGroupId, setTempGroupId] = useState<string>('auto');
  const [tempMinutes, setTempMinutes] = useState<number>(180);
  const [tempTrainerPct, setTempTrainerPct] = useState<number>(40);
  const [tempRequireApproval, setTempRequireApproval] = useState<boolean>(false);
  const [creatingTemp, setCreatingTemp] = useState(false);
  const [issuedSandbox, setIssuedSandbox] = useState<any>(null);
  const [copiedCode, setCopiedCode] = useState<string>('');
  const [promotingCode, setPromotingCode] = useState<string>('');
  const [expandedTempId, setExpandedTempId] = useState<string | null>(null);
  const [quickUnlock, setQuickUnlock] = useState<{
    code: string;
    enabled: boolean;
    label: string;
    maintenanceCode: string;
    maintenanceEnabled: boolean;
    testCode: string;
    testEnabled: boolean;
    allowTrainerCodeOnlyUnlock: boolean;
    usageCount: number;
  } | null>(null);
  const [quickUnlockInput, setQuickUnlockInput] = useState<string>('');
  const [testUnlockInput, setTestUnlockInput] = useState<string>('');
  const [maintUnlockInput, setMaintUnlockInput] = useState<string>('');
  const [savingQuickUnlock, setSavingQuickUnlock] = useState<boolean>(false);

  // Remote Lab Lock Pause state (1h / today / manual / resume)
  const [lockPause, setLockPause] = useState<{
    active: boolean;
    mode: '1h' | 'today' | 'manual';
    until: string | null;
    branchId: string;
    updatedByName?: string;
  } | null>(null);
  const [savingLockPause, setSavingLockPause] = useState<boolean>(false);

  // Quick device notify text
  const [notifyText, setNotifyText] = useState('');

  // Advanced tab state
  const [policyForm, setPolicyForm] = useState<any>(null);
  const [savingPolicy, setSavingPolicy] = useState(false);
  const [allowTrainerPortalInLab, setAllowTrainerPortalInLab] = useState<boolean>(false);
  const [savingLabPortalToggle, setSavingLabPortalToggle] = useState<boolean>(false);
  const [gwBranchId, setGwBranchId] = useState(branches[0]?.id || 'branch-1');
  const [gwLabId, setGwLabId] = useState('lab-1');
  const [gwTargetDeviceId, setGwTargetDeviceId] = useState('');

  useEffect(() => {
    if (branches.length > 0 && !branches.some((b) => b.id === newBranchId)) {
      setNewBranchId(branches[0].id);
      setGwBranchId(branches[0].id);
    }
  }, [branches, newBranchId]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, qRes, bpRes, gwRes, sbRes, cfRes, grpRes, stRes, quRes, lpRes] = await Promise.all([
        fetch(`/api/lab-agents/overview?branchId=${encodeURIComponent(selectedBranchId)}&refresh=1`, { headers: getAuthHeaders() })
          .then((r) => r.json())
          .catch(() => null),
        fetch('/api/quota/summary', { headers: getAuthHeaders() }).then((r) => r.json()).catch(() => null),
        fetch('/api/branches/profiles', { headers: getAuthHeaders() }).then((r) => r.json()).catch(() => null),
        fetch('/api/remote-gateway/session', { headers: getAuthHeaders() }).then((r) => r.json()).catch(() => null),
        fetch(`/api/temp-access?branchId=${encodeURIComponent(selectedBranchId)}`, { headers: getAuthHeaders() })
          .then((r) => r.json())
          .catch(() => null),
        fetch(`/api/sync/conflicts?branchId=${encodeURIComponent(selectedBranchId)}`, { headers: getAuthHeaders() })
          .then((r) => r.json())
          .catch(() => null),
        fetch('/api/groups', { headers: getAuthHeaders() }).then((r) => r.json()).catch(() => null),
        fetch('/api/settings', { headers: getAuthHeaders() }).then((r) => r.json()).catch(() => null),
        fetch('/api/temp-access/quick-unlock', { headers: getAuthHeaders() }).then((r) => r.json()).catch(() => null),
        fetch(`/api/lab-agents/lock-pause?branchId=${encodeURIComponent(selectedBranchId)}`, { headers: getAuthHeaders() })
          .then((r) => r.json())
          .catch(() => null)
      ]);
      if (ovRes?.success) {
        setOverview((prev: any) => {
          const nextDevices = Array.isArray(ovRes.devices) ? ovRes.devices : [];
          if (nextDevices.length === 0 && Array.isArray(prev?.devices) && prev.devices.length > 0) {
            return { ...ovRes, devices: prev.devices };
          }
          return ovRes;
        });
        setPolicyForm((prev: any) => prev || ovRes.policy);
      }
      if (qRes?.success) setQuotaSummary(qRes);
      if (bpRes?.success && Array.isArray(bpRes.profiles)) setBranchProfiles(bpRes.profiles);
      if (gwRes?.success && Array.isArray(gwRes.sessions)) setGatewaySessions(gwRes.sessions);
      if (sbRes?.success) {
        setSandboxAccounts(Array.isArray(sbRes.accounts) ? sbRes.accounts : []);
        if (sbRes.activeGroupContext) setActiveGroupContext(sbRes.activeGroupContext);
      }
      if (cfRes?.success && Array.isArray(cfRes.conflicts)) setSyncConflicts(cfRes.conflicts);
      if (Array.isArray(grpRes)) setGroupsList(grpRes);
      else if (Array.isArray(grpRes?.groups)) setGroupsList(grpRes.groups);
      if (stRes && typeof stRes === 'object') {
        setAllowTrainerPortalInLab(stRes.allowTrainerStudentPortalInLab === true);
      }
      if (quRes?.success && quRes.quickUnlock) {
        setQuickUnlock(quRes.quickUnlock);
        setQuickUnlockInput(quRes.quickUnlock.code || 'X900');
        setTestUnlockInput(quRes.quickUnlock.testCode || 'X800');
        setMaintUnlockInput(quRes.quickUnlock.maintenanceCode || 'X700');
      }
      if (lpRes?.success && lpRes.lockPause) {
        setLockPause(lpRes.lockPause);
      }
    } catch {
      onToast?.('تعذر تحميل بيانات المعامل', 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedBranchId, onToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSetLockPause = async (active: boolean, mode: '1h' | 'today' | 'manual', relockNow = false) => {
    setSavingLockPause(true);
    try {
      const res = await fetch('/api/lab-agents/lock-pause', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          active,
          mode,
          branchId: selectedBranchId,
          relockNow
        })
      }).then((r) => r.json());
      if (res?.success && res.lockPause) {
        setLockPause(res.lockPause);
        const label = active
          ? (mode === '1h' ? 'تم إيقاف القفل لمدة ساعة' : mode === 'today' ? 'تم إيقاف القفل لنهاية اليوم' : 'تم إيقاف القفل لحين إعادة التفعيل')
          : 'تم إعادة تفعيل قفل المعمل';
        onToast?.(label, active ? 'warning' : 'success');
      } else {
        onToast?.(res?.error || 'تعذر تحديث حالة القفل', 'error');
      }
    } catch {
      onToast?.('تعذر الاتصال بالخادم', 'error');
    } finally {
      setSavingLockPause(false);
    }
  };

  const copyValue = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedCode(key);
    setTimeout(() => setCopiedCode(''), 1800);
  };

  const handleUpdateQuickUnlock = async (patch: {
    code?: string;
    enabled?: boolean;
    rotate?: boolean;
    maintenanceCode?: string;
    maintenanceEnabled?: boolean;
    testCode?: string;
    testEnabled?: boolean;
    allowTrainerCodeOnlyUnlock?: boolean;
    rotateTarget?: 'quick' | 'maintenance' | 'test';
  }) => {
    setSavingQuickUnlock(true);
    try {
      const res = await fetch('/api/temp-access/quick-unlock', {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(patch)
      }).then((r) => r.json());
      if (res?.success && res.quickUnlock) {
        const q = res.quickUnlock;
        setQuickUnlock(q);
        setQuickUnlockInput(q.code || 'X900');
        setTestUnlockInput(q.testCode || 'X800');
        setMaintUnlockInput(q.maintenanceCode || 'X700');
        onToast?.(
          patch.rotateTarget === 'maintenance'
            ? `تم تحديث كود الصيانة إلى ${q.maintenanceCode}`
            : patch.rotateTarget === 'test'
            ? `تم تحديث كود الاختبار إلى ${q.testCode}`
            : patch.rotate || patch.rotateTarget === 'quick'
            ? `تم تحديث كود الفتح السريع إلى ${q.code}`
            : 'تم حفظ إعدادات أكواد المعمل الدائمة بنجاح',
          'success'
        );
      } else {
        onToast?.(res?.error || 'تعذر تحديث الكود الدائم', 'error');
      }
    } catch {
      onToast?.('تعذر الاتصال بالخادم', 'error');
    } finally {
      setSavingQuickUnlock(false);
    }
  };

  // --- Actions ---
  const handleRegisterDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMachineName.trim()) {
      onToast?.('أدخل اسم الجهاز أولاً', 'warning');
      return;
    }
    const branch = branches.find((b) => b.id === newBranchId);
    const matchedProfile = branchProfiles.find((b) => b.branchId === newBranchId);
    try {
      const res = await fetch('/api/lab-agents/register', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          machineName: newMachineName.trim(),
          branchId: newBranchId,
          branchName: branch?.name || newBranchId,
          branchApiKey: matchedProfile?.branchApiKey,
          labName: newLabName.trim() || 'معمل 1',
          appRole: newAppRole
        })
      }).then((r) => r.json());
      if (res?.success && res.deviceToken) {
        setIssuedCredentials({ deviceId: res.device.deviceId, deviceToken: res.deviceToken });
        setNewMachineName('');
        setShowRegisterForm(false);
        onToast?.(`تم تسجيل ${res.device.machineName}`, 'success');
        loadAll();
      } else {
        onToast?.(res?.error || 'فشل تسجيل الجهاز', 'error');
      }
    } catch {
      onToast?.('تعذر الاتصال بالخادم', 'error');
    }
  };

  const handleProvisionBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!provBranchName.trim()) {
      onToast?.('أدخل اسم الفرع أولاً', 'warning');
      return;
    }
    try {
      const res = await fetch('/api/branches/provision', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          branchName: provBranchName.trim(),
          connectionMode: provMode,
          localServerUrl: provLocalUrl.trim() || undefined
        })
      }).then((r) => r.json());
      if (res?.success && res.branch) {
        setIssuedBranchProvision({
          branchId: res.branch.branchId,
          branchName: res.branch.branchName,
          branchApiKey: res.branchApiKey
        });
        setProvBranchName('');
        setShowBranchProvision(false);
        onToast?.(`تم تجهيز ${res.branch.branchName}`, 'success');
        loadAll();
      } else {
        onToast?.(res?.error || 'تعذر تجهيز الفرع', 'error');
      }
    } catch {
      onToast?.('تعذر الاتصال بالخادم', 'error');
    }
  };

  const handleCreateQuickTemp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creatingTemp) return;
    setCreatingTemp(true);
    try {
      const chosenOpt = TEMP_ROLE_OPTIONS.find((o) => o.id === tempChoice) || TEMP_ROLE_OPTIONS[1];
      const fallbackBranchId =
        selectedBranchId !== 'all'
          ? selectedBranchId
          : activeGroupContext?.activeGroup?.branchId || branches[0]?.id || 'branch-1';

      const res = await fetch('/api/temp-access', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          roleType: chosenOpt.roleType,
          passMode: chosenOpt.passMode,
          branchId: fallbackBranchId,
          groupId: tempGroupId,
          expiresInMinutes: tempMinutes,
          requireAdminApproval: tempRequireApproval,
          ...(chosenOpt.roleType === 'trainer' ? { trainerSharePercentage: Number(tempTrainerPct) } : {})
        })
      }).then((r) => r.json());

      if (res?.success && res.account) {
        setIssuedSandbox(res.account);
        onToast?.(`تم إنشاء الكود: ${res.account.code}`, 'success');
        loadAll();
      } else {
        onToast?.(res?.error || 'تعذر إنشاء الكود', 'error');
      }
    } catch {
      onToast?.('تعذر الاتصال بالخادم', 'error');
    } finally {
      setCreatingTemp(false);
    }
  };

  const handlePromoteToPermanent = async (code: string) => {
    setPromotingCode(code);
    try {
      const res = await fetch(`/api/temp-access/${encodeURIComponent(code)}/promote-student`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({})
      }).then((r) => r.json());
      if (res?.success) {
        onToast?.(`تم التحويل إلى كود طالب دائم: ${res.permanentCode}`, 'success');
        loadAll();
      } else {
        onToast?.(res?.error || 'تعذر تحويل الطالب — تأكد من دخوله وتسجيل اسمه أولاً', 'warning');
      }
    } catch {
      onToast?.('تعذر الاتصال بالخادم', 'error');
    } finally {
      setPromotingCode('');
    }
  };

  const handleToggleTempAccess = async (code: string, nextStatus: 'active' | 'disabled') => {
    try {
      const res = await fetch(`/api/temp-access/${encodeURIComponent(code)}/toggle`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ status: nextStatus })
      }).then((r) => r.json());
      if (res?.success) {
        onToast?.(nextStatus === 'disabled' ? `تم إيقاف ${code}` : `تم تفعيل ${code}`, 'info');
        loadAll();
      }
    } catch {
      onToast?.('تعذر تعديل الحالة', 'error');
    }
  };

  const handleApproveTempAccess = async (code: string, decision: 'approved' | 'rejected') => {
    try {
      const res = await fetch(`/api/temp-access/${encodeURIComponent(code)}/approve`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ decision })
      }).then((r) => r.json());
      if (res?.success) {
        onToast?.(decision === 'approved' ? `تم قبول ${code}` : `تم رفض ${code}`, 'success');
        loadAll();
      }
    } catch {
      onToast?.('تعذر تنفيذ العملية', 'error');
    }
  };

  const handleExtendTempAccess = async (code: string, extendMinutes = 60) => {
    try {
      const res = await fetch(`/api/temp-access/${encodeURIComponent(code)}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ extendMinutes })
      }).then((r) => r.json());
      if (res?.success) {
        onToast?.(`تم تمديد ${code} ساعة إضافية`, 'success');
        loadAll();
      }
    } catch {
      onToast?.('تعذر التمديد', 'error');
    }
  };

  const handleRevokeSandbox = async (code: string) => {
    try {
      const res = await fetch(`/api/temp-access/${encodeURIComponent(code)}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      }).then((r) => r.json());
      if (res?.success) {
        onToast?.(`تم إلغاء الكود ${code}`, 'info');
        loadAll();
      }
    } catch {
      onToast?.('تعذر إلغاء الكود', 'error');
    }
  };

  const handleSendCommand = async (deviceId: string, type: string, payload: Record<string, any> = {}) => {
    try {
      const res = await fetch(`/api/lab-agents/${encodeURIComponent(deviceId)}/commands`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ type, payload })
      }).then((r) => r.json());
      if (res?.success) {
        onToast?.('تم إرسال الأمر للجهاز', 'success');
        loadAll();
      } else {
        onToast?.(res?.error || 'فشل إرسال الأمر', 'error');
      }
    } catch {
      onToast?.('تعذر الاتصال بالخادم', 'error');
    }
  };

  const handleDeleteDevice = async (deviceId: string) => {
    try {
      const res = await fetch(`/api/lab-agents/${encodeURIComponent(deviceId)}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      }).then((r) => r.json());
      if (res?.success) {
        onToast?.('تم حذف الجهاز نهائياً من قائمة المعمل', 'success');
        loadAll();
      } else {
        onToast?.(res?.error || 'تعذر حذف الجهاز', 'error');
      }
    } catch {
      onToast?.('تعذر الاتصال بالخادم لحذف الجهاز', 'error');
    }
  };

  const handleRenameDevice = async (deviceId: string) => {
    const trimmed = editingDeviceName.trim();
    if (!trimmed) return;
    setSavingRename(true);
    try {
      const res = await fetch(`/api/lab-agents/${encodeURIComponent(deviceId)}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ machineName: trimmed, labSeatLabel: trimmed })
      }).then((r) => r.json());
      if (res?.success) {
        onToast?.('تم تحديث اسم الجهاز بنجاح', 'success');
        setEditingDeviceId(null);
        setEditingDeviceName('');
        loadAll();
      } else {
        onToast?.(res?.error || 'تعذر تحديث الاسم', 'error');
      }
    } catch {
      onToast?.('تعذر الاتصال بالخادم', 'error');
    } finally {
      setSavingRename(false);
    }
  };

  const handleBroadcastUpdate = async () => {
    try {
      const res = await fetch('/api/lab-agents/broadcast-update', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ branchId: selectedBranchId })
      }).then((r) => r.json());
      if (res?.success) {
        onToast?.(`تم إرسال التحديث إلى ${res.count} جهاز`, 'success');
        loadAll();
      }
    } catch {
      onToast?.('تعذر نشر التحديث', 'error');
    }
  };

  const handleRotateBranchKey = async (branchId: string) => {
    try {
      const res = await fetch(`/api/branches/${encodeURIComponent(branchId)}/rotate-key`, {
        method: 'POST',
        headers: getAuthHeaders()
      }).then((r) => r.json());
      if (res?.success) {
        setIssuedBranchProvision({
          branchId: res.branch.branchId,
          branchName: res.branch.branchName,
          branchApiKey: res.branchApiKey
        });
        onToast?.('تم تجديد مفتاح الفرع', 'info');
        loadAll();
      }
    } catch {
      onToast?.('تعذر التجديد', 'error');
    }
  };

  const handleSavePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!policyForm) return;
    setSavingPolicy(true);
    try {
      const res = await fetch('/api/lab-agents/policy', {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(policyForm)
      }).then((r) => r.json());
      if (res?.success) {
        setPolicyForm(res.policy);
        onToast?.('تم حفظ إعدادات الاتصال', 'success');
        loadAll();
      }
    } finally {
      setSavingPolicy(false);
    }
  };

  const handleStartRemoteGateway = async (e: React.FormEvent) => {
    e.preventDefault();
    const branch = branches.find((b) => b.id === gwBranchId);
    try {
      const res = await fetch('/api/remote-gateway/session', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          branchId: gwBranchId,
          branchName: branch?.name || gwBranchId,
          labId: gwLabId.trim() || 'lab-1',
          targetDeviceId: gwTargetDeviceId.trim() || undefined
        })
      }).then((r) => r.json());
      if (res?.success) {
        onToast?.('تم فتح جلسة تحكم', 'success');
        loadAll();
      } else {
        onToast?.(res?.error || 'غير مسموح', 'error');
      }
    } catch {
      onToast?.('تعذر فتح الجلسة', 'error');
    }
  };

  const handleCloseRemoteGateway = async (sessionId: string) => {
    try {
      const res = await fetch(`/api/remote-gateway/session/${encodeURIComponent(sessionId)}/close`, {
        method: 'POST',
        headers: getAuthHeaders()
      }).then((r) => r.json());
      if (res?.success) {
        onToast?.('تم إنهاء الجلسة', 'info');
        loadAll();
      }
    } catch {}
  };

  const handleResolveConflict = async (operationId: string, choice: 'keep_existing' | 'accept_incoming' | 'keep_both') => {
    try {
      const res = await fetch(`/api/sync/conflicts/${encodeURIComponent(operationId)}/resolve`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ choice })
      }).then((r) => r.json());
      if (res?.success) {
        onToast?.('تم حفظ القرار', 'success');
        loadAll();
      }
    } catch {}
  };

  const devices: any[] = overview?.devices || [];
  const onlineCount = devices.filter((d) => d.status === 'online').length;
  const visibleTempAccounts = sandboxAccounts.filter((a) => a.status !== 'revoked');
  const pendingApprovalAccounts = visibleTempAccounts.filter((a) => a.status === 'pending_approval' || a.approvalStatus === 'pending');
  const activeAutoGroup = activeGroupContext?.activeGroup;
  const pendingConflictsCount = syncConflicts.filter((c) => c.syncStatus === 'conflict').length;

  const handleToggleTrainerPortalInLab = async (nextVal: boolean) => {
    setSavingLabPortalToggle(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ allowTrainerStudentPortalInLab: nextVal })
      }).then((r) => r.json());
      if (res?.success) {
        setAllowTrainerPortalInLab(nextVal);
        onToast?.(
          nextVal
            ? 'تم تفعيل دخول المدرب لبوابة المتدرب داخل المعمل'
            : 'تم إغلاق دخول المدرب لبوابة المتدرب داخل المعمل',
          'info'
        );
      } else {
        onToast?.(res?.error || 'تعذر تحديث الإعداد', 'error');
      }
    } catch {
      onToast?.('تعذر الاتصال بالخادم', 'error');
    } finally {
      setSavingLabPortalToggle(false);
    }
  };

  return (
    <div className="mt-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm overflow-hidden">
      {/* Clean Light Header */}
      <div className="p-4 sm:p-5 bg-gradient-to-l from-sky-50 via-white to-emerald-50/70 dark:from-slate-800/80 dark:via-slate-900 dark:to-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-sky-600 text-white shadow-sm flex items-center justify-center shrink-0">
            <Monitor className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-900 dark:text-white">إدارة المعامل</h2>
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
              متصل: <span className="text-emerald-600 dark:text-emerald-400 font-black">{onlineCount}</span> / {devices.length} جهاز
            </p>
          </div>
        </div>

        {/* Clean Action Bar */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedBranchId}
            onChange={(e) => setSelectedBranchId(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 shadow-2xs"
          >
            <option value="all">كل الفروع</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              setShowRegisterForm((v) => !v);
              setShowBranchProvision(false);
            }}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>جهاز جديد</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowBranchProvision((v) => !v);
              setShowRegisterForm(false);
            }}
            className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-xs font-black flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Building2 className="w-4 h-4" />
            <span>فرع جديد</span>
          </button>

          <button
            type="button"
            onClick={() => setInstallerOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/60 dark:hover:bg-sky-900/60 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-800 text-xs font-black flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>تطبيقات الويندوز</span>
          </button>

          <button
            type="button"
            onClick={loadAll}
            disabled={loading}
            className="p-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer transition-colors"
            title="تحديث"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* 3 Simple Tabs */}
      <div className="px-5 pt-2 bg-slate-50/60 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 overflow-x-auto">
        {[
          { id: 'devices', label: `الأجهزة (${devices.length})`, icon: Monitor },
          {
            id: 'temp',
            label: `دخول مؤقت (${visibleTempAccounts.length})${pendingApprovalAccounts.length > 0 ? ` · ${pendingApprovalAccounts.length} بانتظار القبول` : ''}`,
            icon: KeyRound
          },
          {
            id: 'advanced',
            label: `متقدم${pendingConflictsCount > 0 ? ` (${pendingConflictsCount})` : ''}`,
            icon: SlidersHorizontal
          }
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as any)}
              className={`px-4 py-2.5 text-xs font-black flex items-center gap-1.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'border-sky-600 text-sky-700 dark:text-sky-300 bg-white dark:bg-slate-800/50 rounded-t-xl'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      <div className="p-5 space-y-5">
        {/* Inline Forms (Only shown when clicked) */}
        {showBranchProvision && (
          <form
            onSubmit={handleProvisionBranch}
            className="p-4 rounded-2xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/60 grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
          >
            <div>
              <label className="block text-[11px] font-black text-slate-600 dark:text-slate-300 mb-1">اسم الفرع</label>
              <input
                value={provBranchName}
                onChange={(e) => setProvBranchName(e.target.value)}
                placeholder="مثال: فرع مدينة نصر"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-bold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-black text-slate-600 dark:text-slate-300 mb-1">الاتصال</label>
              <select
                value={provMode}
                onChange={(e) => setProvMode(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-bold"
              >
                <option value="dual">شبكة داخلية + سحابي</option>
                <option value="local">شبكة المعمل فقط</option>
                <option value="cloud">سحابي فقط</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-black text-slate-600 dark:text-slate-300 mb-1">عنوان السيرفر المحلي</label>
              <input
                value={provLocalUrl}
                onChange={(e) => setProvLocalUrl(e.target.value)}
                dir="ltr"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-mono"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black cursor-pointer"
            >
              حفظ الفرع
            </button>
          </form>
        )}

        {issuedBranchProvision && (
          <div className="p-3.5 rounded-2xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span>
              مفتاح فرع <strong>{issuedBranchProvision.branchName}</strong>:{' '}
              <code className="font-mono font-bold select-all" dir="ltr">{issuedBranchProvision.branchApiKey}</code>
            </span>
            <button
              type="button"
              onClick={() => copyValue('brkey', issuedBranchProvision.branchApiKey)}
              className="px-3 py-1.5 rounded-lg bg-sky-600 text-white text-[11px] font-black flex items-center gap-1 cursor-pointer"
            >
              {copiedCode === 'brkey' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedCode === 'brkey' ? 'تم النسخ' : 'نسخ المفتاح'}</span>
            </button>
          </div>
        )}

        {showRegisterForm && (
          <form
            onSubmit={handleRegisterDevice}
            className="p-4 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/60 grid grid-cols-1 md:grid-cols-5 gap-3 items-end"
          >
            <div>
              <label className="block text-[11px] font-black text-slate-600 dark:text-slate-300 mb-1">اسم الجهاز</label>
              <input
                value={newMachineName}
                onChange={(e) => setNewMachineName(e.target.value)}
                placeholder="مثال: PC-01"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-bold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-black text-slate-600 dark:text-slate-300 mb-1">الفرع</label>
              <select
                value={newBranchId}
                onChange={(e) => setNewBranchId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-bold"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-black text-slate-600 dark:text-slate-300 mb-1">القاعة</label>
              <input
                value={newLabName}
                onChange={(e) => setNewLabName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-bold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-black text-slate-600 dark:text-slate-300 mb-1">البرنامج</label>
              <select
                value={newAppRole}
                onChange={(e) => setNewAppRole(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-bold"
              >
                <option value="nagah_lab">نجاح لاب</option>
                <option value="nagah_tr">نجاح TR</option>
                <option value="nagah">نجاح (إدارة)</option>
              </select>
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer"
            >
              إضافة الجهاز
            </button>
          </form>
        )}

        {issuedCredentials && (
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-300 dark:border-emerald-700 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-emerald-900 dark:text-emerald-200">
                بيانات الربط للجهاز (تُعرض مرة واحدة):
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(`DeviceID: ${issuedCredentials.deviceId}\nDeviceToken: ${issuedCredentials.deviceToken}`);
                  setCopiedToken(true);
                  setTimeout(() => setCopiedToken(false), 2000);
                }}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-black flex items-center gap-1 cursor-pointer"
              >
                {copiedToken ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedToken ? 'تم النسخ' : 'نسخ'}</span>
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-xs" dir="ltr">
              <div className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800">
                ID: <strong>{issuedCredentials.deviceId}</strong>
              </div>
              <div className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 break-all">
                Token: <strong>{issuedCredentials.deviceToken}</strong>
              </div>
            </div>
          </div>
        )}

        {/* TAB 1: DEVICES */}
        {activeTab === 'devices' && (
          <div className="space-y-4">
            {/* Global / Branch Lab Lock Pause Control Card */}
            <div
              className={`p-3.5 sm:p-4 rounded-2xl border-2 transition-colors space-y-3 ${
                lockPause?.active
                  ? 'bg-amber-50/95 dark:bg-amber-950/35 border-amber-400 dark:border-amber-600/70'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      lockPause?.active
                        ? 'bg-amber-500 text-white shadow-sm'
                        : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    {lockPause?.active ? <PauseCircle className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                      إيقاف قفل المعمل مؤقتاً {selectedBranchId === 'all' ? '(كل الفروع)' : '(الفرع المحدد)'}
                    </h3>
                    <p className="text-[11px] font-bold text-slate-600 dark:text-slate-400 truncate">
                      {lockPause?.active
                        ? lockPause.until
                          ? `موقوف مؤقتاً حتى ${new Date(lockPause.until).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}`
                          : 'موقوف يدوياً لحين إعادة التفعيل'
                        : 'القفل مفعّل — الأجهزة تطلب كود دخول'}
                    </p>
                  </div>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[10px] font-black shrink-0 ${
                    lockPause?.active
                      ? 'bg-amber-200/80 dark:bg-amber-900/60 text-amber-950 dark:text-amber-200'
                      : 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300'
                  }`}
                >
                  {lockPause?.active ? 'مفتوح بدون قفل' : 'القفل مفعّل'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={savingLockPause}
                  onClick={() => handleSetLockPause(true, '1h')}
                  className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black border-b-4 border-amber-700 active:border-b-0 active:translate-y-0.5 flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-all"
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>ساعة</span>
                </button>
                <button
                  type="button"
                  disabled={savingLockPause}
                  onClick={() => handleSetLockPause(true, 'today')}
                  className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black border-b-4 border-sky-800 active:border-b-0 active:translate-y-0.5 flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-all"
                >
                  <PauseCircle className="w-3.5 h-3.5" />
                  <span>لآخر اليوم</span>
                </button>
                <button
                  type="button"
                  disabled={savingLockPause}
                  onClick={() => handleSetLockPause(true, 'manual')}
                  className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black border-b-4 border-indigo-800 active:border-b-0 active:translate-y-0.5 flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-all"
                >
                  <Unlock className="w-3.5 h-3.5" />
                  <span>إيقاف مفتوح</span>
                </button>
                <button
                  type="button"
                  disabled={savingLockPause}
                  onClick={() => handleSetLockPause(false, 'manual', true)}
                  className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black border-b-4 border-rose-800 active:border-b-0 active:translate-y-0.5 flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-all mr-auto"
                >
                  <PlayCircle className="w-3.5 h-3.5" />
                  <span>إعادة تفعيل القفل</span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                value={notifyText}
                onChange={(e) => setNotifyText(e.target.value)}
                placeholder="رسالة سريعة لإرسالها لأي جهاز..."
                className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
              />
            </div>

            {devices.length === 0 ? (
              <div className="p-8 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-500 space-y-2">
                <Monitor className="w-8 h-8 mx-auto text-slate-400" />
                <p className="font-black text-slate-700 dark:text-slate-300">لا توجد أجهزة مسجلة بعد</p>
                <p>اضغط «جهاز جديد» بالأعلى لإضافة جهاز معمل.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                {devices.map((dev) => {
                  const pct = Number(dev.downloadProgressPct || 0);
                  const phase = dev.updatePhase || (dev.updateStatus === 'downloading' ? 'downloading' : 'idle');
                  const appRoleLabel =
                    dev.appRole === 'nagah' || dev.appRole === 'admin'
                      ? 'نجاح'
                      : dev.appRole === 'nagah_tr' || dev.appRole === 'teacher' || dev.appRole === 'accountant' || dev.appRole === 'tr'
                      ? 'نجاح TR'
                      : 'نجاح لاب';
                  return (
                    <div
                      key={dev.deviceId}
                      className="p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <LogoUpdateProgressRing
                            size={36}
                            strokeWidth={2.5}
                            showTopBanner={false}
                            progressOverride={{
                              updatePhase: phase,
                              downloadProgressPct: pct
                            }}
                          >
                            <div className={`w-8 h-8 rounded-full text-white flex items-center justify-center ${dev.status === 'online' ? 'bg-emerald-600' : 'bg-slate-500'}`}>
                              <Monitor className="w-4 h-4" />
                            </div>
                          </LogoUpdateProgressRing>
                          <div className="min-w-0 flex-1">
                            {editingDeviceId === dev.deviceId ? (
                              <div className="flex items-center gap-1.5">
                                <input
                                  value={editingDeviceName}
                                  onChange={(e) => setEditingDeviceName(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleRenameDevice(dev.deviceId);
                                    if (e.key === 'Escape') setEditingDeviceId(null);
                                  }}
                                  placeholder="اسم الجهاز..."
                                  className="px-2 py-1 rounded-lg border border-sky-400 bg-white dark:bg-slate-900 text-xs font-black text-slate-900 dark:text-white flex-1 min-w-0"
                                  autoFocus
                                />
                                <button
                                  type="button"
                                  disabled={savingRename}
                                  onClick={() => handleRenameDevice(dev.deviceId)}
                                  className="p-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer disabled:opacity-50"
                                  title="حفظ الاسم"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1.5">
                                <span className="font-black text-sm text-slate-900 dark:text-white truncate">
                                  {dev.labSeatLabel || dev.machineName}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingDeviceId(dev.deviceId);
                                    setEditingDeviceName(dev.labSeatLabel || dev.machineName || '');
                                  }}
                                  className="p-1 rounded-md text-slate-400 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/50 cursor-pointer shrink-0"
                                  title="تعديل اسم الجهاز"
                                >
                                  <Pencil className="w-3 h-3" />
                                </button>
                                <span className="text-[11px] font-bold text-sky-700 dark:text-sky-300 shrink-0">{appRoleLabel}</span>
                              </div>
                            )}
                            <div className="text-[11px] text-slate-500 truncate">
                              {dev.branchName || dev.branchId} · {dev.labName}
                              {dev.ipAddress ? ` · ${dev.ipAddress}` : ''}
                              {dev.agentVersion ? ` · v${dev.agentVersion}` : ''}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-xl text-[11px] font-black flex items-center gap-1 shrink-0 ${
                            dev.status === 'online'
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                              : dev.status === 'revoked'
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                              : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {dev.status === 'online' ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
                          <span>
                            {dev.status === 'online'
                              ? '🟢 شغال (متصل)'
                              : dev.status === 'revoked'
                              ? 'موقوف'
                              : '⚫ مقفول (غير متصل)'}
                          </span>
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                          <span className="text-slate-400 block">المستخدم الحالي</span>
                          <span className="font-black text-slate-800 dark:text-slate-100 truncate block">
                            {dev.currentStudentName || dev.currentStudentCode || (dev.status === 'online' ? 'شاشة القفل' : '—')}
                          </span>
                        </div>
                        <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                          <span className="text-slate-400 block">آخر ظهور / حالة الطاقة</span>
                          <span className="font-mono font-bold text-slate-700 dark:text-slate-200 block">
                            {dev.lastHeartbeatAt
                              ? `${new Date(dev.lastHeartbeatAt).toLocaleTimeString('ar-EG')} · ${dev.status === 'online' ? 'فيه باور' : 'بدون باور'}`
                              : 'بدون باور'}
                          </span>
                        </div>
                      </div>

                      {dev.status !== 'revoked' && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <button
                            type="button"
                            onClick={() => handleSendCommand(dev.deviceId, dev.sessionLocked ? 'unlock_session' : 'lock_session')}
                            className="px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-[11px] font-black flex items-center gap-1 cursor-pointer"
                          >
                            {dev.sessionLocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                            <span>{dev.sessionLocked ? 'فتح' : 'قفل'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handleSendCommand(dev.deviceId, 'notify_student', {
                                message: notifyText.trim() || 'انتبه إلى الشاشة الرئيسية'
                              })
                            }
                            className="px-2.5 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/50 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-800 text-[11px] font-black flex items-center gap-1 cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>رسالة</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSendCommand(dev.deviceId, 'restart_pc', { delaySec: 15 })}
                            className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-600 text-[11px] font-black flex items-center gap-1 cursor-pointer"
                            title="إعادة تشغيل"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>إعادة تشغيل</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSendCommand(dev.deviceId, 'shutdown_pc', { delaySec: 15 })}
                            className="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-[11px] font-black flex items-center gap-1 cursor-pointer"
                            title="إغلاق الجهاز"
                          >
                            <Power className="w-3.5 h-3.5" />
                            <span>إيقاف</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteDevice(dev.deviceId)}
                            className="p-1.5 rounded-xl bg-white hover:bg-rose-50 dark:bg-slate-900 dark:hover:bg-rose-950/50 text-rose-600 border border-slate-200 dark:border-slate-700 cursor-pointer mr-auto"
                            title="حذف الجهاز نهائياً"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                      {dev.status === 'revoked' && (
                        <div className="flex items-center justify-between gap-2 pt-1">
                          <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400">
                            هذا الجهاز موقوف — يمكنك حذفه نهائياً من القائمة
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteDevice(dev.deviceId)}
                            className="px-2.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-black flex items-center gap-1 cursor-pointer shrink-0"
                            title="حذف الجهاز نهائياً"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>حذف نهائي</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: STREAMLINED 3-FIELD TEMPORARY ACCESS + PERMANENT QUICK-UNLOCK CODE */}
        {activeTab === 'temp' && (
          <div className="space-y-4">
            {/* Permanent Lab Unlock Codes Panel: Quick Visitor | Lab Test | Maintenance + Trainer Code-Only */}
            {quickUnlock && (
              <div className="p-4 rounded-2xl bg-amber-50/90 dark:bg-amber-950/35 border-2 border-amber-300 dark:border-amber-700/70 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-black text-amber-950 dark:text-amber-200 flex items-center gap-1.5">
                    <KeyRound className="w-4 h-4 text-amber-600" />
                    <span>الأكواد الثابتة الدائمة لأجهزة المعمل (حرف + 3 أرقام)</span>
                  </div>
                  <button
                    type="button"
                    disabled={savingQuickUnlock}
                    onClick={() => handleUpdateQuickUnlock({ allowTrainerCodeOnlyUnlock: !quickUnlock.allowTrainerCodeOnlyUnlock })}
                    className={`px-3 py-1 rounded-xl text-[11px] font-black cursor-pointer disabled:opacity-50 border ${
                      quickUnlock.allowTrainerCodeOnlyUnlock
                        ? 'bg-sky-600 text-white border-sky-700'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    {quickUnlock.allowTrainerCodeOnlyUnlock ? 'دخول المدرب بالكود فقط: مفعّل' : 'دخول المدرب بالكود فقط: يطلب كلمة مرور'}
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                  {/* 1. Quick Visitor Code */}
                  <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800/70 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-black text-emerald-800 dark:text-emerald-300">كود الفتح السريع للزوار</div>
                        <div className="text-[10px] text-slate-500">يفتح جهاز المعمل فوراً بدون انتظار</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyValue('quick_unlock', quickUnlock.code)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-black flex items-center gap-1 cursor-pointer"
                      >
                        {copiedCode === 'quick_unlock' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{quickUnlock.code}</span>
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <input
                        type="text"
                        dir="ltr"
                        maxLength={4}
                        value={quickUnlockInput}
                        onChange={(e) => setQuickUnlockInput(e.target.value.toUpperCase().slice(0, 4))}
                        className="w-20 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs font-black text-center"
                      />
                      <button
                        type="button"
                        disabled={savingQuickUnlock}
                        onClick={() => handleUpdateQuickUnlock({ code: quickUnlockInput })}
                        className="px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[10px] font-black cursor-pointer"
                      >حفظ</button>
                      <button
                        type="button"
                        disabled={savingQuickUnlock}
                        onClick={() => handleUpdateQuickUnlock({ rotateTarget: 'quick' })}
                        className="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-[10px] font-bold cursor-pointer"
                      >تدوير</button>
                      <button
                        type="button"
                        disabled={savingQuickUnlock}
                        onClick={() => handleUpdateQuickUnlock({ enabled: !quickUnlock.enabled })}
                        className={`px-2 py-1 rounded-lg text-[10px] font-black cursor-pointer ${
                          quickUnlock.enabled ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                        }`}
                      >{quickUnlock.enabled ? 'مفعّل' : 'موقوف'}</button>
                    </div>
                  </div>

                  {/* 2. Lab Test Code */}
                  <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-800/70 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-black text-sky-800 dark:text-sky-300">كود اختبار المعمل</div>
                        <div className="text-[10px] text-slate-500">يفحص صلاحيات المعمل مع الزر العائم</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyValue('test_unlock', quickUnlock.testCode)}
                        className="px-2.5 py-1 rounded-lg bg-sky-600 text-white text-[10px] font-black flex items-center gap-1 cursor-pointer"
                      >
                        {copiedCode === 'test_unlock' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{quickUnlock.testCode}</span>
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <input
                        type="text"
                        dir="ltr"
                        maxLength={4}
                        value={testUnlockInput}
                        onChange={(e) => setTestUnlockInput(e.target.value.toUpperCase().slice(0, 4))}
                        className="w-20 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs font-black text-center"
                      />
                      <button
                        type="button"
                        disabled={savingQuickUnlock}
                        onClick={() => handleUpdateQuickUnlock({ testCode: testUnlockInput })}
                        className="px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[10px] font-black cursor-pointer"
                      >حفظ</button>
                      <button
                        type="button"
                        disabled={savingQuickUnlock}
                        onClick={() => handleUpdateQuickUnlock({ rotateTarget: 'test' })}
                        className="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-[10px] font-bold cursor-pointer"
                      >تدوير</button>
                      <button
                        type="button"
                        disabled={savingQuickUnlock}
                        onClick={() => handleUpdateQuickUnlock({ testEnabled: !quickUnlock.testEnabled })}
                        className={`px-2 py-1 rounded-lg text-[10px] font-black cursor-pointer ${
                          quickUnlock.testEnabled ? 'bg-sky-100 text-sky-800' : 'bg-slate-200 text-slate-600'
                        }`}
                      >{quickUnlock.testEnabled ? 'مفعّل' : 'موقوف'}</button>
                    </div>
                  </div>

                  {/* 3. Maintenance Code */}
                  <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800/70 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-black text-rose-800 dark:text-rose-300">كود الصيانة</div>
                        <div className="text-[10px] text-slate-500">يفتح ويندوز كاملاً ويُخفي الزر العائم</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyValue('maint_unlock', quickUnlock.maintenanceCode)}
                        className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[10px] font-black flex items-center gap-1 cursor-pointer"
                      >
                        {copiedCode === 'maint_unlock' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{quickUnlock.maintenanceCode}</span>
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <input
                        type="text"
                        dir="ltr"
                        maxLength={4}
                        value={maintUnlockInput}
                        onChange={(e) => setMaintUnlockInput(e.target.value.toUpperCase().slice(0, 4))}
                        className="w-20 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs font-black text-center"
                      />
                      <button
                        type="button"
                        disabled={savingQuickUnlock}
                        onClick={() => handleUpdateQuickUnlock({ maintenanceCode: maintUnlockInput })}
                        className="px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[10px] font-black cursor-pointer"
                      >حفظ</button>
                      <button
                        type="button"
                        disabled={savingQuickUnlock}
                        onClick={() => handleUpdateQuickUnlock({ rotateTarget: 'maintenance' })}
                        className="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-[10px] font-bold cursor-pointer"
                      >تدوير</button>
                      <button
                        type="button"
                        disabled={savingQuickUnlock}
                        onClick={() => handleUpdateQuickUnlock({ maintenanceEnabled: !quickUnlock.maintenanceEnabled })}
                        className={`px-2 py-1 rounded-lg text-[10px] font-black cursor-pointer ${
                          quickUnlock.maintenanceEnabled ? 'bg-rose-100 text-rose-800' : 'bg-slate-200 text-slate-600'
                        }`}
                      >{quickUnlock.maintenanceEnabled ? 'مفعّل' : 'موقوف'}</button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {pendingApprovalAccounts.length > 0 && (
              <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/70 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 font-black text-amber-900 dark:text-amber-200">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>يوجد {pendingApprovalAccounts.length} تصريح بانتظار موافقة الإدارة قبل التفعيل</span>
                </div>
                <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300">
                  اضغط «قبول» أو «رفض» بجانب الكود بالأسفل
                </span>
              </div>
            )}

            {/* Simple 3-Selection Creator + Optional Admin Approval Checkbox */}
            <form
              onSubmit={handleCreateQuickTemp}
              className="p-4 rounded-2xl bg-sky-50/50 dark:bg-slate-800/50 border border-sky-200/80 dark:border-slate-700 space-y-3"
            >
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                <div>
                  <label className="block text-[11px] font-black text-slate-600 dark:text-slate-300 mb-1">النوع</label>
                  <select
                    value={tempChoice}
                    onChange={(e) => setTempChoice(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-bold"
                  >
                    {TEMP_ROLE_OPTIONS.map((o) => (
                      <option key={o.id} value={o.id}>{o.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-black text-slate-600 dark:text-slate-300 mb-1">المجموعة / الحصة</label>
                  <select
                    value={tempGroupId}
                    onChange={(e) => setTempGroupId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-bold"
                  >
                    <option value="auto">
                      {activeAutoGroup ? `تلقائي: ${activeAutoGroup.name}` : 'تلقائي (حسب جدول اليوم)'}
                    </option>
                    {groupsList.map((g: any) => (
                      <option key={g.id} value={g.id}>{g.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-black text-slate-600 dark:text-slate-300 mb-1">المدة</label>
                  <select
                    value={tempMinutes}
                    onChange={(e) => setTempMinutes(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-bold"
                  >
                    <option value={60}>ساعة</option>
                    <option value={180}>حصة (3 ساعات)</option>
                    <option value={1440}>يوم كامل</option>
                    <option value={10080}>أسبوع</option>
                  </select>
                </div>

                {tempChoice === 'trainer' && (
                  <div>
                    <label className="block text-[11px] font-black text-slate-600 dark:text-slate-300 mb-1">نسبة المدرب المؤقت (%)</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={tempTrainerPct}
                      onChange={(e) => setTempTrainerPct(Math.min(100, Math.max(0, Number(e.target.value) || 0)))}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-bold font-mono"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={creatingTemp}
                  className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-xs cursor-pointer transition-colors"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{creatingTemp ? 'جارٍ الإنشاء...' : 'إنشاء كود'}</span>
                </button>
              </div>

              <label className="inline-flex items-center gap-2 text-[11px] font-bold text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={tempRequireApproval}
                  onChange={(e) => setTempRequireApproval(e.target.checked)}
                  className="w-4 h-4 rounded accent-sky-600"
                />
                <span>يتطلب موافقة الإدارة المسبقة قبل السماح بالدخول</span>
              </label>
            </form>

            {/* Generated 4-Char Code Spotlight */}
            {issuedSandbox && (
              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-300 dark:border-emerald-700 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    dir="ltr"
                    className="px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border-2 border-emerald-400 font-mono text-xl font-black tracking-widest text-emerald-700 dark:text-emerald-300 select-all"
                  >
                    {issuedSandbox.code}
                  </div>
                  <div className="text-xs space-y-0.5">
                    <div className="font-black text-slate-900 dark:text-white">
                      {issuedSandbox.groupName || issuedSandbox.branchName || issuedSandbox.label}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      يسجل الطالب اسمه ورقم تليفونه عند الدخول لأول مرة
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => copyValue('spotlight', issuedSandbox.code)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedCode === 'spotlight' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedCode === 'spotlight' ? 'تم النسخ' : 'نسخ الكود'}</span>
                </button>
              </div>
            )}

            {/* Clean List of Issued Temp Codes */}
            <div className="space-y-2.5 max-h-[460px] overflow-y-auto">
              {visibleTempAccounts.length === 0 ? (
                <div className="p-6 text-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 text-xs text-slate-500">
                  لا توجد أكواد دخول مؤقتة نشطة حالياً
                </div>
              ) : (
                visibleTempAccounts.map((acc) => {
                  const expired = new Date(acc.expiresAt).getTime() <= Date.now() || acc.status === 'expired';
                  const isDisabled = acc.status === 'disabled';
                  const isPending = acc.status === 'pending_approval';
                  const isPromoted = acc.status === 'promoted' || Boolean(acc.linkedStudentId);
                  const isExpanded = expandedTempId === acc.id;
                  const devHistory = Array.isArray(acc.deviceHistory) ? acc.deviceHistory : [];

                  return (
                    <div
                      key={acc.id}
                      className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-2 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <span
                            dir="ltr"
                            className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 font-mono text-sm font-black tracking-wider text-slate-900 dark:text-white select-all shrink-0"
                          >
                            {acc.code}
                          </span>
                          <div className="min-w-0">
                            <div className="font-black text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
                              <span>{acc.visitorName || 'في انتظار دخول الطالب'}</span>
                              {acc.visitorPhone && (
                                <span className="font-mono text-[11px] text-slate-500" dir="ltr">
                                  {acc.visitorPhone}
                                </span>
                              )}
                              <span
                                className={`text-[11px] font-bold ${
                                  isPromoted
                                    ? 'text-sky-700 dark:text-sky-300'
                                    : expired
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : isDisabled
                                    ? 'text-amber-700 dark:text-amber-300'
                                    : isPending
                                    ? 'text-amber-600'
                                    : 'text-emerald-600 dark:text-emerald-400'
                                }`}
                              >
                                {isPromoted
                                  ? `• دائم: ${acc.promotedStudentCode || 'تم التثبيت'}`
                                  : expired
                                  ? '• منتهي'
                                  : isDisabled
                                  ? '• موقوف'
                                  : isPending
                                  ? '• بانتظار القبول'
                                  : '• نشط'}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5 flex flex-wrap gap-x-3">
                              <span>{acc.groupName || acc.branchName || acc.branchId}</span>
                              <span>الحضور: {acc.usageCount || 0}</span>
                            </div>
                          </div>
                        </div>

                        {/* Compact Well-Spaced Action Buttons */}
                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          {isPending && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleApproveTempAccess(acc.code, 'approved')}
                                className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black flex items-center gap-1 cursor-pointer"
                              >
                                <UserCheck className="w-3.5 h-3.5" />
                                <span>قبول</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleApproveTempAccess(acc.code, 'rejected')}
                                className="px-2.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-black cursor-pointer"
                              >
                                رفض
                              </button>
                            </>
                          )}

                          <button
                            type="button"
                            onClick={() => copyValue(acc.id, acc.promotedStudentCode || acc.code)}
                            className="p-2 rounded-xl bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                            title="نسخ الكود"
                          >
                            {copiedCode === acc.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>

                          {!isPromoted && (acc.roleType === 'student' || acc.roleType === 'temp_lab_user') && acc.visitorName && (
                            <button
                              type="button"
                              disabled={promotingCode === acc.code}
                              onClick={() => handlePromoteToPermanent(acc.code)}
                              className="px-2.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white text-[11px] font-black flex items-center gap-1 cursor-pointer shadow-2xs"
                              title="تحويل إلى طالب دائم بكود ثابت"
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              <span>{promotingCode === acc.code ? 'جارٍ التثبيت...' : 'كود ثابت'}</span>
                            </button>
                          )}

                          {!isPromoted && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleExtendTempAccess(acc.code, 60)}
                                className="p-2 rounded-xl bg-white hover:bg-sky-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sky-700 dark:text-sky-300 cursor-pointer"
                                title="تمديد ساعة"
                              >
                                <Clock className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleTempAccess(acc.code, isDisabled ? 'active' : 'disabled')}
                                className="p-2 rounded-xl bg-white hover:bg-amber-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-amber-700 dark:text-amber-300 cursor-pointer"
                                title={isDisabled ? 'تفعيل' : 'إيقاف مؤقت'}
                              >
                                {isDisabled ? <PlayCircle className="w-3.5 h-3.5" /> : <PauseCircle className="w-3.5 h-3.5" />}
                              </button>
                            </>
                          )}

                          <button
                            type="button"
                            onClick={() => setExpandedTempId(isExpanded ? null : acc.id)}
                            className="p-2 rounded-xl bg-white hover:bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                            title="سجل الحضور"
                          >
                            <History className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRevokeSandbox(acc.code)}
                            className="p-2 rounded-xl bg-white hover:bg-rose-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-rose-600 cursor-pointer"
                            title="حذف الكود"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="pt-2 border-t border-slate-200 dark:border-slate-700 text-[11px] space-y-1">
                          {devHistory.length === 0 ? (
                            <div className="text-slate-400">لم يسجل حضور حتى الآن</div>
                          ) : (
                            devHistory.slice(0, 5).map((dh: any, i: number) => (
                              <div key={i} className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                                <span>{dh.visitorName || acc.visitorName || 'زائر'} · {dh.deviceName || dh.deviceId}</span>
                                <span className="font-mono text-slate-500">
                                  {new Date(dh.enteredAt).toLocaleString('ar-EG')}
                                </span>
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TAB 3: ADVANCED SETTINGS (Quietly Tucked Away) */}
        {activeTab === 'advanced' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'policy', label: 'الشبكة والتحديث', icon: Settings2 },
                  { id: 'gateway', label: 'تحكم عن بُعد', icon: Globe },
                  { id: 'conflicts', label: `التعارضات${pendingConflictsCount > 0 ? ` (${pendingConflictsCount})` : ''}`, icon: AlertTriangle },
                  { id: 'quota', label: 'الحصص', icon: Gauge },
                  { id: 'audit', label: 'السجل', icon: FileText }
                ].map((s) => {
                  const Icon = s.icon;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setAdvSection(s.id as any)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                        advSection === s.id
                          ? 'bg-sky-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{s.label}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleBroadcastUpdate}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>تحديث كل الأجهزة</span>
              </button>
            </div>

            {advSection === 'policy' && policyForm && (
              <form onSubmit={handleSavePolicy} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {[
                    { id: 'local', title: 'شبكة محلية فقط', desc: 'أسرع داخل المعمل دون إنترنت' },
                    { id: 'dual', title: 'تلقائي (محلي + سحابي)', desc: 'الأولوية للمعمل ثم السحابة' },
                    { id: 'cloud', title: 'سحابي فقط', desc: 'للأجهزة خارج الفرع' }
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPolicyForm({ ...policyForm, mode: m.id })}
                      className={`p-3.5 rounded-2xl border text-right cursor-pointer ${
                        policyForm.mode === m.id
                          ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/30'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/40'
                      }`}
                    >
                      <div className="text-xs font-black text-slate-900 dark:text-white">{m.title}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{m.desc}</div>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-black text-slate-600 dark:text-slate-300 mb-1">رابط السيرفر المحلي</label>
                    <input
                      value={policyForm.localServerUrl || ''}
                      onChange={(e) => setPolicyForm({ ...policyForm, localServerUrl: e.target.value })}
                      dir="ltr"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-black text-slate-600 dark:text-slate-300 mb-1">رابط المنصة السحابية</label>
                    <input
                      value={policyForm.cloudServerUrl || ''}
                      onChange={(e) => setPolicyForm({ ...policyForm, cloudServerUrl: e.target.value })}
                      dir="ltr"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono"
                    />
                  </div>
                </div>

                {branchProfiles.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {branchProfiles.map((bp) => (
                      <div
                        key={bp.branchId}
                        className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs"
                      >
                        <span className="font-bold truncate">{bp.branchName}</span>
                        <button
                          type="button"
                          onClick={() => handleRotateBranchKey(bp.branchId)}
                          className="px-2.5 py-1 rounded-lg bg-sky-100 text-sky-800 text-[11px] font-black cursor-pointer"
                        >
                          تجديد المفتاح
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-2">
                      <span>السماح للمدرب بفتح بوابة المتدرب داخل المعمل</span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                          allowTrainerPortalInLab
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {allowTrainerPortalInLab ? 'مفعّل' : 'مغلق افتراضياً'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      يتيح للمدرب دخول بوابة المتدرب داخل المعمل بكوده وكلمة مروره مع زر «العودة للمعمل» ودون صلاحيات للإدارة.
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      disabled={savingLabPortalToggle}
                      checked={allowTrainerPortalInLab}
                      onChange={(e) => handleToggleTrainerPortalInLab(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-300 rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:right-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600" />
                  </label>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingPolicy}
                    className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-black cursor-pointer"
                  >
                    {savingPolicy ? 'جارٍ الحفظ...' : 'حفظ الإعدادات'}
                  </button>
                </div>
              </form>
            )}

            {advSection === 'gateway' && (
              <div className="space-y-3">
                <form
                  onSubmit={handleStartRemoteGateway}
                  className="grid grid-cols-1 md:grid-cols-4 gap-2 items-end"
                >
                  <div>
                    <label className="block text-[11px] font-black text-slate-600 mb-1">الفرع</label>
                    <select
                      value={gwBranchId}
                      onChange={(e) => setGwBranchId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold"
                    >
                      {branches.map((b) => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-black text-slate-600 mb-1">القاعة</label>
                    <input
                      value={gwLabId}
                      onChange={(e) => setGwLabId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-black text-slate-600 mb-1">جهاز (اختياري)</label>
                    <input
                      value={gwTargetDeviceId}
                      onChange={(e) => setGwTargetDeviceId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-black cursor-pointer"
                  >
                    بدء جلسة
                  </button>
                </form>

                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {gatewaySessions.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-500">لا توجد جلسات حالياً</div>
                  ) : (
                    gatewaySessions.map((gs) => (
                      <div key={gs.sessionId} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
                        <span>{gs.branchName || gs.branchId} / {gs.labId}</span>
                        {gs.status === 'active' ? (
                          <button
                            type="button"
                            onClick={() => handleCloseRemoteGateway(gs.sessionId)}
                            className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-black cursor-pointer"
                          >
                            إنهاء
                          </button>
                        ) : (
                          <span className="text-slate-400">مغلق</span>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {advSection === 'conflicts' && (
              <div className="space-y-2">
                {syncConflicts.length === 0 ? (
                  <div className="p-5 text-center text-xs text-emerald-700 dark:text-emerald-300 flex items-center justify-center gap-1.5 font-bold">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>لا توجد تعارضات مزامنة</span>
                  </div>
                ) : (
                  syncConflicts.map((cf) => (
                    <div key={cf.operationId} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2 text-xs">
                      <div className="font-black">{cf.entityType} · {cf.entityId || cf.operationId}</div>
                      {cf.syncStatus === 'conflict' && (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleResolveConflict(cf.operationId, 'keep_existing')}
                            className="px-3 py-1 rounded-lg bg-slate-700 text-white text-[11px] font-black cursor-pointer"
                          >
                            إبقاء الأصلي
                          </button>
                          <button
                            type="button"
                            onClick={() => handleResolveConflict(cf.operationId, 'accept_incoming')}
                            className="px-3 py-1 rounded-lg bg-amber-600 text-white text-[11px] font-black cursor-pointer"
                          >
                            اعتماد الجديد
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {advSection === 'quota' && quotaSummary && (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {(['read', 'write', 'upload', 'download', 'ai'] as const).map((op) => {
                  const used = quotaSummary.projectToday?.[op] || 0;
                  const limit = quotaSummary.policy?.projectDailyBudget?.[op] || 1;
                  const pct = Math.min(100, Math.round((used / limit) * 100));
                  return (
                    <div key={op} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
                      <div className="text-[11px] font-black text-slate-500 uppercase">{op}</div>
                      <div className="text-sm font-black font-mono">{used} / {limit}</div>
                      <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                        <div className={`h-full ${pct >= 80 ? 'bg-rose-500' : 'bg-emerald-500'}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {advSection === 'audit' && (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {(overview?.auditLogs || []).length === 0 ? (
                  <div className="p-5 text-center text-xs text-slate-500">لا توجد سجلات</div>
                ) : (
                  (overview?.auditLogs || []).slice(0, 50).map((a: any) => (
                    <div key={a.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-xs">
                      <div className="truncate">
                        <span className="font-black">{a.action}</span> · <span className="text-slate-500">{a.actorName}</span>
                      </div>
                      <span className="font-mono text-[10px] text-slate-400 shrink-0">
                        {new Date(a.timestamp).toLocaleString('ar-EG')}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <LabAgentInstallerModal
        isOpen={installerOpen}
        onClose={() => setInstallerOpen(false)}
        isAuthorizedAdmin={true}
      />
    </div>
  );
};
