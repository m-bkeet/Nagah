import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Hand,
  MessageSquare,
  Camera,
  MonitorUp,
  MonitorOff,
  Send,
  X,
  CheckCircle2,
  Loader2,
  Image as ImageIcon
} from 'lucide-react';

export interface LabReplyMessage {
  id: string;
  fromRole: 'student' | 'trainer';
  text: string;
  screenshot?: string;
  createdAt: number;
}

interface LabStudentHelpBarProps {
  studentCode: string;
  studentName: string;
  wsConnected: boolean;
  sendWs: (event: string, data?: any) => boolean;
  handRaised: boolean;
  onHandRaisedChange: (raised: boolean) => void;
  messages: LabReplyMessage[];
  screenShareRequestedBy?: string | null;
  onDismissScreenRequest: () => void;
  onMessageSent?: (msg: LabReplyMessage) => void;
  compact?: boolean;
}

const QUICK_HELP_PRESETS = [
  'عندي سؤال في الشرح',
  'الجهاز معلق أو بطيء',
  'محتاج مساعدة في التطبيق العملي',
  'الاختبار أو الملف مش ظاهر عندي'
];

export const LabStudentHelpBar: React.FC<LabStudentHelpBarProps> = ({
  studentCode,
  studentName,
  wsConnected,
  sendWs,
  handRaised,
  onHandRaisedChange,
  messages,
  screenShareRequestedBy,
  onDismissScreenRequest,
  onMessageSent,
  compact = false
}) => {
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [helpText, setHelpText] = useState('');
  const [attachedScreenshot, setAttachedScreenshot] = useState<string>('');
  const [isCapturingShot, setIsCapturingShot] = useState(false);
  const [isSharingScreen, setIsSharingScreen] = useState(false);
  const [isDragOverShot, setIsDragOverShot] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const flashToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3200);
  };

  const stopScreenShare = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
      videoRef.current = null;
    }
    setIsSharingScreen(false);
    try {
      if (typeof window !== 'undefined' && window.parent && window.parent !== window) {
        window.parent.postMessage({ source: 'nagah-kiosk', action: 'screen_share_toggle', active: false, studentCode }, '*');
      }
    } catch {}
    sendWs('student:screen_stop', { studentCode });
    fetch('/api/lab/screen-stop', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentCode })
    }).catch(() => {});
  };

  useEffect(() => {
    const handleDesktopMsg = (ev: MessageEvent) => {
      const msg = ev?.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.source === 'nagah-desktop-agent' && msg.action === 'screen_share_state') {
        setIsSharingScreen(Boolean(msg.active));
        if (msg.active) onDismissScreenRequest();
      }
    };
    window.addEventListener('message', handleDesktopMsg);
    return () => window.removeEventListener('message', handleDesktopMsg);
  }, [onDismissScreenRequest]);

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => {
    if (!isHelpOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsHelpOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isHelpOpen]);

  const captureFrameFromVideo = (video: HTMLVideoElement, maxW = 960, quality = 0.65): string => {
    const w = video.videoWidth || 1280;
    const h = video.videoHeight || 720;
    const scale = Math.min(1, maxW / Math.max(1, w));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', quality);
  };

  const handleToggleHand = async () => {
    const next = !handRaised;
    onHandRaisedChange(next);
    flashToast(next ? '✋ تم رفع يدك — سيراك المدرب فوراً' : 'تم إنزال اليد');
    const payload = {
      studentCode,
      studentName,
      raised: next,
      reason: 'طلب مساعدة من المعمل'
    };
    sendWs('student:raise_hand', payload);
    try {
      await fetch('/api/lab/raise-hand', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } catch {
      // WS already sent above
    }
  };

  const handleCaptureOneScreenshot = async () => {
    if (!navigator.mediaDevices?.getDisplayMedia) {
      fileInputRef.current?.click();
      return;
    }
    setIsCapturingShot(true);
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 5 },
        audio: false
      });
      const video = document.createElement('video');
      video.srcObject = stream;
      video.muted = true;
      await video.play();
      await new Promise((r) => setTimeout(r, 250));
      const frame = captureFrameFromVideo(video, 1024, 0.72);
      stream.getTracks().forEach((t) => t.stop());
      if (frame) {
        setAttachedScreenshot(frame);
        setIsHelpOpen(true);
        flashToast('📸 تم التقاط الشاشة — اضغط إرسال للمدرب');
      }
    } catch {
      // User cancelled screen picker
    } finally {
      setIsCapturingShot(false);
    }
  };

  const handleStartLiveScreenShare = async () => {
    if (isSharingScreen) {
      stopScreenShare();
      flashToast('تم إيقاف مشاركة شاشتك');
      return;
    }
    const desktopBridge = typeof window !== 'undefined' ? (window as any).nagahDesktop : null;
    if (desktopBridge && typeof window !== 'undefined' && window.parent && window.parent !== window) {
      try {
        window.parent.postMessage(
          { source: 'nagah-kiosk', action: 'screen_share_toggle', active: true, studentCode, studentName },
          '*'
        );
        setIsSharingScreen(true);
        onDismissScreenRequest();
        flashToast('🖥️ جاري مشاركة شاشتك للمدرب عبر تطبيق المعمل الآن');
        return;
      } catch {}
    }
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setIsHelpOpen(true);
      flashToast('المتصفح يتطلب رابطاً آمناً لبث الشاشة الحية — يمكنك إرسال لقطة/صورة للشاشة من هنا');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 5 },
        audio: false
      });
      const video = document.createElement('video');
      video.srcObject = stream;
      video.muted = true;
      await video.play();
      streamRef.current = stream;
      videoRef.current = video;
      setIsSharingScreen(true);
      onDismissScreenRequest();

      let frameCounter = 0;
      const pushFrame = () => {
        if (!videoRef.current || !streamRef.current) return;
        const frame = captureFrameFromVideo(videoRef.current, 900, 0.58);
        if (!frame) return;
        const sentOverWs = sendWs('student:screen_frame', {
          studentCode,
          studentName,
          frame,
          isLive: true
        });
        // Always HTTP-sync the first frame and whenever WS is offline so trainer sees it instantly
        if (!sentOverWs || frameCounter === 0 || frameCounter % 4 === 0) {
          fetch('/api/lab/screen-frame', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              studentCode,
              studentName,
              frame,
              isLive: true
            })
          }).catch(() => {});
        }
        frameCounter += 1;
      };

      setTimeout(pushFrame, 250);
      intervalRef.current = setInterval(pushFrame, 1400);

      stream.getVideoTracks()[0]?.addEventListener('ended', () => {
        stopScreenShare();
      });
      flashToast('🖥️ شاشتك معروضة للمدرب الآن');
    } catch (err: any) {
      const errName = String(err?.name || '');
      if (errName === 'NotAllowedError' || errName === 'SecurityError') {
        setIsHelpOpen(true);
        flashToast('⚠️ تعذّر بث الشاشة الحية من هذه النافذة — يمكنك رفع أو لصق لقطة شاشة لإرسالها للمدرب');
      }
    }
  };

  // Item 11: shared image ingestion for file picker, drag & drop, and Ctrl+V paste
  const ingestScreenshotFile = (file: File | null | undefined): boolean => {
    if (!file) return false;
    if (!String(file.type || '').startsWith('image/')) {
      flashToast('يرجى اختيار ملف صورة (PNG / JPG / WEBP)');
      return false;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        try {
          const scale = Math.min(1, 1024 / Math.max(1, img.width));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            setAttachedScreenshot(canvas.toDataURL('image/jpeg', 0.72));
            setIsHelpOpen(true);
            flashToast('📎 تم إرفاق اللقطة — اضغط إرسال للمدرب');
          }
        } catch {
          flashToast('تعذّر معالجة الصورة — جرّب صورة أخرى');
        }
      };
      img.onerror = () => flashToast('تعذّر قراءة الصورة المرفقة');
      img.src = String(reader.result || '');
    };
    reader.onerror = () => flashToast('تعذّر قراءة الملف');
    reader.readAsDataURL(file);
    return true;
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    ingestScreenshotFile(file);
  };

  // Ctrl+V paste support while the help dialog is open (image or text)
  useEffect(() => {
    if (!isHelpOpen) return;
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      const items = Array.from(e.clipboardData?.items || []);
      const imageItem = items.find((it) => String(it.type || '').startsWith('image/'));
      if (imageItem) {
        const file = imageItem.getAsFile();
        if (file) {
          e.preventDefault();
          ingestScreenshotFile(file);
          return;
        }
      }
      // Let normal text paste into the textarea happen natively; otherwise paste into help text
      if (target && (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT')) return;
      const text = e.clipboardData?.getData('text/plain') || '';
      if (text) {
        e.preventDefault();
        setHelpText((prev) => (prev ? `${prev} ${text}` : text));
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [isHelpOpen]);

  const handleSendHelp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = helpText.trim();
    if (!trimmed && !attachedScreenshot) return;
    const textToSend = trimmed || '📸 لقطة شاشة للمدرب';
    const shotToSend = attachedScreenshot || undefined;
    setHelpText('');
    setAttachedScreenshot('');
    try {
      const res = await fetch('/api/lab/help-message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentCode,
          studentName,
          text: textToSend,
          screenshot: shotToSend
        })
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.message) {
        onMessageSent?.(json.message);
        flashToast('✅ وصلت رسالتك للمدرب بنجاح');
        return;
      }
    } catch {
      // fallback to WS below
    }
    sendWs('student:help_message', {
      studentCode,
      studentName,
      text: textToSend,
      screenshot: shotToSend
    });
    flashToast('✅ وصلت رسالتك للمدرب');
  };

  const latestTrainerReply = [...messages].reverse().find((m) => m.fromRole === 'trainer');

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFilePick}
      />

      {/* Action Buttons Strip (fits cleanly in slim top bar or mobile bottom bar) */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={handleToggleHand}
          title={handRaised ? 'إنزال اليد' : 'رفع اليد لطلب مساعدة المدرب'}
          className={`px-2.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer border whitespace-nowrap ${
            handRaised
              ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm'
              : 'bg-amber-50 hover:bg-amber-100 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-500/30'
          }`}
        >
          <Hand className={`w-3.5 h-3.5 ${handRaised ? 'animate-bounce' : ''}`} />
          {!compact && <span>{handRaised ? 'يدك مرفوعة' : 'رفع اليد'}</span>}
        </button>

        <button
          type="button"
          onClick={() => setIsHelpOpen(true)}
          title="إرسال رسالة أو لقطة شاشة للمدرب"
          className="relative px-2.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 bg-sky-50 hover:bg-sky-100 dark:bg-sky-500/15 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-500/30 transition-all cursor-pointer whitespace-nowrap"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          {!compact && <span className="hidden sm:inline">مساعدة</span>}
          {messages.length > 0 && (
            <span className="min-w-[16px] h-4 px-1 rounded-full bg-sky-600 text-white text-[10px] font-black flex items-center justify-center tabular-nums">
              {messages.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={handleStartLiveScreenShare}
          title={isSharingScreen ? 'إيقاف مشاركة شاشتك' : 'مشاركة شاشتك للمدرب'}
          className={`px-2.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer border whitespace-nowrap ${
            isSharingScreen
              ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm animate-pulse'
              : 'bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
          }`}
        >
          {isSharingScreen ? <MonitorOff className="w-3.5 h-3.5" /> : <MonitorUp className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
          {!compact && <span className="hidden sm:inline">{isSharingScreen ? 'إيقاف البث' : 'شاشتي'}</span>}
        </button>
      </div>

      {/* Trainer Screen Share Request Banner (portaled to body so header backdrop-blur never clips it) */}
      {screenShareRequestedBy && !isSharingScreen && typeof document !== 'undefined' && createPortal(
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[260] w-[92vw] max-w-md bg-white dark:bg-slate-900 border-2 border-emerald-400 rounded-2xl shadow-2xl p-4 flex flex-col gap-3" dir="rtl">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <MonitorUp className="w-5 h-5" />
            </div>
            <div className="text-right">
              <div className="text-xs font-black text-slate-900 dark:text-white">
                {screenShareRequestedBy} يطلب مشاهدة شاشتك للمساعدة
              </div>
              <div className="text-[11px] text-slate-500">عبر الشبكة المحلية — يمكنك الإيقاف في أي وقت</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleStartLiveScreenShare}
              className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black cursor-pointer"
            >
              موافق — اعرض شاشتي
            </button>
            <button
              type="button"
              onClick={() => {
                onDismissScreenRequest();
                fetch('/api/lab/screen-request/dismiss', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ studentCode })
                }).catch(() => {});
              }}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
            >
              لاحقاً
            </button>
          </div>
        </div>,
        (document.fullscreenElement || document.body)
      )}

      {/* Subtle Floating Toast */}
      {toastMsg && typeof document !== 'undefined' && createPortal(
        <div className="fixed bottom-5 right-5 z-[270] px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold shadow-xl flex items-center gap-2" dir="rtl">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>,
        (document.fullscreenElement || document.body)
      )}

      {/* Student Help & Screenshot Modal (portaled to body with clear Close X + Escape + backdrop click) */}
      {isHelpOpen && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[280] bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
          dir="rtl"
          onClick={() => setIsHelpOpen(false)}
        >
          <div
            className={`bg-white dark:bg-slate-900 border-2 w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[84dvh] transition-colors ${
              isDragOverShot ? 'border-sky-500 ring-4 ring-sky-200/70' : 'border-slate-200 dark:border-slate-700'
            }`}
            onClick={(e) => e.stopPropagation()}
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setIsDragOverShot(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              setIsDragOverShot(false);
            }}
            onDrop={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setIsDragOverShot(false);
              const file = e.dataTransfer?.files?.[0];
              if (file) ingestScreenshotFile(file);
            }}
          >
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 bg-sky-50/80 dark:bg-slate-900 shrink-0">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-sky-600 shrink-0" />
                <h3 className="text-sm font-black text-slate-900 dark:text-white">تواصل مع المدرب (شبكة محلية)</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsHelpOpen(false)}
                aria-label="إغلاق"
                title="إغلاق"
                className="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/15 dark:hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 text-xs font-black flex items-center gap-1 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
                <span>إغلاق</span>
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-3 flex-1 min-h-0">
              {latestTrainerReply && (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-700/40 text-xs text-emerald-900 dark:text-emerald-200 font-bold">
                  رد المدرب: {latestTrainerReply.text}
                </div>
              )}

              {messages.length > 0 && (
                <div className="space-y-2 max-h-48 overflow-y-auto p-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800">
                  {messages.slice(-12).map((m) => (
                    <div
                      key={m.id}
                      className={`p-2.5 rounded-xl text-xs max-w-[88%] ${
                        m.fromRole === 'trainer'
                          ? 'bg-emerald-600 text-white mr-auto'
                          : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 ml-auto'
                      }`}
                    >
                      <div className="font-bold">{m.text}</div>
                      {m.screenshot && (
                        <img
                          src={m.screenshot}
                          alt="لقطة شاشة"
                          className="mt-1.5 rounded-lg max-h-28 w-auto border border-slate-200"
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Quick 1-click presets */}
              <div className="flex flex-wrap gap-1.5">
                {QUICK_HELP_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setHelpText(preset)}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-sky-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-bold cursor-pointer transition-colors"
                  >
                    {preset}
                  </button>
                ))}
              </div>

              {attachedScreenshot ? (
                <div className="relative rounded-xl overflow-hidden border border-sky-200 bg-slate-50 p-2">
                  <img src={attachedScreenshot} alt="معاينة الشاشة" className="max-h-40 mx-auto rounded-lg object-contain" />
                  <button
                    type="button"
                    onClick={() => setAttachedScreenshot('')}
                    className="absolute top-2 left-2 p-1 rounded-full bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
                    title="إزالة الصورة"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className={`rounded-xl border border-dashed px-3 py-2 text-center text-[11px] font-bold transition-colors ${
                  isDragOverShot
                    ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-200'
                    : 'border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                }`}>
                  📎 اسحب صورة وأفلتها هنا أو الصق لقطة بـ Ctrl+V — أو استخدم الأزرار بالأسفل
                </div>
              )}

              <form onSubmit={handleSendHelp} className="space-y-2.5">
                <textarea
                  rows={2}
                  value={helpText}
                  onChange={(e) => setHelpText(e.target.value)}
                  placeholder="اكتب سؤالك أو المشكلة للمدرب..."
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleCaptureOneScreenshot}
                      disabled={isCapturingShot}
                      className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      {isCapturingShot ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5 text-sky-600" />}
                      <span>لقطة شاشة</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <ImageIcon className="w-3.5 h-3.5 text-indigo-600" />
                      <span>صورة</span>
                    </button>
                  </div>
                  <button
                    type="submit"
                    disabled={!helpText.trim() && !attachedScreenshot}
                    className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>إرسال للمدرب</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>,
        (document.fullscreenElement || document.body)
      )}
    </>
  );
};
