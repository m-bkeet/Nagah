import React, { useState } from 'react';
import { 
  FileCode2, 
  Layers, 
  Terminal, 
  Database, 
  ShieldCheck, 
  Activity, 
  Network,
  Cpu,
  Radio,
  Sparkles,
  Trophy,
  Video,
  MessageSquare,
  Flame,
  Zap,
  HelpCircle,
  Users
} from 'lucide-react';
import { Card, SectionHeader, Badge, Tabs } from '../../core/design-system';

export const ArchitectureSpecsView: React.FC = () => {
  const [activeTab, setActiveTab] = useState('events');

  const domainEvents = [
    { name: 'SessionPrepared', desc: 'تجهيز جدول وأجندة الحصة وفتح كشك المعمل', agg: 'SESSION' },
    { name: 'SessionStarted', desc: 'انطلاق الحصة وبث التنبيه لجميع أجهزة المعمل وأولياء الأمور', agg: 'SESSION' },
    { name: 'StudentCheckedIn', desc: 'توثيق حضور الطالب عبر كشك المعمل أو رمز QR', agg: 'STUDENT' },
    { name: 'ActivityStarted', desc: 'بدء مؤقت النشاط العملي المتزامن وقفل البرامج غير المعتمدة', agg: 'ACTIVITY' },
    { name: 'ActivitySubmitted', desc: 'استقبال تسليم الكود وتحديد الفائزين بمسابقة First Finisher', agg: 'ACTIVITY' },
    { name: 'BuzzerRoundStarted', desc: 'بدء جولة الجرس التفاعلي وتفعيل زر الضغط على أجهزة الطلاب', agg: 'BUZZER' },
    { name: 'BuzzerPressed', desc: 'تسجيل ضغطة الطالب مع توقيت السيرفر المركزي وحساب الرتبة', agg: 'BUZZER' },
    { name: 'BuzzerWinnerSelected', desc: 'اعتماد إجابة الفائز بالجرس ومنح النقاط أو احتساب العقوبة', agg: 'BUZZER' },
    { name: 'WheelSpinStarted', desc: 'إطلاق دوران العجلة الذكية بوضعها المحدد وبث الحركة', agg: 'WHEEL' },
    { name: 'WheelResultSelected', desc: 'استقرار العجلة على الاختيار الفائز ومنح المكافأة المحددة', agg: 'WHEEL' },
    { name: 'MeetingStarted', desc: 'بدء اجتماع البث المباشر وربطه بحصة Nagah', agg: 'MEETING' },
    { name: 'ParticipantJoined', desc: 'انضمام مستخدم للاجتماع من البوابة المخصصة له', agg: 'MEETING' },
    { name: 'ParticipantLeft', desc: 'مغادرة مستخدم للاجتماع وحساب فترة المشاركة الفعلية', agg: 'MEETING' },
    { name: 'MessageSent', desc: 'إرسال رسالة موثقة ضمن محاور التواصل ومراجعتها', agg: 'CHAT' },
    { name: 'NotificationCreated', desc: 'توليد إشعار وتوجيهه إلى محول القناة المناسب', agg: 'NOTIFICATION' },
    { name: 'HelpRequested', desc: 'إطلاق نداء SOS من جهاز الطالب إلى رادار المدرب', agg: 'HELP_REQUEST' },
    { name: 'HelpAcknowledged', desc: 'استجابة المدرب لنداء المساعدة وتوجهه للطالب', agg: 'HELP_REQUEST' },
    { name: 'HelpResolved', desc: 'إتمام مساعدة الطالب وتوثيق زمن الاستجابة والحل', agg: 'HELP_REQUEST' },
    { name: 'ComboStarted', desc: 'تحقيق سلسلة 3 إجابات صحيحة وبدء تفعيل المضاعف', agg: 'STUDENT' },
    { name: 'ComboExtended', desc: 'تمديد سلسلة الإجابات وفتح وسام جديد للكومبو', agg: 'STUDENT' },
    { name: 'TeamScoreUpdated', desc: 'تحديث نقاط الفريق في تحدي الفرق الميداني', agg: 'TEAM' },
    { name: 'ClassEnergyUpdated', desc: 'تحديث مؤشر طاقة الفصل وحالة الحماس التفاعلي', agg: 'SESSION' },
    { name: 'StudentAwarded', desc: 'منح الطالب نقاط أو نجمة أو وسام إنجاز في لوحة الصدارة', agg: 'STUDENT' },
    { name: 'AttentionAlertTriggered', desc: 'تنبيه الطالب الخامل داخل المعمل بلطف للعودة للنشاط', agg: 'DEVICE' },
    { name: 'SessionEndingSoon', desc: 'إشعار 5 دقائق و 1 دقيقة للاستعداد للجولة الختامية', agg: 'SESSION' },
    { name: 'SessionCeremonyTriggered', desc: 'إطلاق طقس الاحتفال، الألعاب النارية، والمؤثرات الصوتية', agg: 'SESSION' },
    { name: 'SessionCompleted', desc: 'إغلاق الحصة وترحيل درجات الحضور لسجل PostgreSQL الدائم', agg: 'SESSION' },
  ];

  return (
    <div className="space-y-6">
      <SectionHeader
        title="مواصفات المعمارية والعقود الرسمية (Architecture & Domain Specifications)"
        subtitle="توثيق عقود حزم البيانات، سجل أحداث النطاق (Domain Events)، ومخطط PostgreSQL المعتمد للمشروع"
        badgeText="Technical Specifications"
        badgeVariant="primary"
      />

      <Tabs
        items={[
          { id: 'events', label: 'كتالوج أحداث النطاق (27 Domain Events)' },
          { id: 'db-sot', label: 'مخطط PostgreSQL SOT (Database Entities)' },
          { id: 'capabilities', label: 'مصفوفة الصلاحيات الحساسة (Explicit Permissions)' },
          { id: 'error-policy', label: 'سياسة معالجة الأخطاء (Error Handling Policy)' },
        ]}
        activeId={activeTab}
        onChange={setActiveTab}
      />

      {activeTab === 'events' && (
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white">كتالوج أحداث النطاق (Nagah Domain Events Catalog - 27 Events)</h3>
            <Badge variant="success">Event-Driven Architecture</Badge>
          </div>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            جميع العمليات الحساسة تبث أحداثًا قوية التنميط (Strongly-Typed) ترتبط بمحركات الإشعارات والتحفيز والتدقيق والذكاء الاصطناعي ورادار المعلم دون اقتران وثيق (Decoupled Subscribers).
          </p>

          <div className="overflow-x-auto max-h-[500px]">
            <table className="w-full text-right text-xs">
              <thead className="sticky top-0 bg-slate-900 z-10">
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="pb-3 pr-2">اسم الحدث</th>
                  <th className="pb-3">الكيان (Aggregate)</th>
                  <th className="pb-3">الوصف والتأثير</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-850">
                {domainEvents.map((ev) => (
                  <tr key={ev.name} className="hover:bg-slate-850/50">
                    <td className="py-2.5 pr-2 font-mono font-bold text-indigo-300">{ev.name}</td>
                    <td className="py-2.5 font-mono text-amber-400">{ev.agg}</td>
                    <td className="py-2.5 text-slate-300">{ev.desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {activeTab === 'db-sot' && (
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white">كيانات قاعدة بيانات PostgreSQL المعتمدة للمنظومة الموسعة</h3>
            <Badge variant="primary">Target SOT Design</Badge>
          </div>
          <p className="text-xs text-slate-300">
            تم تصميم عقود النطاق البرمجية لتستوعب كافة الإضافات التوسعية في مخطط العلاقات المستقبلي دون الحاجة لإعادة التصميم:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {[
              'users (Admin, Trainer, Student, Parent)',
              'user_capabilities (Explicit permission grants)',
              'programs & courses (Curriculum SOT)',
              'student_groups & group_enrollments',
              'class_sessions & session_phases (14-Stage)',
              'attendance_records (Smart State Machine)',
              'buzzer_rounds & buzzer_press_records',
              'smart_wheels & wheel_spin_records',
              'live_meetings & meeting_attendees',
              'chat_threads & chat_messages (Audited)',
              'notification_events & dispatch_logs',
              'student_help_requests (Beacon metrics)',
              'gamification_points_ledger & multipliers',
              'student_combo_states & streak_history',
              'classroom_teams & team_battle_challenges',
              'class_energy_session_snapshots',
              'student_learning_profiles & mastery_items',
              'ai_learning_insights (Advisory logs)',
              'practical_activities & submissions',
              'quiz_questions & quiz_sessions',
              'lab_workstations & gateways',
              'lab_audit_logs (Immutable security trails)',
            ].map((table, idx) => (
              <div key={idx} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center gap-2">
                <Database className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="font-mono text-xs text-slate-200">{table}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {activeTab === 'capabilities' && (
        <Card className="space-y-4">
          <div className="flex items-center gap-2 text-rose-400 font-bold text-sm">
            <ShieldCheck className="w-5 h-5" />
            <span>مصفوفة الصلاحيات الحساسة الصريحة (Explicit Capability Tokens)</span>
          </div>
          <p className="text-xs text-slate-300">
            مبدأ الأمان الصارم في Nagah: لا تُمنح أي قدرة تحكم حساسة لمجرد أن المستخدم يحمل دور Trainer، بل يجب التحقق من امتلاكه لرمز الصلاحية الصريح:
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {[
              { token: 'VIEW_SCREEN', desc: 'مراقبة شاشات أجهزة الطلاب بالمعمل عبر WebRTC' },
              { token: 'REMOTE_INPUT', desc: 'التحكم عن بعد بفأرة ولوحة مفاتيح جهاز الطالب' },
              { token: 'LOCK_DEVICE', desc: 'قفل شاشة جهاز الطالب بنمط الكشك أو التنبيه' },
              { token: 'UNLOCK_DEVICE', desc: 'إلغاء قفل جهاز الطالب أو تفويض فتح الكشك' },
              { token: 'RESTART_DEVICE', desc: 'إعادة تشغيل نظام تشغيل جهاز المعمل' },
              { token: 'SHUTDOWN_DEVICE', desc: 'إيقاف تشغيل جهاز المعمل بعد انتهاء الحصة' },
              { token: 'SEND_FILE', desc: 'إرسال ملفات المشاريع والأنشطة لأجهزة الطلاب' },
              { token: 'BROADCAST_SCREEN', desc: 'بث شاشة المدرب أو طالب متميز لكافة الشاشات' },
              { token: 'TRIGGER_CEREMONY', desc: 'بدء طقس الاحتفال الختامي وتأثيرات الفوز' },
              { token: 'MANAGE_MEETING', desc: 'إدارة البث المرئي والغرف الجانبية والتحكم بالصوت' },
              { token: 'MANAGE_CHAT', desc: 'إدارة قنوات المحادثة والمراقبة والرسائل العامة' },
              { token: 'TRIGGER_BUZZER', desc: 'بدء وإعادة ضبط جولات الجرس التفاعلي' },
              { token: 'SPIN_WHEEL', desc: 'تدوير العجلة الذكية وتخصيص احتمالاتها' },
              { token: 'OVERRIDE_SCORE', desc: 'تعديل درجات الطلاب والنقاط يدوياً' },
              { token: 'DISPATCH_BROADCAST_NOTIFICATION', desc: 'إرسال إشعارات جماعية لأولياء الأمور' },
            ].map((cap) => (
              <div key={cap.token} className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                <div className="font-mono text-xs font-bold text-amber-400">{cap.token}</div>
                <div className="text-xs text-slate-400 leading-relaxed">{cap.desc}</div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {activeTab === 'error-policy' && (
        <Card className="space-y-4">
          <h3 className="text-base font-bold text-white">سياسة معالجة الأخطاء ومنع الحالات الصامتة</h3>
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3 text-xs sm:text-sm text-slate-300 leading-relaxed">
            <p>• <strong>حظر الصمت البرمجي:</strong> ممنوع استخدام <code>catch(() =&gt; [])</code> أو تحويل أخطاء السيرفر إلى شاشات فارغة مضللة.</p>
            <p>• <strong>التمييز الدقيق بين الحالات:</strong> التمييز دائمًا بين <code>Loading</code> و <code>Empty State</code> و <code>Network Error</code> و <code>Unauthorized</code> و <code>Server Error</code>.</p>
            <p>• <strong>سجلات التدقيق والمعاملات:</strong> استخدام Transactions مع المفاتيح الأجنبية لمنع أي بيانات يتيمة أو متناقضة.</p>
          </div>
        </Card>
      )}
    </div>
  );
};
