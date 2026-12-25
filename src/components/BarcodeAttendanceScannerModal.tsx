import React, { useEffect, useRef, useState } from 'react';
import {
  QrCode,
  Camera,
  CameraOff,
  CheckCircle2,
  AlertCircle,
  X,
  CreditCard,
  Keyboard,
  RefreshCw,
  Volume2
} from 'lucide-react';
import { Trainee } from '../types';
import { api } from '../services/api';
import { audioService } from '../services/audioService';
import { extractStudentCodeFromScan } from '../utils/qrHelper';
import { normalizeSecretDigits } from '../utils/normalizeDigits';

interface BarcodeAttendanceScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  trainees: Trainee[];
  selectedDate?: string;
  groupId?: string;
  branchId?: string;
  courseId?: string;
  onCheckedIn?: (trainee: Trainee, date: string) => void;
  onOpenCard?: (trainee: Trainee) => void;
}

interface ScanLogItem {
  id: string;
  code: string;
  name: string;
  time: string;
  status: 'ok' | 'duplicate' | 'error';
  message: string;
  trainee?: Trainee;
}

export const BarcodeAttendanceScannerModal: React.FC<BarcodeAttendanceScannerModalProps> = ({
  isOpen,
  onClose,
  trainees,
  selectedDate,
  groupId,
  branchId,
  courseId,
  onCheckedIn,
  onOpenCard
}) => {
  const [scanInput, setScanInput] = useState('');
  const [date, setDate] = useState(selectedDate || new Date().toISOString().split('T')[0]);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [scanLogs, setScanLogs] = useState<ScanLogItem[]>([]);

  const inputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastScanMapRef = useRef<Record<string, number>>({});

  useEffect(() => {
    if (selectedDate) setDate(selectedDate);
  }, [selectedDate]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 120);
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isOpen]);

  const stopCamera = () => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  const findTraineeByScan = (rawValue: string): { trainee?: Trainee; parsedCode: string } => {
    const parsedCode = extractStudentCodeFromScan(rawValue);
    const upper = parsedCode.toUpperCase();
    const digitsOnly = normalizeSecretDigits(rawValue).trim();

    const matched = trainees.find((t) => {
      const tCode = normalizeSecretDigits(String(t.code || '')).trim().toUpperCase();
      const tId = String(t.id || '').trim().toUpperCase();
      const tPhone = normalizeSecretDigits(String(t.phone || '')).trim();
      const tParentPhone = normalizeSecretDigits(String(t.parentPhone || '')).trim();
      return (
        (upper && (tCode === upper || tId === upper)) ||
        (digitsOnly && digitsOnly.length >= 6 && (tPhone === digitsOnly || tParentPhone === digitsOnly))
      );
    });

    return { trainee: matched, parsedCode };
  };

  const handleProcessScan = async (rawValue: string) => {
    const trimmed = String(rawValue || '').trim();
    if (!trimmed) return;

    const { trainee, parsedCode } = findTraineeByScan(trimmed);
    const nowTime = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    if (!trainee) {
      audioService.playError?.();
      setScanLogs((prev) => [
        {
          id: 'scan-' + Date.now(),
          code: parsedCode || trimmed.slice(0, 24),
          name: 'غير مطابق بالنظام',
          time: nowTime,
          status: 'error',
          message: `لم يتم العثور على متدرب بالكود: ${parsedCode || trimmed}`
        },
        ...prev.slice(0, 14)
      ]);
      setScanInput('');
      return;
    }

    const dedupeKey = `${trainee.id}_${date}`;
    const lastTs = lastScanMapRef.current[dedupeKey] || 0;
    if (Date.now() - lastTs < 3500) {
      setScanLogs((prev) => [
        {
          id: 'scan-' + Date.now(),
          code: trainee.code,
          name: trainee.fullName,
          time: nowTime,
          status: 'duplicate',
          message: 'تم مسح هذا الكارنيه للتو (حضور مسجل)',
          trainee
        },
        ...prev.slice(0, 14)
      ]);
      setScanInput('');
      return;
    }

    lastScanMapRef.current[dedupeKey] = Date.now();
    setIsRecording(true);
    try {
      await api.recordAttendance({
        traineeId: trainee.id,
        status: 'present',
        date,
        groupId: trainee.groupId || groupId || '',
        branchId: trainee.branchId || branchId || '',
        courseId: trainee.courseId || courseId || '',
        notes: 'تسجيل فوري بالباركود الذكي'
      });

      audioService.playStarSuccess?.();
      window.dispatchEvent(new CustomEvent('nagah_attendance_updated'));
      onCheckedIn?.(trainee, date);

      setScanLogs((prev) => [
        {
          id: 'scan-' + Date.now(),
          code: trainee.code,
          name: trainee.fullName,
          time: nowTime,
          status: 'ok',
          message: `تم تسجيل الحضور ليوم ${date} بنجاح ✓`,
          trainee
        },
        ...prev.slice(0, 14)
      ]);
    } catch (err: any) {
      setScanLogs((prev) => [
        {
          id: 'scan-' + Date.now(),
          code: trainee.code,
          name: trainee.fullName,
          time: nowTime,
          status: 'error',
          message: err?.message || 'تعذر حفظ الحضور بالسيرفر',
          trainee
        },
        ...prev.slice(0, 14)
      ]);
    } finally {
      setIsRecording(false);
      setScanInput('');
      inputRef.current?.focus();
    }
  };

  const startCameraScanner = async () => {
    setCameraError('');
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraError('المتصفح الحالي لا يدعم تشغيل الكاميرا. يمكنك استخدام قارئ الباركود USB أو إدخال الكود مباشرة.');
      return;
    }

    const DetectorCtor = (window as any).BarcodeDetector;
    if (!DetectorCtor) {
      setCameraError('متصفح هذا الجهاز لا يدعم قراءة QR من الكاميرا مباشرة (BarcodeDetector غير متاح). استخدم كاميرا الهاتف أو قارئ الباركود USB أو أدخل الكود يدوياً.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false
      });
      streamRef.current = stream;
      setIsCameraActive(true);

      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);

      const detector = new DetectorCtor({ formats: ['qr_code', 'code_128', 'code_39', 'ean_13'] });
      let lastDetectTime = 0;

      const tick = async () => {
        if (!streamRef.current) return;
        const now = Date.now();
        if (videoRef.current && videoRef.current.readyState >= 2 && now - lastDetectTime > 380) {
          lastDetectTime = now;
          try {
            const codes = await detector.detect(videoRef.current);
            if (Array.isArray(codes) && codes.length > 0 && codes[0]?.rawValue) {
              await handleProcessScan(codes[0].rawValue);
            }
          } catch {}
        }
        rafRef.current = window.requestAnimationFrame(tick);
      };
      rafRef.current = window.requestAnimationFrame(tick);
    } catch (err: any) {
      stopCamera();
      setCameraError(
        err?.name === 'NotAllowedError'
          ? 'تم رفض إذن الكاميرا. فعّل الكاميرا أو استخدم قارئ الباركود USB.'
          : 'تعذر تشغيل الكاميرا: ' + (err?.message || 'تحقق من توصيل الكاميرا')
      );
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[140] bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-5"
      dir="rtl"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100 modal-dialog-box"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-950/70 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-sm sm:text-base">ماسح باركود وكارنيه الحضور الفوري</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                يدعم كاميرا الهاتف/اللاب وقارئ الباركود USB ولصق رابط الكارنيه مباشرة
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
            title="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 space-y-4">
          {/* Date & Camera Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-300">تاريخ الحصة:</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-mono"
              />
            </div>

            {isCameraActive ? (
              <button
                type="button"
                onClick={stopCamera}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs cursor-pointer"
              >
                <CameraOff className="w-3.5 h-3.5" />
                <span>إيقاف الكاميرا</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={startCameraScanner}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>تشغيل كاميرا QR</span>
              </button>
            )}
          </div>

          {cameraError && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-700/40 text-amber-800 dark:text-amber-300 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{cameraError}</span>
            </div>
          )}

          {isCameraActive && (
            <div className="relative rounded-2xl overflow-hidden bg-slate-950 border-2 border-indigo-500/60 aspect-video max-h-56 mx-auto flex items-center justify-center">
              <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
              <div className="pointer-events-none absolute inset-6 border-2 border-dashed border-amber-400/80 rounded-2xl" />
              <span className="pointer-events-none absolute bottom-2 px-2.5 py-0.5 rounded-full bg-slate-950/75 text-white text-[10px] font-bold">
                وجّه QR الكارنيه أمام الإطار — التسجيل تلقائي مع صوت تنبيه <Volume2 className="w-3 h-3 inline" />
              </span>
            </div>
          )}

          {/* USB Scanner / Paste / Manual Code Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleProcessScan(scanInput);
            }}
            className="flex items-center gap-2"
          >
            <div className="relative flex-1">
              <Keyboard className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                ref={inputRef}
                type="text"
                value={scanInput}
                onChange={(e) => setScanInput(e.target.value)}
                placeholder="امسح بماسح USB أو الصق رابط الكارنيه أو اكتب الكود (مثل A001)..."
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl pr-9 pl-3 py-2.5 text-xs font-mono focus:outline-none focus:border-amber-500"
              />
            </div>
            <button
              type="submit"
              disabled={isRecording || !scanInput.trim()}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-black text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              {isRecording ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
              <span>تحضير فوري</span>
            </button>
          </form>

          {/* Recent Scan Feed */}
          <div className="space-y-2">
            <div className="text-[11px] font-black text-slate-500 dark:text-slate-400 flex items-center justify-between">
              <span>سجل المسح الفوري ({scanLogs.length})</span>
              {scanLogs.length > 0 && (
                <button
                  type="button"
                  onClick={() => setScanLogs([])}
                  className="text-[10px] text-slate-400 hover:text-rose-500 cursor-pointer"
                >
                  مسح السجل
                </button>
              )}
            </div>

            {scanLogs.length === 0 ? (
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/50 border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
                في انتظار مسح باركود الكارنيه أو كتابة كود المتدرب...
              </div>
            ) : (
              <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                {scanLogs.map((item) => (
                  <div
                    key={item.id}
                    className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                      item.status === 'ok'
                        ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-700/40'
                        : item.status === 'duplicate'
                        ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-700/40'
                        : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-700/40'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-black text-slate-900 dark:text-white flex items-center gap-1.5 truncate">
                        <span className="font-mono text-amber-600 dark:text-amber-400">{item.code}</span>
                        <span>·</span>
                        <span className="truncate">{item.name}</span>
                      </div>
                      <p className="text-[10.5px] text-slate-600 dark:text-slate-300 mt-0.5">
                        {item.message} ({item.time})
                      </p>
                    </div>
                    {item.trainee && onOpenCard && (
                      <button
                        type="button"
                        onClick={() => onOpenCard(item.trainee!)}
                        className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10.5px] font-bold flex items-center gap-1 shrink-0 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <CreditCard className="w-3 h-3 text-amber-500" />
                        <span>الكارنيه</span>
                      </button>
                    )}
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
