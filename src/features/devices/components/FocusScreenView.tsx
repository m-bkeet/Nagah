import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Monitor, 
  Laptop, 
  Tv, 
  ZoomIn, 
  Radio, 
  Lock, 
  Maximize2, 
  X,
  Play,
  Square,
  ShieldCheck,
  RefreshCw,
  Power,
  RotateCcw,
  MessageSquare,
  Globe,
  AppWindow,
  MousePointer,
  Sparkles,
  ShieldAlert,
  Camera,
  Video,
  Pause,
  Save,
  Clock,
  CheckCircle2,
  FileText
} from 'lucide-react';
import { LabDevice, DeviceCommand } from '../types/deviceTypes';
import { screenApiService, DeviceScreenFrame, TemporaryScreenshotRecord, ExamRecordingRecord } from '../services/screenApiService';
import { remoteControlApiService } from '../services/remoteControlApiService';
import { RemoteInputEvent } from '../../../server/remoteControlSessionRegistryService';

interface FocusScreenViewProps {
  device: LabDevice;
  screenFrame: DeviceScreenFrame | null;
  isLive: boolean;
  ageSeconds: number;
  onClose: () => void;
  onOpenMagnifier: (device: LabDevice) => void;
  onExecuteCommand: (cmd: DeviceCommand) => void;
}

export const FocusScreenView: React.FC<FocusScreenViewProps> = ({
  device,
  screenFrame,
  isLive,
  ageSeconds,
  onClose,
  onOpenMagnifier,
  onExecuteCommand,
}) => {
  const [activeTab, setActiveTab] = useState<'LIVE' | 'COMMANDS' | 'AUDIT'>('LIVE');
  const [msgInput, setMsgInput] = useState('');
  const [urlInput, setUrlInput] = useState('https://nagah-lab.app');
  const [appInput, setAppInput] = useState('vscode');

  // Screenshot & Exam Recording states
  const [currentScreenshot, setCurrentScreenshot] = useState<TemporaryScreenshotRecord | null>(null);
  const [screenshotMsg, setScreenshotMsg] = useState<string>('');
  const [examRecording, setExamRecording] = useState<ExamRecordingRecord | null>(null);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);

  // Remote Control state
  const [isRemoteActive, setIsRemoteActive] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [remoteStatusMsg, setRemoteStatusMsg] = useState<string>('');
  const imgContainerRef = useRef<HTMLDivElement>(null);
  const sequenceCounterRef = useRef(0);
  const lastMouseMoveRef = useRef(0);

  // Check initial exam recording status on mount
  useEffect(() => {
    screenApiService.getExamRecordingStatus(device.id).then((rec) => {
      if (rec) setExamRecording(rec);
    });
  }, [device.id]);

  // Exam recording timer increment
  useEffect(() => {
    if (examRecording?.status === 'RECORDING') {
      const interval = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [examRecording?.status]);

  const handleCaptureScreenshot = async () => {
    setScreenshotMsg('جاري التقاط الشاشة الفوري (On-Demand Screenshot)...');
    const screenshot = await screenApiService.requestScreenshot(device.id);
    if (screenshot) {
      setCurrentScreenshot(screenshot);
      setScreenshotMsg(`تم التقاط الشاشة بنجاح! كود الالتقاط: ${screenshot.screenshotId} (مؤقت في الذاكرة)`);
    } else {
      setScreenshotMsg('فشل التقاط الشاشة. تأكد من اتصال الـ Windows Agent.');
    }
  };

  const handleRequestStudentScreenshot = async () => {
    setScreenshotMsg('جاري إرسال إشعار طلب الشاشة للطالب...');
    const ok = await screenApiService.requestStudentScreenshot(device.id, 'طلب الشاشة الحية للمتابعة الدراسية');
    if (ok) {
      setScreenshotMsg('تم إرسال طلب التقاط الشاشة لقاموس الطالب بنجاح.');
    } else {
      setScreenshotMsg('فشل إرسال الطلب للطالب.');
    }
  };

  const handleSaveScreenshotExplicitly = async () => {
    if (currentScreenshot) {
      const ok = await screenApiService.saveScreenshotExplicitly(currentScreenshot.screenshotId, 'حفظ يدوي بواسطة المدرب');
      if (ok) {
        setScreenshotMsg('تم حفظ لقطة الشاشة بشكل دائم في سجل الاختبارات والتدقيق.');
        setCurrentScreenshot({ ...currentScreenshot, isSavedExplicitly: true });
      }
    }
  };

  const handleStartExamRecording = async () => {
    const rec = await screenApiService.startExamRecording(device.id, 'EXAM-PRA-01', device.currentStudent?.studentName || 'STD-UNKNOWN');
    if (rec) {
      setExamRecording(rec);
      setRecordingSeconds(0);
    }
  };

  const handlePauseExamRecording = async () => {
    const rec = await screenApiService.pauseExamRecording(device.id);
    if (rec) setExamRecording(rec);
  };

  const handleResumeExamRecording = async () => {
    const rec = await screenApiService.resumeExamRecording(device.id);
    if (rec) setExamRecording(rec);
  };

  const handleStopExamRecording = async () => {
    const rec = await screenApiService.stopExamRecording(device.id);
    if (rec) setExamRecording(rec);
  };

  const triggerCommand = (commandType: any, params?: Record<string, any>) => {
    const cmd: DeviceCommand = {
      id: `CMD-${Date.now()}`,
      deviceId: device.id,
      deviceName: device.name,
      commandType,
      params,
      status: 'EXECUTED',
      requestedBy: 'المدير العام',
      requestedRole: 'SUPER_ADMIN',
      timestamp: new Date().toLocaleTimeString('ar-EG'),
      executionDetails: `تم تنفيذ أمر ${commandType} بنجاح`
    };
    onExecuteCommand(cmd);
  };

  const handleStartRemoteControl = async () => {
    setRemoteStatusMsg('جاري طلب جلسة التحكم المباشر وتفويض الصلاحيات...');
    const session = await remoteControlApiService.startSession(device.id);
    if (session && session.status === 'ACTIVE') {
      setIsRemoteActive(true);
      setSessionId(session.sessionId);
      setRemoteStatusMsg(`التحكم المباشر نشط (الجلسة: ${session.sessionId})`);
    } else {
      setRemoteStatusMsg('فشل بدء جلسة التحكم المباشر. تأكد من صلاحيات المدير.');
    }
  };

  const handleStopRemoteControl = async () => {
    if (sessionId) {
      await remoteControlApiService.endSession(device.id);
    }
    setIsRemoteActive(false);
    setSessionId(null);
    setRemoteStatusMsg('تم إنهاء جلسة التحكم المباشر.');
  };

  // ESC Key Emergency Stop Handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isRemoteActive) {
        handleStopRemoteControl();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isRemoteActive, sessionId]);

  // Send input batch throttled/debounced
  const sendInputEvent = useCallback(async (evOmitSeq: Omit<RemoteInputEvent, 'sequenceNumber' | 'sessionId' | 'deviceId' | 'eventId' | 'timestamp'>) => {
    if (!isRemoteActive || !sessionId) return;
    sequenceCounterRef.current++;
    const fullEvent: RemoteInputEvent = {
      eventId: `EVT-${Date.now()}-${sequenceCounterRef.current}`,
      sessionId,
      deviceId: device.id,
      sequenceNumber: sequenceCounterRef.current,
      timestamp: Date.now(),
      ...evOmitSeq
    };
    await remoteControlApiService.sendInputBatch(device.id, [fullEvent]);
  }, [isRemoteActive, sessionId, device.id]);

  // Mouse event handlers over screen canvas
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isRemoteActive || !imgContainerRef.current) return;
    const now = Date.now();
    if (now - lastMouseMoveRef.current < 35) return; // ~30 FPS throttling for mouse move
    lastMouseMoveRef.current = now;

    const rect = imgContainerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));

    sendInputEvent({
      eventType: 'mousemove',
      xNormalized: x,
      yNormalized: y
    });
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isRemoteActive || !imgContainerRef.current) return;
    const rect = imgContainerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const btn = e.button === 2 ? 'right' : e.button === 1 ? 'middle' : 'left';

    sendInputEvent({
      eventType: 'mousedown',
      xNormalized: x,
      yNormalized: y,
      button: btn
    });
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isRemoteActive || !imgContainerRef.current) return;
    const rect = imgContainerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const btn = e.button === 2 ? 'right' : e.button === 1 ? 'middle' : 'left';

    sendInputEvent({
      eventType: 'mouseup',
      xNormalized: x,
      yNormalized: y,
      button: btn
    });
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!isRemoteActive) return;
    sendInputEvent({
      eventType: 'wheel',
      deltaX: e.deltaX,
      deltaY: e.deltaY
    });
  };

  // Keyboard event capture during active control
  const handleCanvasKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!isRemoteActive) return;
    e.preventDefault();
    sendInputEvent({
      eventType: 'keydown',
      key: e.key,
      code: e.code,
      modifiers: {
        ctrl: e.ctrlKey,
        shift: e.shiftKey,
        alt: e.altKey
      }
    });
  };

  const handleCanvasKeyUp = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!isRemoteActive) return;
    e.preventDefault();
    sendInputEvent({
      eventType: 'keyup',
      key: e.key,
      code: e.code,
      modifiers: {
        ctrl: e.ctrlKey,
        shift: e.shiftKey,
        alt: e.altKey
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex flex-col font-sans" dir="rtl">
      {/* Top Workspace Header */}
      <div className="bg-[#0f172a] px-4 py-3 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-purple-600/20 text-purple-400 rounded-xl border border-purple-500/30">
            {device.type === 'TRAINER_PC' ? <Monitor size={20} /> : <Laptop size={20} />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-black text-white">{device.name} ({device.id})</h2>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                isLive ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
              }`}>
                {isLive ? 'بث حي متصل (Live)' : `آخر التقاط (منذ ${ageSeconds}ث)`}
              </span>
              {isRemoteActive && (
                <span className="px-2.5 py-0.5 bg-red-500/20 text-red-300 rounded-full text-[10px] font-black border border-red-500/40 animate-pulse flex items-center gap-1">
                  <ShieldAlert size={12} />
                  التحكم المباشر مفعل (Active Control)
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400">
              المعمل: {device.labName} | الطالب الحالي: <span className="text-purple-300 font-bold">{device.currentStudent?.studentName || 'غير مسجل'}</span>
            </p>
          </div>
        </div>

        {/* Toolbar Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => onOpenMagnifier(device)}
            className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-md"
          >
            <ZoomIn size={14} />
            عدسة الفحص والدقة (Magnifier)
          </button>

          {!isRemoteActive ? (
            <button
              onClick={handleStartRemoteControl}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-md animate-pulse"
            >
              <MousePointer size={14} />
              بدء التحكم المباشر (Start Remote Control)
            </button>
          ) : (
            <button
              onClick={handleStopRemoteControl}
              className="px-3 py-1.5 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-md"
            >
              <X size={14} />
              إيقاف التحكم (Stop Control - ESC)
            </button>
          )}

          <button
            onClick={onClose}
            className="p-1.5 bg-slate-800 hover:bg-red-600 text-slate-300 hover:text-white rounded-xl transition-all cursor-pointer border border-slate-700"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Main Workspace Body */}
      <div className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-4 gap-4 p-4">
        {/* Left/Center Canvas View */}
        <div className="lg:col-span-3 bg-[#0f172a] rounded-2xl border border-slate-800 p-3 flex flex-col justify-between overflow-hidden shadow-2xl relative">
          <div 
            ref={imgContainerRef}
            onMouseMove={handleMouseMove}
            onMouseDown={handleMouseDown}
            onMouseUp={handleMouseUp}
            onWheel={handleWheel}
            onKeyDown={handleCanvasKeyDown}
            onKeyUp={handleCanvasKeyUp}
            tabIndex={0}
            className={`flex-1 flex items-center justify-center bg-slate-950/60 rounded-xl overflow-hidden border relative outline-none ${
              isRemoteActive ? 'border-red-500/80 ring-2 ring-red-500/30 cursor-crosshair' : 'border-slate-800/80'
            }`}
          >
            {screenFrame?.base64Image ? (
              <img
                src={screenFrame.base64Image}
                alt={`Screen capture for ${device.id}`}
                className="max-h-full max-w-full object-contain rounded-lg shadow-2xl select-none pointer-events-none"
              />
            ) : (
              <div className="text-center p-8 text-slate-500 space-y-3">
                <Radio size={36} className="mx-auto text-purple-400 animate-pulse" />
                <p className="text-sm font-bold text-slate-300">جاري استلام إطارات الشاشة من الـ Windows Agent...</p>
                <p className="text-xs text-slate-500">تأكد من تشغيل Nagah Windows Agent Service على الجهاز</p>
              </div>
            )}

            {/* Active Control Overlay Watermark */}
            {isRemoteActive && (
              <div className="absolute inset-0 border-4 border-red-500/30 pointer-events-none flex flex-col justify-between p-3">
                <div className="bg-red-600/90 text-white px-3 py-1 rounded-lg text-xs font-black shadow-lg self-start flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-white animate-ping" />
                  <span>التحكم المباشر بالماوس والكيبورد نشط (اضغط ESC للإيقاف الفوري)</span>
                </div>
              </div>
            )}

            {/* Live Indicator Watermark */}
            <div className="absolute top-3 right-3 bg-slate-900/80 backdrop-blur-md px-3 py-1 rounded-lg border border-slate-700/80 flex items-center gap-2 text-[10px] font-mono text-slate-300">
              <span className={`w-2 h-2 rounded-full ${isLive ? 'bg-emerald-400 animate-ping' : 'bg-amber-400'}`} />
              <span>{screenFrame?.width || 640}x{screenFrame?.height || 360} ({screenFrame?.encoding || 'JPEG'})</span>
            </div>
          </div>

          {/* Quick Action Footer Strip */}
          <div className="mt-3 pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <div className="flex items-center gap-3">
              <span>وضع البث: <strong className="text-purple-400 font-mono">FOCUS MODE (10 FPS)</strong></span>
              <span>حالة التحكم: <strong className={isRemoteActive ? 'text-red-400 font-bold' : 'text-slate-300'}>{remoteStatusMsg || 'خامل (جاهز للتحكم)'}</strong></span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => triggerCommand(device.status === 'LOCKED' ? 'UNLOCK' : 'LOCK')}
                className="px-2.5 py-1 bg-amber-600/20 hover:bg-amber-600 text-amber-300 hover:text-white rounded-lg transition-all cursor-pointer font-bold border border-amber-500/30"
              >
                {device.status === 'LOCKED' ? 'إلغاء قفل الجهاز' : 'قفل الشاشة فوراً'}
              </button>
            </div>
          </div>
        </div>

        {/* Right Sidebar - Action Panel */}
        <div className="bg-[#0f172a] rounded-2xl border border-slate-800 p-4 flex flex-col justify-between space-y-4">
          <div>
            <h3 className="text-xs font-black text-white border-b border-slate-800 pb-2 mb-3 flex items-center gap-1.5">
              <Sparkles size={14} className="text-purple-400" />
              لوحة التحكم والسيطرة عن بعد (Agent Actions):
            </h3>

            <div className="space-y-3">
              {/* Send Notification Message */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-300 flex items-center gap-1">
                  <MessageSquare size={12} className="text-purple-400" />
                  إرسال رسالة تنبيه للطالب:
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={msgInput}
                    onChange={(e) => setMsgInput(e.target.value)}
                    placeholder="اكتب التنبيه هنا..."
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-purple-500"
                  />
                  <button
                    onClick={() => {
                      if (msgInput.trim()) {
                        triggerCommand('SEND_MESSAGE', { message: msgInput });
                        setMsgInput('');
                      }
                    }}
                    className="px-2.5 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-bold transition-all cursor-pointer"
                  >
                    إرسال
                  </button>
                </div>
              </div>

              {/* Open URL */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-300 flex items-center gap-1">
                  <Globe size={12} className="text-indigo-400" />
                  فتح رابط بالمتصفح (Browser URL):
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    onClick={() => triggerCommand('OPEN_URL', { url: urlInput })}
                    className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-all cursor-pointer"
                  >
                    فتح
                  </button>
                </div>
              </div>

              {/* Open Allowlisted App */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-300 flex items-center gap-1">
                  <AppWindow size={12} className="text-emerald-400" />
                  تشغيل تطبيق مسموح (Allowlisted App):
                </label>
                <div className="flex gap-1.5">
                  <select
                    value={appInput}
                    onChange={(e) => setAppInput(e.target.value)}
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="vscode">VS Code</option>
                    <option value="chrome">Google Chrome</option>
                    <option value="notepad">Notepad</option>
                    <option value="mspaint">MS Paint</option>
                    <option value="python">Python IDLE</option>
                  </select>
                  <button
                    onClick={() => triggerCommand('OPEN_APPLICATION', { appName: appInput })}
                    className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-all cursor-pointer"
                  >
                    تشغيل
                  </button>
                </div>
              </div>

              {/* On-Demand Screenshot & Student Request Section */}
              <div className="pt-2 border-t border-slate-800 space-y-2">
                <label className="text-[11px] font-bold text-purple-300 flex items-center gap-1">
                  <Camera size={12} className="text-purple-400" />
                  التقاط الشاشة عند الطلب (On-Demand Screenshot):
                </label>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={handleCaptureScreenshot}
                    className="px-2.5 py-1.5 bg-purple-600/30 hover:bg-purple-600 text-purple-200 hover:text-white rounded-lg text-[11px] font-bold transition-all cursor-pointer border border-purple-500/40 flex items-center justify-center gap-1"
                  >
                    <Camera size={12} />
                    <span>التقاط الشاشة الآن</span>
                  </button>

                  <button
                    onClick={handleRequestStudentScreenshot}
                    className="px-2.5 py-1.5 bg-indigo-600/30 hover:bg-indigo-600 text-indigo-200 hover:text-white rounded-lg text-[11px] font-bold transition-all cursor-pointer border border-indigo-500/40 flex items-center justify-center gap-1"
                  >
                    <MessageSquare size={12} />
                    <span>طلب شاشة الطالب</span>
                  </button>
                </div>

                {screenshotMsg && (
                  <p className="text-[10px] font-bold text-purple-300 bg-purple-950/40 p-1.5 rounded-md border border-purple-800/40">
                    {screenshotMsg}
                  </p>
                )}

                {currentScreenshot && (
                  <div className="p-2 bg-slate-900 rounded-lg border border-slate-800 space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] text-slate-300">
                      <span className="font-mono font-bold">{currentScreenshot.screenshotId}</span>
                      <span className="text-amber-400">{currentScreenshot.isSavedExplicitly ? 'محفوظ دائم' : 'مؤقت (TTL)'}</span>
                    </div>
                    {!currentScreenshot.isSavedExplicitly && (
                      <button
                        onClick={handleSaveScreenshotExplicitly}
                        className="w-full py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-md text-[10px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer"
                      >
                        <Save size={10} />
                        <span>حفظ اللقطة بشكل دائم</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Practical Exam Screen Recording Section */}
              <div className="pt-2 border-t border-slate-800 space-y-2">
                <label className="text-[11px] font-bold text-red-300 flex items-center gap-1">
                  <Video size={12} className="text-red-400" />
                  تسجيل الشاشة للاختبارات العملية:
                </label>

                {(!examRecording || examRecording.status === 'STOPPED' || examRecording.status === 'FINALIZED' || examRecording.status === 'DELETED') ? (
                  <button
                    onClick={handleStartExamRecording}
                    className="w-full py-1.5 bg-red-600 hover:bg-red-500 text-white rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-md"
                  >
                    <Video size={14} />
                    <span>بدء تسجيل اختبار الطالب</span>
                  </button>
                ) : (
                  <div className="space-y-2 p-2 bg-red-950/30 rounded-xl border border-red-500/30">
                    <div className="flex items-center justify-between text-[10px] text-red-300 font-bold">
                      <div className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                        <span>التسجيل نشط ({recordingSeconds} ثانية)</span>
                      </div>
                      <span className="font-mono text-[9px] bg-slate-900 px-1.5 py-0.5 rounded text-slate-300">
                        {examRecording.storagePolicy}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      {examRecording.status === 'RECORDING' ? (
                        <button
                          onClick={handlePauseExamRecording}
                          className="py-1 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Pause size={12} />
                          <span>إيقاف مؤقت</span>
                        </button>
                      ) : (
                        <button
                          onClick={handleResumeExamRecording}
                          className="py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Play size={12} />
                          <span>استئناف</span>
                        </button>
                      )}

                      <button
                        onClick={handleStopExamRecording}
                        className="py-1 bg-red-600 hover:bg-red-500 text-white rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Square size={12} />
                        <span>إنهاء التسجيل</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* System Control Buttons */}
          <div className="pt-3 border-t border-slate-800 space-y-2">
            <button
              onClick={() => triggerCommand('RESTART')}
              className="w-full py-2 bg-amber-600/20 hover:bg-amber-600 text-amber-300 hover:text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer border border-amber-500/30"
            >
              <RotateCcw size={14} />
              إعادة تشغيل الجهاز (Restart)
            </button>
            <button
              onClick={() => triggerCommand('SHUTDOWN')}
              className="w-full py-2 bg-red-600/20 hover:bg-red-600 text-red-300 hover:text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer border border-red-500/30"
            >
              <Power size={14} />
              إيقاف تشغيل الجهاز (Shutdown)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
