import React, { useState } from 'react';
import { 
  Monitor, 
  Wifi, 
  Lock, 
  Unlock, 
  Play, 
  ShieldAlert, 
  Radio, 
  Eye, 
  Terminal, 
  Laptop, 
  ArrowLeftRight,
  Server,
  Zap,
  Clock,
  Layers,
  HelpCircle,
  Activity,
  MousePointer,
  Sparkles,
  AlertTriangle
} from 'lucide-react';
import { Card, SectionHeader, Badge, Button, Tabs, StatusIndicator } from '../../core/design-system';
import { LabWorkstation, LabRemoteCapability, TeacherRadarStudentTelemetry } from '../../types';

export const SmartLabArchitectureView: React.FC = () => {
  const [activeTab, setActiveTab] = useState('radar-spec');

  const mockRadarTelemetry: TeacherRadarStudentTelemetry[] = [
    {
      studentId: 'STU-101',
      studentNameArabic: 'أحمد محمود',
      deviceId: 'PC-LAB-01',
      deviceNumber: 1,
      currentStatus: 'COMPLETED_ACTIVITY',
      activeAppName: 'VS Code',
      idleDurationSeconds: 10,
      activeComboStreak: 5,
      helpRequestState: 'NONE',
      lastTelemetryTimestamp: 'منذ ثانيتين',
    },
    {
      studentId: 'STU-102',
      studentNameArabic: 'سارة خالد',
      deviceId: 'PC-LAB-02',
      deviceNumber: 2,
      currentStatus: 'WORKING_ON_TASK',
      activeAppName: 'Scratch 3',
      idleDurationSeconds: 4,
      activeComboStreak: 3,
      helpRequestState: 'NONE',
      lastTelemetryTimestamp: 'منذ ثانية',
    },
    {
      studentId: 'STU-103',
      studentNameArabic: 'عمر ياسين',
      deviceId: 'PC-LAB-03',
      deviceNumber: 3,
      currentStatus: 'STUCK_ON_ERROR',
      activeAppName: 'Terminal',
      idleDurationSeconds: 240,
      activeComboStreak: 0,
      helpRequestState: 'REQUESTED',
      lastTelemetryTimestamp: 'منذ 3 ثوانٍ',
    },
    {
      studentId: 'STU-104',
      studentNameArabic: 'كشك دخول المعمل',
      deviceId: 'PC-LAB-04',
      deviceNumber: 4,
      currentStatus: 'IDLE_INACTIVE',
      activeAppName: 'Nagah Kiosk',
      idleDurationSeconds: 600,
      activeComboStreak: 0,
      helpRequestState: 'NONE',
      lastTelemetryTimestamp: 'منذ 5 ثوانٍ',
    },
  ];

  const capabilities: { cap: LabRemoteCapability; nameAr: string; risk: 'HIGH' | 'MEDIUM' | 'SAFE'; desc: string }[] = [
    { cap: 'VIEW_SCREEN', nameAr: 'مشاهدة شاشة الطالب المباشرة', risk: 'MEDIUM', desc: 'مصفوفة شبكية Grid لبث مصغر مستمر لشاشات الطلاب عبر WebRTC' },
    { cap: 'REMOTE_INPUT', nameAr: 'المساعدة التفاعلية (ماوس/كيبورد)', risk: 'HIGH', desc: 'التحكم المباشر المؤقت لتوضيح الأخطاء البرمجية' },
    { cap: 'TEACHER_POINTER', nameAr: 'مؤشر المعلم التفاعلي والتأشير', risk: 'SAFE', desc: 'توجيه مؤشر متحرك لشاشة الطالب دون التدخل بمدخلاته' },
    { cap: 'BROADCAST_SCREEN', nameAr: 'بث شاشة المدرب للجميع', risk: 'SAFE', desc: 'عرض محتوى المحاضرة والشروحات مع الصوت والـ Annotations' },
    { cap: 'LOCK_DEVICE', nameAr: 'قفل الشاشات وتجميد المدخلات', risk: 'HIGH', desc: 'جذب الانتباه للشرح أو عند بدء وقت الاختبار التنافسي' },
    { cap: 'RESTRICT_WEB', nameAr: 'تقييد المواقع والتطبيقات', risk: 'SAFE', desc: 'حصر المتصفح في المواقع المعتمدة فقط أثناء التدريب' },
    { cap: 'RESTART_DEVICE', nameAr: 'إعادة التشغيل / إيقاف التشغيل', risk: 'HIGH', desc: 'صيانة المختبر وإغلاق الأجهزة بعد نهاية الدوام' },
  ];

  return (
    <div className="space-y-6">
      <SectionHeader
        title="طبقة تشغيل المعمل الذكي ورادار المعلم (Smart Lab & Radar)"
        subtitle="معمارية تحكم الأجهزة المعزولة محليًا (Offline-First) — رادار متابعة الطلاب اللحظي، نداء النجدة (Help Beacon)، والبث المباشر"
        badgeText="Core Specification"
        badgeVariant="accent"
      />

      <Tabs
        items={[
          { id: 'radar-spec', label: 'رادار المعلم اللحظي (Teacher Radar Matrix)' },
          { id: 'help-beacon', label: 'نداء مساعدة الطالب (Help Beacon)' },
          { id: 'topology', label: 'طوبولوجيا المعمل المعزول (Topology & Gateway)' },
          { id: 'capabilities', label: 'مصفوفة التحكم الصريحة (Lab Capabilities)' },
        ]}
        activeId={activeTab}
        onChange={setActiveTab}
      />

      {activeTab === 'radar-spec' && (
        <div className="space-y-6">
          <Card className="flex flex-wrap items-center justify-between gap-4 bg-slate-900 border border-slate-800">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-indigo-950/80 border border-indigo-700/50 text-indigo-400">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-white">رادار المعلم الذكي (Teacher Radar Telemetry)</div>
                <div className="text-xs text-slate-400">يعتمد على الأحداث الدلالية الهامة (Meaningful Events) وليس المراقبة العشوائية</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="success">Gateway LAN Active</Badge>
              <Badge variant="primary">Telemetry 1000ms Loop</Badge>
            </div>
          </Card>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {mockRadarTelemetry.map((tele) => {
              const isHelp = tele.helpRequestState === 'REQUESTED';
              const isDone = tele.currentStatus === 'COMPLETED_ACTIVITY';
              const isStuck = tele.currentStatus === 'STUCK_ON_ERROR';

              return (
                <div
                  key={tele.deviceId}
                  className={`p-4 rounded-2xl bg-slate-900/90 border transition-all duration-150 space-y-3 relative overflow-hidden ${
                    isHelp
                      ? 'border-rose-500 shadow-lg shadow-rose-500/20 animate-pulse'
                      : isStuck
                      ? 'border-amber-500/60'
                      : isDone
                      ? 'border-emerald-500/60'
                      : 'border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-white px-2 py-0.5 rounded bg-slate-800 border border-slate-700">
                      #{tele.deviceNumber} {tele.deviceId}
                    </span>
                    {isHelp ? (
                      <Badge variant="danger" size="sm">نداء مساعدة SOS</Badge>
                    ) : isDone ? (
                      <Badge variant="success" size="sm">أتم النشاط</Badge>
                    ) : isStuck ? (
                      <Badge variant="warning" size="sm">متوقف عند خطأ</Badge>
                    ) : (
                      <Badge variant="neutral" size="sm">يعمل بنشاط</Badge>
                    )}
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-850 space-y-1.5">
                    <div className="text-xs font-bold text-slate-200">{tele.studentNameArabic}</div>
                    <div className="text-[11px] text-slate-400 flex items-center justify-between">
                      <span>التطبيق: {tele.activeAppName}</span>
                      {tele.activeComboStreak > 0 && (
                        <span className="text-amber-400 font-bold">{tele.activeComboStreak}x Combo 🔥</span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 pt-1 text-[11px]">
                    <div className="p-1.5 rounded-lg bg-slate-800/80 text-slate-300 text-center font-medium border border-slate-700/50 flex items-center justify-center gap-1">
                      <MousePointer className="w-3 h-3 text-indigo-400" />
                      <span>تأشير</span>
                    </div>
                    <div className="p-1.5 rounded-lg bg-slate-800/80 text-slate-300 text-center font-medium border border-slate-700/50 flex items-center justify-center gap-1">
                      <Eye className="w-3 h-3 text-amber-400" />
                      <span>مشاهدة</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'help-beacon' && (
        <Card className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-400">
              <HelpCircle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">نظام نداء النجدة والمساعدة (Student Help Beacon)</h3>
              <p className="text-xs text-slate-400">أداة للطلاب لطلب مساعدة المدرب بطريقة هادئة وتفاعلية دون مقاطعة الفصل</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="text-xs font-bold text-rose-400 font-mono">STEP 01</div>
              <h4 className="text-sm font-bold text-white">إطلاق النداء من جهاز الطالب</h4>
              <p className="text-xs text-slate-400">
                زر Help Beacon مخصص على شاشة الطالب أو اختصار كيبورد يرسل فوراً إشارة مضيئة للرادار.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="text-xs font-bold text-amber-400 font-mono">STEP 02</div>
              <h4 className="text-sm font-bold text-white">تنبيه المدرب والاستجابة</h4>
              <p className="text-xs text-slate-400">
                يضيء الجهاز المعني بلون أحمر نابض على رادار المدرب مع صوت جرس خافت وتظهر رسالة للطالب "المدرب في طريقه إليك".
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="text-xs font-bold text-emerald-400 font-mono">STEP 03</div>
              <h4 className="text-sm font-bold text-white">التوثيق وحساب زمن الاستجابة</h4>
              <p className="text-xs text-slate-400">
                توثيق وقت النداء وزمن وصول المدرب وحل المشكلة لتغذية ملف تعلم الطالب وتقييم جودة التدريب.
              </p>
            </div>
          </div>
        </Card>
      )}

      {activeTab === 'topology' && (
        <Card className="space-y-6">
          <div className="space-y-2">
            <h3 className="text-base font-bold text-white">طوبولوجيا المعمل المعزول محلياً (LAN-Isolated Offline-First)</h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              تضمن هذه البنية استمرار المحاضرة التفاعلية، رادار المعلم، الجرس، ونداءات النجدة بنسبة 100% حتى في حال انقطاع الإنترنت الخارجي.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-slate-950 border border-slate-800 font-mono text-xs text-slate-300 leading-relaxed space-y-4">
            <div className="text-amber-400 font-bold">// 1. Trainer Console</div>
            <div className="text-slate-400 mr-4">
              Trainer PC / Tablet ──► Secure LAN WebSocket ──► Local Lab Gateway (192.168.1.1:8080)
            </div>

            <div className="text-indigo-400 font-bold">// 2. Local Lab Gateway (Edge Daemon)</div>
            <div className="text-slate-400 mr-4">
              Local Lab Gateway ──► Local SQLite Storage (Session State & Buffer)
              <br />
              Local Lab Gateway ──► Sync Engine (PostgreSQL Cloud when WAN is Online)
            </div>

            <div className="text-emerald-400 font-bold">// 3. Student Workstations (Nagah Lab Agents)</div>
            <div className="text-slate-400 mr-4">
              PC-01 ◄── WebRTC Screen View / Remote Pointer ──► Gateway
              <br />
              PC-02 ◄── WSS (Buzzer Presses, Help Beacons, Lock Commands) ──► Gateway
            </div>
          </div>
        </Card>
      )}

      {activeTab === 'capabilities' && (
        <Card className="space-y-4">
          <h3 className="text-base font-bold text-white">مصفوفة الصلاحيات الحساسة وسجل التدقيق الإلزامي</h3>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            كل عملية تحكم عن بُعد تسجل فورًا في سجل التدقيق غير القابل للتعديل مع توثيق المشغل والجهاز المستهدف ورمز الصلاحية الصريح.
          </p>

          <div className="space-y-3">
            {capabilities.map((item) => (
              <div
                key={item.cap}
                className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-indigo-300">{item.cap}</span>
                    <span className="text-xs text-white font-semibold">{item.nameAr}</span>
                  </div>
                  <p className="text-xs text-slate-400">{item.desc}</p>
                </div>

                <Badge
                  variant={item.risk === 'HIGH' ? 'danger' : item.risk === 'MEDIUM' ? 'warning' : 'success'}
                  size="sm"
                >
                  {item.risk === 'HIGH' ? 'عملية عالية الخطورة (Audit Required)' : item.risk === 'MEDIUM' ? 'جلسة نشطة فقط' : 'آمن ومصرح'}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};
