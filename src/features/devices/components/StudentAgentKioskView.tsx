import React, { useState } from 'react';
import { 
  Laptop, 
  KeyRound, 
  CheckCircle2, 
  AlertTriangle, 
  Send, 
  Building2, 
  Clock, 
  UserCheck, 
  ShieldCheck, 
  Lock, 
  Unlock, 
  ArrowRight,
  Sparkles,
  Smartphone,
  BookOpen
} from 'lucide-react';
import { LabDevice, StudentSessionInfo } from '../types/deviceTypes';
import { deviceApiService } from '../services/deviceApiService';

interface StudentAgentKioskViewProps {
  device?: LabDevice;
  onStudentLoginSuccess: (device: LabDevice, student: StudentSessionInfo) => void;
  onCloseKiosk?: () => void;
}

export const StudentAgentKioskView: React.FC<StudentAgentKioskViewProps> = ({
  device = {
    id: 'LAB-A-03',
    name: 'جهاز الطالب 03 (معمل A)',
    type: 'STUDENT_PC',
    branchId: 'BRANCH_NAGAH',
    branchName: 'فرع النجاح الرئيسي',
    labId: 'LAB-A',
    labName: 'معمل الأكواد الرئيسي (A)',
    seatNumber: 3,
    computerName: 'NAGAH-PC-A03',
    ipAddress: '192.168.1.103',
    macAddress: '00:1A:2B:00:10:03',
    status: 'ONLINE',
    health: 'HEALTHY',
    lastSeen: 'الآن',
    isSharingScreen: false,
    examModeActive: false,
    sessionLockActive: true,
    specs: {
      cpuUsage: 12,
      ramUsageGb: 2.1,
      ramTotalGb: 8.0,
      diskUsageGb: 98,
      diskTotalGb: 256,
      tempFilesSizeMb: 150,
      networkLatencyMs: 8,
      osName: 'Windows 11 Pro 64-bit',
      agentVersion: '3.2.0',
    },
    apps: [],
    lastCleanedAt: 'اليوم 09:00 ص',
  },
  onStudentLoginSuccess,
  onCloseKiosk
}) => {
  const [studentCodeInput, setStudentCodeInput] = useState<string>('A001');
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [verifiedStudent, setVerifiedStudent] = useState<StudentSessionInfo | null>(null);
  const [parentNotificationSent, setParentNotificationSent] = useState<boolean>(false);

  // Validate Code Format (e.g., A001, B021, Z999)
  const validateStudentCode = (code: string): boolean => {
    const codeRegex = /^[A-Z][0-9]{3}$/;
    return codeRegex.test(code.toUpperCase());
  };

  const handleKioskLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = studentCodeInput.trim().toUpperCase();

    if (!validateStudentCode(cleanCode)) {
      setErrorMsg('عذراً! يجب أن يتكون كود الطالب من حرف إنجليزي كبير يليه 3 أرقام (مثال: A001, A002, Z999)');
      return;
    }

    setErrorMsg(null);
    setIsVerifying(true);

    try {
      const result = await deviceApiService.studentCheckIn({
        studentCode: cleanCode,
        deviceId: device.id,
      });

      setIsVerifying(false);

      const verifiedData: StudentSessionInfo = {
        studentCode: result.student.studentCode,
        studentName: result.student.studentName,
        parentPhone: result.student.parentPhone,
        courseName: result.student.courseName,
        groupName: result.student.groupName,
        trainerName: result.student.trainerName,
        entryTime: result.student.entryTime,
        attendanceStatus: 'PRESENT',
        parentNotified: true,
        notificationTimestamp: result.student.notificationTimestamp,
      };

      setVerifiedStudent(verifiedData);
      setParentNotificationSent(true);

      onStudentLoginSuccess(device, verifiedData);
    } catch (err: any) {
      setIsVerifying(false);
      setErrorMsg(err.message || 'فشل تسجيل الدخول واختبار الاتصال بالسيرفر.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col items-center justify-center p-4 select-none font-sans" dir="rtl">
      {/* Background Subtle Mesh Gradient */}
      <div className="absolute inset-0 bg-radial from-purple-900/20 via-slate-950 to-slate-950 pointer-events-none" />

      {/* Top Bar - Windows Kiosk Status */}
      <div className="absolute top-0 inset-x-0 bg-slate-900/80 backdrop-blur-md border-b border-slate-800 p-3 flex items-center justify-between text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
          <span className="font-bold text-slate-200">Nagah Windows Kiosk Agent v3.2</span>
          <span className="text-slate-500">•</span>
          <span className="font-mono text-purple-300 font-bold">{device.id} ({device.computerName})</span>
        </div>

        <div className="flex items-center gap-3 font-mono text-[11px]">
          <span>IP: {device.ipAddress}</span>
          <span>•</span>
          <span>{device.labName}</span>
          {onCloseKiosk && (
            <button
              onClick={onCloseKiosk}
              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-[10px] font-bold border border-slate-700 cursor-pointer"
            >
              خروج من وضع المعاينة
            </button>
          )}
        </div>
      </div>

      {/* Main Kiosk Login Box */}
      <div className="w-full max-w-md relative z-10 bg-[#0f172a] rounded-3xl border-2 border-slate-800 p-6 sm:p-8 shadow-2xl space-y-6 text-center">
        {!verifiedStudent ? (
          <>
            {/* Logo & Header */}
            <div className="space-y-2">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-purple-600 via-indigo-600 to-purple-800 text-white flex items-center justify-center shadow-xl shadow-purple-950/50 border border-purple-400/30">
                <Laptop size={32} />
              </div>
              <h1 className="text-xl font-black text-white tracking-tight">
                أهلاً بك في معمل أكاديمية النجاح
              </h1>
              <p className="text-xs text-slate-400 font-medium">
                يرجى إدخال كود الطالب الخاص بك لتأكيد الحضور وفتح جهاز المعمل
              </p>
            </div>

            {/* Error Message Alert */}
            {errorMsg && (
              <div className="p-3 bg-rose-950/80 border border-rose-800/80 rounded-2xl text-rose-200 text-xs text-right flex items-start gap-2.5 animate-shake">
                <AlertTriangle size={18} className="text-rose-400 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{errorMsg}</span>
              </div>
            )}

            {/* Login Form */}
            <form onSubmit={handleKioskLoginSubmit} className="space-y-4">
              <div className="space-y-1.5 text-right">
                <label className="text-xs font-black text-slate-300 flex items-center gap-1.5">
                  <KeyRound size={14} className="text-purple-400" />
                  <span>كود الطالب (Student Code):</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={studentCodeInput}
                    onChange={(e) => setStudentCodeInput(e.target.value.toUpperCase())}
                    maxLength={4}
                    placeholder="مثال: A001"
                    className="w-full bg-slate-950 border-2 border-slate-800 focus:border-purple-500 rounded-2xl py-3.5 px-4 text-center text-xl font-mono font-black text-amber-300 tracking-widest uppercase focus:outline-none focus:ring-4 focus:ring-purple-500/20 transition-all placeholder:text-slate-600"
                    autoFocus
                  />
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] font-mono font-bold text-slate-500 bg-slate-900 px-2 py-1 rounded-md border border-slate-800">
                    A001-Z999
                  </span>
                </div>
              </div>

              {/* Submit Login Button */}
              <button
                type="submit"
                disabled={isVerifying}
                className="w-full py-3.5 px-6 bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-700 hover:from-purple-500 hover:to-indigo-500 text-white rounded-2xl text-sm font-black flex items-center justify-center gap-2 shadow-xl shadow-purple-950/50 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
              >
                {isVerifying ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>جاري التحقق وتدقيق الحساب...</span>
                  </>
                ) : (
                  <>
                    <Unlock size={18} />
                    <span>تأكيد الكود وتدشين الحصة</span>
                  </>
                )}
              </button>
            </form>

            {/* Device Info Badge */}
            <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
              <span className="flex items-center gap-1">
                <Building2 size={13} className="text-slate-400" />
                <span>{device.branchName}</span>
              </span>
              <span className="font-mono text-purple-400 font-bold">{device.id}</span>
            </div>
          </>
        ) : (
          /* Success Screen Flow */
          <div className="space-y-5 animate-fadeIn text-right" dir="rtl">
            <div className="w-16 h-16 mx-auto rounded-full bg-emerald-500/20 text-emerald-400 border-2 border-emerald-500/50 flex items-center justify-center shadow-xl shadow-emerald-950/50">
              <CheckCircle2 size={36} />
            </div>

            <div className="text-center space-y-1">
              <span className="bg-emerald-950 text-emerald-300 text-[10px] font-mono font-bold px-3 py-1 rounded-full border border-emerald-800 inline-block">
                تم تسجيل الحضور بنجاح ✓
              </span>
              <h2 className="text-lg font-black text-white">{verifiedStudent.studentName}</h2>
              <p className="text-xs text-slate-400">كود الطالب: <strong className="text-amber-300 font-mono">{verifiedStudent.studentCode}</strong></p>
            </div>

            {/* Session Info Grid */}
            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-2.5 text-xs">
              <div className="flex items-center justify-between border-b border-slate-900 pb-2">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <BookOpen size={14} className="text-purple-400" />
                  <span>الدورة التدريبية:</span>
                </span>
                <strong className="text-slate-200 font-bold">{verifiedStudent.courseName}</strong>
              </div>

              <div className="flex items-center justify-between border-b border-slate-900 pb-2">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <UserCheck size={14} className="text-purple-400" />
                  <span>المدرب المسؤول:</span>
                </span>
                <strong className="text-indigo-300 font-bold">{verifiedStudent.trainerName}</strong>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Clock size={14} className="text-purple-400" />
                  <span>وقت الحضور المسجل:</span>
                </span>
                <strong className="text-emerald-400 font-mono font-bold">{verifiedStudent.entryTime}</strong>
              </div>
            </div>

            {/* Parent Notification Status */}
            {parentNotificationSent && (
              <div className="p-3 bg-indigo-950/60 border border-indigo-800/60 rounded-2xl text-indigo-200 text-xs flex items-center gap-3">
                <Smartphone size={20} className="text-indigo-400 shrink-0" />
                <div className="space-y-0.5 text-[11px]">
                  <strong className="block text-indigo-300 font-bold">إشعار ولي الأمر (WhatsApp / SMS)</strong>
                  <p className="text-slate-300">تم إرسال رسالة وصول الطالب لولي الأمر برقم ({verifiedStudent.parentPhone}) بنجاح.</p>
                </div>
              </div>
            )}

            {/* Unlock Device CTA */}
            <button
              onClick={() => {
                if (onCloseKiosk) onCloseKiosk();
              }}
              className="w-full py-3 px-5 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-black rounded-2xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/40 cursor-pointer"
            >
              <span>الانتقال لمساحة العمل وتجهيز الأدوات</span>
              <ArrowRight size={16} className="rotate-180" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
