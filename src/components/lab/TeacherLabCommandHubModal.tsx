import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  X,
  Monitor,
  Wifi,
  WifiOff,
  Lock,
  Unlock,
  MousePointer2,
  Keyboard,
  Hand,
  Send,
  FolderSync,
  Link2,
  ShieldAlert,
  Play,
  RefreshCw,
  CheckCircle2,
  Maximize2,
  Minimize2,
  LayoutGrid,
  Rows3,
  BookOpen,
  Download
} from 'lucide-react';
import { LogoUpdateProgressRing } from '../LogoUpdateProgressRing';
import { getResolvedTraineePhoto, handleTraineePhotoError } from '../../utils/centerLogo';

interface TeacherLabCommandHubModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeBranchId?: string;
  onToast?: (msg: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}

function getTrainerTokenHeaders(): Record<string, string> {
  const token =
    typeof window !== 'undefined'
      ? localStorage.getItem('nagah_auth_token') ||
        localStorage.getItem('token') ||
        sessionStorage.getItem('nagah_trainer_portal_token') ||
        localStorage.getItem('nagah_trainer_portal_token') ||
        ''
      : '';
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
}

const APPROVED_APPS = [
  { id: 'vscode', label: 'VS Code' },
  { id: 'python', label: 'Python IDLE' },
  { id: 'scratch', label: 'Scratch Desktop' },
  { id: 'chrome', label: 'Google Chrome' },
  { id: 'msedge', label: 'Microsoft Edge' },
  { id: 'winword', label: 'Microsoft Word' },
  { id: 'excel', label: 'Microsoft Excel' },
  { id: 'calc', label: 'الحاسبة' }
];

export const TeacherLabCommandHubModal: React.FC<TeacherLabCommandHubModalProps> = ({
  isOpen,
  onClose,
  activeBranchId = 'global',
  onToast
}) => {
  const [devices, setDevices] = useState<any[]>([]);
  const [connectedStudents, setConnectedStudents] = useState<any[]>([]);
  const [studentScreens, setStudentScreens] = useState<any[]>([]);
  const [raisedHands, setRaisedHands] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [labIsOpen, setLabIsOpen] = useState<boolean>(true);
  const [loading, setLoading] = useState(false);

  const [layoutMode, setLayoutMode] = useState<'grid' | 'rows'>('grid');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState<any | null>(null);
  const [remoteActive, setRemoteActive] = useState(false);
  const [remoteKeyInput, setRemoteKeyInput] = useState('');
  const [selectedApp, setSelectedApp] = useState('vscode');
  const [pushUrlInput, setPushUrlInput] = useState('');
  const [distributeFileUrl, setDistributeFileUrl] = useState('');
  const [distributeFileName, setDistributeFileName] = useState('');
  const [lessonNote, setLessonNote] = useState(() => {
    try {
      return localStorage.getItem('nagah_teacher_lesson_note') || '';
    } catch {
      return '';
    }
  });
  const [examModeActive, setExamModeActive] = useState(false);
  const [showLessonDrawer, setShowLessonDrawer] = useState(false);

  const refreshHub = useCallback(async () => {
    if (!isOpen) return;
    setLoading(true);
    try {
      const headers = getTrainerTokenHeaders();
      const [ovRes, qqRes, statusRes, subRes] = await Promise.all([
        fetch(`/api/lab-agents/overview?branchId=${encodeURIComponent(activeBranchId || 'all')}`, { headers }).then((r) => r.json()).catch(() => null),
        fetch('/api/lab/quick-question', { headers }).then((r) => r.json()).catch(() => null),
        fetch(`/api/lab/status?branchId=${encodeURIComponent(activeBranchId || 'global')}`).then((r) => r.json()).catch(() => null),
        fetch('/api/lab/submissions', { headers }).then((r) => r.json()).catch(() => null)
      ]);
      if (ovRes?.success) setDevices(ovRes.devices || []);
      if (qqRes?.success) {
        setConnectedStudents(qqRes.connectedStudents || []);
        setStudentScreens(qqRes.studentScreens || []);
        setRaisedHands(qqRes.raisedHands || []);
      }
      if (statusRes?.success && typeof statusRes.isOpen === 'boolean') {
        setLabIsOpen(statusRes.isOpen);
      }
      if (subRes?.success && Array.isArray(subRes.submissions)) {
        setSubmissions(subRes.submissions);
      }
    } finally {
      setLoading(false);
    }
  }, [isOpen, activeBranchId]);

  useEffect(() => {
    if (!isOpen) return;
    refreshHub();
    const timer = window.setInterval(refreshHub, 5000);
    return () => window.clearInterval(timer);
  }, [isOpen, refreshHub]);

  const mergedSeats = useMemo(() => {
    const handMap = new Map(raisedHands.map((h) => [String(h.studentCode || '').toUpperCase(), h]));
    const screenMap = new Map(studentScreens.map((s) => [String(s.studentCode || '').toUpperCase(), s]));
    const connMap = new Map(connectedStudents.map((s) => [String(s.studentCode || '').toUpperCase(), s]));

    const rows = devices.map((d) => {
      const codeUpper = String(d.currentStudentCode || '').toUpperCase();
      return {
        ...d,
        seatKey: d.deviceId,
        studentName: d.currentStudentName || connMap.get(codeUpper)?.studentName || '',
        studentCode: d.currentStudentCode || '',
        hand: codeUpper ? handMap.get(codeUpper) : undefined,
        screen: codeUpper ? screenMap.get(codeUpper) : undefined,
        wsConn: codeUpper ? connMap.get(codeUpper) : undefined
      };
    });

    // Include web-connected kiosk students without paired Windows device agent
    connectedStudents.forEach((st) => {
      const codeUpper = String(st.studentCode || '').toUpperCase();
      if (!codeUpper) return;
      if (!rows.some((r) => String(r.studentCode || '').toUpperCase() === codeUpper)) {
        rows.push({
          deviceId: `WEB-${codeUpper}`,
          machineName: `متصفح الطالب (${codeUpper})`,
          branchId: st.branchId || activeBranchId,
          labName: 'جلسة ويب',
          status: st.wsOnline ? 'online' : 'offline',
          agentVersion: 'Web Kiosk',
          latencyMs: st.latencyMs,
          currentStudentCode: st.studentCode,
          currentStudentName: st.studentName,
          studentName: st.studentName,
          studentCode: st.studentCode,
          seatKey: `WEB-${codeUpper}`,
          hand: handMap.get(codeUpper),
          screen: screenMap.get(codeUpper),
          wsConn: st,
          isWebOnly: true
        });
      }
    });

    return rows;
  }, [devices, connectedStudents, studentScreens, raisedHands, activeBranchId]);

  const sendSignedDeviceCommand = async (deviceId: string, type: string, payload: Record<string, any> = {}) => {
    if (!deviceId || deviceId.startsWith('WEB-')) {
      onToast?.('هذه المحطة تعمل عبر المتصفح فقط (أوامر نظام Windows تتطلب تشغيل وكيل Windows المثبت)', 'info');
      return;
    }
    try {
      const res = await fetch(`/api/lab-agents/${encodeURIComponent(deviceId)}/commands`, {
        method: 'POST',
        headers: getTrainerTokenHeaders(),
        body: JSON.stringify({ type, payload })
      }).then((r) => r.json());
      if (res?.success) {
        onToast?.(`تم إرسال الأمر الموقّع (${type}) للجهاز`, 'success');
        refreshHub();
      } else {
        onToast?.(res?.error || 'تعذر تنفيذ الأمر', 'error');
      }
    } catch {
      onToast?.('فشل الاتصال بالخادم', 'error');
    }
  };

  const toggleAllFocusLock = async (lockAll: boolean) => {
    try {
      await fetch('/api/lab/status', {
        method: 'POST',
        headers: getTrainerTokenHeaders(),
        body: JSON.stringify({
          isOpen: !lockAll,
          branchId: activeBranchId || 'global'
        })
      });
      await Promise.all(
        devices
          .filter((d) => d.status !== 'revoked')
          .map((d) =>
            fetch(`/api/lab-agents/${encodeURIComponent(d.deviceId)}/commands`, {
              method: 'POST',
              headers: getTrainerTokenHeaders(),
              body: JSON.stringify({
                type: lockAll ? 'focus_lock' : 'focus_unlock',
                payload: { message: 'انتظر وتابع الشرح' }
              })
            }).catch(() => {})
          )
      );
      setLabIsOpen(!lockAll);
      onToast?.(lockAll ? 'تم تفعيل قفل التركيز «انتظر وتابع الشرح» لجميع الأجهزة' : 'تم فك قفل التركيز عن الجميع', 'success');
      refreshHub();
    } catch {
      onToast?.('تعذر تغيير حالة قفل التركيز', 'error');
    }
  };

  const handleAckHand = async (studentCode: string, studentName?: string) => {
    try {
      await fetch('/api/lab/ack-hand', {
        method: 'POST',
        headers: getTrainerTokenHeaders(),
        body: JSON.stringify({ studentCode, studentName, reply: 'تم استلام طلبك والمدرب في طريقه إليك 👍' })
      });
      onToast?.(`تم الرد على طلب مساعدة ${studentName || studentCode}`, 'success');
      refreshHub();
    } catch {
      onToast?.('تعذر إغلاق طلب المساعدة', 'error');
    }
  };

  const handlePushUrlToRoom = async () => {
    const clean = pushUrlInput.trim();
    if (!clean) return;
    try {
      await fetch('/api/lab/push-url', {
        method: 'POST',
        headers: getTrainerTokenHeaders(),
        body: JSON.stringify({ url: clean, title: 'رابط مرسل من المدرب' })
      });
      setPushUrlInput('');
      onToast?.('تم فتح الرابط لدى أجهزة الطلاب المتصلة', 'success');
    } catch {
      onToast?.('تعذر إرسال الرابط', 'error');
    }
  };

  const handleDistributeFile = async () => {
    const cleanUrl = distributeFileUrl.trim();
    if (!cleanUrl) return;
    const fName = distributeFileName.trim() || cleanUrl.split('/').pop() || 'material';
    await Promise.all(
      devices
        .filter((d) => d.status !== 'revoked')
        .map((d) =>
          sendSignedDeviceCommand(d.deviceId, 'distribute_file', {
            fileUrl: cleanUrl,
            fileName: fName
          })
        )
    );
    setDistributeFileUrl('');
    setDistributeFileName('');
  };

  if (!isOpen) return null;

  return (
    <div
      data-modal-fullscreen={isFullscreen ? 'true' : undefined}
      className={`fixed inset-0 z-[1040] bg-slate-950/85 backdrop-blur-md flex items-center justify-center ${
        isFullscreen ? 'p-0' : 'p-1.5 sm:p-3'
      }`}
      dir="rtl"
    >
      <div
        data-modal-fullscreen={isFullscreen ? 'true' : undefined}
        className={`w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden flex flex-col ${
          isFullscreen
            ? 'w-screen max-w-none h-[100dvh] max-h-[100dvh] rounded-none border-0'
            : 'max-w-[96vw] xl:max-w-7xl h-[94dvh] max-h-[94dvh] rounded-2xl sm:rounded-3xl'
        }`}
      >
        {/* Header Bar */}
        <div className="px-5 py-4 bg-gradient-to-l from-slate-900 via-indigo-950 to-emerald-950 text-white flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center">
              <Monitor className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black">غرفة قيادة المعمل المباشرة — Teacher Command Hub</h2>
              <p className="text-[11px] text-slate-300">
                أجهزة مسجلة: {devices.length} · طلاب متصلون: {connectedStudents.length} · طلبات مساعدة: {raisedHands.length}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => toggleAllFocusLock(labIsOpen)}
              className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer ${
                !labIsOpen
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                  : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
              }`}
            >
              {!labIsOpen ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              <span>{!labIsOpen ? 'فك قفل التركيز عن الجميع' : 'قفل التركيز (انتظر وتابع الشرح)'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const next = !examModeActive;
                setExamModeActive(next);
                onToast?.(next ? 'تم تفعيل وضع الاختبار للمتابعة المركّزة' : 'تم إنهاء وضع الاختبار', 'info');
              }}
              className={`px-3 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer ${
                examModeActive ? 'bg-rose-600 text-white' : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              <ShieldAlert className="w-4 h-4" />
              <span>{examModeActive ? 'وضع الاختبار مفعّل' : 'وضع الاختبار'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowLessonDrawer((v) => !v)}
              className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-amber-300" />
              <span>خطة الدرس</span>
            </button>

            <button
              type="button"
              onClick={() => setLayoutMode((m) => (m === 'grid' ? 'rows' : 'grid'))}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              title="تبديل عرض الشبكة / الصفوف"
            >
              {layoutMode === 'grid' ? <Rows3 className="w-4 h-4" /> : <LayoutGrid className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={refreshHub}
              disabled={loading}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              title="تحديث حالة الأجهزة"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              data-modal-fs-toggle="true"
              onClick={() => setIsFullscreen((f) => !f)}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              title={isFullscreen ? 'تصغير النافذة' : 'ملء الشاشة'}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-rose-600 text-white cursor-pointer"
              aria-label="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main Workspace Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-5">
          {/* Quick Command Strip: Push URL + Distribute File + Approved App */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center gap-2">
              <Link2 className="w-4 h-4 text-sky-500 shrink-0" />
              <input
                value={pushUrlInput}
                onChange={(e) => setPushUrlInput(e.target.value)}
                placeholder="رابط لفتحه على أجهزة الطلاب..."
                dir="ltr"
                className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              />
              <button
                type="button"
                onClick={handlePushUrlToRoom}
                className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-black cursor-pointer"
              >
                فتح للكل
              </button>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center gap-2">
              <FolderSync className="w-4 h-4 text-emerald-500 shrink-0" />
              <input
                value={distributeFileUrl}
                onChange={(e) => setDistributeFileUrl(e.target.value)}
                placeholder="رابط ملف لتوزيعه للمعمل (LAN/HTTPS)..."
                dir="ltr"
                className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              />
              <button
                type="button"
                onClick={handleDistributeFile}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer"
              >
                توزيع
              </button>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center gap-2">
              <Play className="w-4 h-4 text-indigo-500 shrink-0" />
              <select
                value={selectedApp}
                onChange={(e) => setSelectedApp(e.target.value)}
                className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold"
              >
                {APPROVED_APPS.map((a) => (
                  <option key={a.id} value={a.id}>{a.label}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  devices
                    .filter((d) => d.status !== 'revoked')
                    .forEach((d) => sendSignedDeviceCommand(d.deviceId, 'launch_approved_app', { appId: selectedApp }));
                }}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black cursor-pointer"
              >
                تشغيل للكل
              </button>
            </div>
          </div>

          {showLessonDrawer && (
            <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 space-y-2">
              <div className="text-xs font-black text-amber-900 dark:text-amber-200">مفكرة وخطة الحصة السريعة للمدرب:</div>
              <textarea
                rows={3}
                value={lessonNote}
                onChange={(e) => {
                  setLessonNote(e.target.value);
                  try { localStorage.setItem('nagah_teacher_lesson_note', e.target.value); } catch {}
                }}
                placeholder="اكتب خطوات الدرس والتمارين التطبيقية المطلوب متابعتها بالمعمل..."
                className="w-full p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-slate-700 text-xs"
              />
            </div>
          )}

          {/* Help Queue & Submissions Alert Strip */}
          {raisedHands.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 space-y-2">
              <div className="text-xs font-black text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                <Hand className="w-4 h-4 text-amber-600" />
                <span>طابور طلبات المساعدة النشط ({raisedHands.length}):</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {raisedHands.map((h) => (
                  <div
                    key={h.studentCode}
                    className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-xs flex items-center gap-2"
                  >
                    <span className="font-black">{h.studentName}</span>
                    <span className="font-mono text-[10px] text-slate-500">({h.studentCode})</span>
                    <button
                      type="button"
                      onClick={() => handleAckHand(h.studentCode, h.studentName)}
                      className="px-2 py-0.5 rounded-lg bg-emerald-600 text-white text-[10px] font-black cursor-pointer"
                    >
                      استلام ✓
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Live Lab PCs Thumbnails Grid */}
          {mergedSeats.length === 0 ? (
            <div className="p-10 text-center rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-500 space-y-2">
              <Monitor className="w-10 h-10 mx-auto text-slate-400" />
              <p className="font-black text-slate-700 dark:text-slate-300">لا توجد محطات معمل متصلة حالياً</p>
              <p>بمجرد تشغيل أجهزة الطلاب أو دخول الطلاب على /kiosk ستظهر مصغراتهم وحالة كل جهاز هنا مباشرة.</p>
            </div>
          ) : (
            <div className={layoutMode === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5' : 'space-y-2.5'}>
              {mergedSeats.map((seat) => {
                const isOnline = seat.status === 'online';
                const hasHand = Boolean(seat.hand);
                return (
                  <div
                    key={seat.seatKey}
                    onClick={() => setSelectedDevice(seat)}
                    className={`rounded-2xl border p-3.5 cursor-pointer transition-all hover:shadow-md ${
                      hasHand
                        ? 'border-amber-400 bg-amber-50/40 dark:bg-amber-950/20 ring-2 ring-amber-400/30'
                        : selectedDevice?.seatKey === seat.seatKey
                        ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/30'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <LogoUpdateProgressRing
                          size={38}
                          strokeWidth={2.5}
                          overrideProgress={
                            typeof seat.downloadProgressPct === 'number' && seat.downloadProgressPct > 0
                              ? seat.downloadProgressPct
                              : undefined
                          }
                          overridePhase={seat.updatePhase}
                        >
                          <div className="w-8 h-8 rounded-full bg-slate-900 text-white text-[11px] font-black flex items-center justify-center overflow-hidden">
                            {seat.studentName ? String(seat.studentName).charAt(0) : <Monitor className="w-4 h-4" />}
                          </div>
                        </LogoUpdateProgressRing>
                        <div className="min-w-0">
                          <div className="text-xs font-black text-slate-900 dark:text-white truncate">{seat.machineName}</div>
                          <div className="text-[10px] text-slate-500 truncate">
                            {seat.labName || 'المعمل'} · {seat.agentVersion || '1.3.0'}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-black flex items-center gap-1 shrink-0 ${
                          isOnline ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {isOnline ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                        <span>{isOnline ? 'متصل' : 'أوفلاين'}</span>
                      </span>
                    </div>

                    {/* Screen Preview Thumbnail */}
                    <div className="aspect-video rounded-xl bg-slate-950 border border-slate-800 overflow-hidden flex items-center justify-center mb-2 relative">
                      {seat.screen?.frame ? (
                        <img src={seat.screen.frame} alt={seat.machineName} className="w-full h-full object-cover" />
                      ) : (
                        <div className="text-center text-slate-500 text-[10px] p-2">
                          <Monitor className="w-5 h-5 mx-auto mb-1 opacity-50" />
                          <span>{isOnline ? 'جاهز — اضغط للتحكم أو طلب الشاشة' : 'الجهاز غير متصل'}</span>
                        </div>
                      )}
                      {hasHand && (
                        <span className="absolute top-1.5 right-1.5 px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black shadow flex items-center gap-1 animate-bounce">
                          <Hand className="w-3 h-3" />
                          طلب مساعدة
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <div className="font-bold text-slate-800 dark:text-slate-200 truncate">
                        {seat.studentName ? `${seat.studentName} (${seat.studentCode})` : 'بدون طالب مسجل'}
                      </div>
                      <div className="font-mono text-[10px] text-slate-500 shrink-0">
                        {typeof seat.latencyMs === 'number' ? `${seat.latencyMs}ms` : '—'}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Selected Student Device Inspector & Remote Mouse/Keyboard Control */}
          {selectedDevice && (
            <div className="p-4 rounded-3xl border border-indigo-300 dark:border-indigo-700 bg-indigo-50/40 dark:bg-slate-800/80 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <Maximize2 className="w-4 h-4 text-indigo-500" />
                    <span>التحكم التفصيلي بالمحطة: {selectedDevice.machineName}</span>
                    {selectedDevice.studentName && (
                      <span className="text-xs text-emerald-600 dark:text-emerald-400">
                        ({selectedDevice.studentName} — {selectedDevice.studentCode})
                      </span>
                    )}
                  </h3>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      sendSignedDeviceCommand(
                        selectedDevice.deviceId,
                        selectedDevice.focusLocked ? 'focus_unlock' : 'focus_lock',
                        { message: 'انتظر وتابع الشرح' }
                      )
                    }
                    className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black flex items-center gap-1 cursor-pointer"
                  >
                    {selectedDevice.focusLocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                    <span>{selectedDevice.focusLocked ? 'فك التركيز' : 'قفل التركيز'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const next = !remoteActive;
                      setRemoteActive(next);
                      sendSignedDeviceCommand(
                        selectedDevice.deviceId,
                        next ? 'remote_control_start' : 'remote_control_stop',
                        { trainerName: 'المدرب' }
                      );
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer ${
                      remoteActive ? 'bg-rose-600 text-white' : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                    }`}
                  >
                    <MousePointer2 className="w-3.5 h-3.5" />
                    <span>{remoteActive ? 'إيقاف التحكم بالماوس والكيبورد' : 'بدء التحكم بالماوس والكيبورد'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      sendSignedDeviceCommand(selectedDevice.deviceId, 'request_screen_share', {
                        trainerName: 'المدرب',
                        lanLiveView: true
                      });
                      if (selectedDevice.studentCode) {
                        fetch('/api/lab/request-screen', {
                          method: 'POST',
                          headers: getTrainerTokenHeaders(),
                          body: JSON.stringify({ studentCode: selectedDevice.studentCode })
                        }).catch(() => {});
                      }
                      onToast?.('تم تشغيل المشاهدة الحية لشاشة الجهاز (LAN أولاً)', 'info');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-black cursor-pointer"
                  >
                    مشاهدة الشاشة حية
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRemoteActive(false);
                      sendSignedDeviceCommand(selectedDevice.deviceId, 'remote_control_stop', {});
                      onToast?.('تم إيقاف عرض شاشة الجهاز', 'info');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-white text-xs font-black cursor-pointer"
                  >
                    إيقاف المشاهدة
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedDevice(null)}
                    className="p-1.5 rounded-xl bg-slate-200 dark:bg-slate-700 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {remoteActive && (
                <div className="space-y-3">
                  <div
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const xNorm = Number(((e.clientX - rect.left) / Math.max(1, rect.width)).toFixed(4));
                      const yNorm = Number(((e.clientY - rect.top) / Math.max(1, rect.height)).toFixed(4));
                      sendSignedDeviceCommand(selectedDevice.deviceId, 'remote_mouse_click', {
                        xNorm,
                        yNorm,
                        button: 'left'
                      });
                    }}
                    className="relative aspect-video max-h-72 mx-auto rounded-2xl bg-slate-950 border-2 border-rose-500 overflow-hidden flex items-center justify-center cursor-crosshair"
                  >
                    {selectedDevice.screen?.frame ? (
                      <img src={selectedDevice.screen.frame} alt="Remote" className="w-full h-full object-contain pointer-events-none" />
                    ) : (
                      <span className="text-xs text-slate-400">انقر داخل الإطار لإرسال نقرة ماوس نسبية لجهاز الطالب (يتطلب تشغيل وكيل Windows)</span>
                    )}
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-black">
                      LIVE REMOTE MOUSE ACTIVE
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Keyboard className="w-4 h-4 text-indigo-500 shrink-0" />
                    <input
                      value={remoteKeyInput}
                      onChange={(e) => setRemoteKeyInput(e.target.value)}
                      placeholder="اكتب نصاً لإرساله عبر لوحة مفاتيح جهاز الطالب..."
                      className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!remoteKeyInput.trim()) return;
                        sendSignedDeviceCommand(selectedDevice.deviceId, 'remote_key_press', { text: remoteKeyInput });
                        setRemoteKeyInput('');
                      }}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black flex items-center gap-1 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>إرسال</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Recent Student Submissions («حفظ وتسليم إلى النجاح») */}
          {submissions.length > 0 && (
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="text-xs font-black text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span>أحدث تسليمات الطلاب المجمّعة ({submissions.length})</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {submissions.slice(0, 6).map((s) => (
                  <div key={s.id} className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-black truncate">{s.fileName}</div>
                      <div className="text-[10px] text-slate-500 truncate">{s.studentName || s.studentCode} · {s.transferOrigin}</div>
                    </div>
                    {s.fileUrl && (
                      <a href={s.fileUrl} target="_blank" rel="noopener noreferrer" className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-600 shrink-0">
                        <Download className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
