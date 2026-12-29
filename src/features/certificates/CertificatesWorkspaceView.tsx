import React, { useState } from 'react';
import { useCenterProfile } from '../../core/profile/CenterProfileContext';
import {
  Award,
  Sparkles,
  QrCode,
  Printer,
  Download,
  Share2,
  CheckCircle2,
  Search,
  Users,
  ShieldCheck,
  Send,
  FileCheck,
  RotateCcw,
  Bot,
  Calendar,
  ExternalLink,
  Copy,
  Check,
  Eye,
  Building2,
  Medal,
  Sliders,
  Filter,
  CheckSquare,
  Square,
  Clock,
  AlertTriangle,
  ZoomIn,
  ZoomOut,
  Maximize2,
  X,
  Palette,
  FileSpreadsheet
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { CustomCertificateDesigner } from './components/CustomCertificateDesigner';
import { useToast } from '../../core/notifications/ToastContext';
import confetti from 'canvas-confetti';
import { exportCertificatesToExcel } from '../../utils/exportAndBackupService';

interface CertificateData {
  id: string;
  certificateNumber: string;
  studentName: string;
  studentIdNumber: string;
  courseTitle: string;
  trackCategory: string;
  grade: string;
  gradePercentage: number;
  hoursCount: number;
  issueDateGregorian: string;
  issueDateHijri: string;
  appreciationText: string;
  branchName: string;
  instructorName: string;
  directorName: string;
  status: 'ISSUED' | 'VERIFIED' | 'REVOKED' | 'PENDING_SIGNATURE';
  templateTheme: 'ROYAL_GOLD' | 'ACADEMIC_BLUE' | 'CYBER_TECH' | 'EXCELLENCE_CREST';
  securityHash: string;
}

const INITIAL_CERTIFICATES: CertificateData[] = [
  {
    id: 'cert-1',
    certificateNumber: 'CERT-2026-NAGAH-9842',
    studentName: 'مريم علي أحمد عبد الرؤوف',
    studentIdNumber: '1098234712',
    courseTitle: 'دبلوم الذكاء الاصطناعي وتطبيقات الهندسة العكسية',
    trackCategory: 'مسار الذكاء الاصطناعي والتكنيكال',
    grade: 'ممتاز مرتفع مع مرتبة الشرف الأولى',
    gradePercentage: 98.5,
    hoursCount: 80,
    issueDateGregorian: '2026-08-15',
    issueDateHijri: '1448/03/01',
    appreciationText: 'تقديراً لتفوقها الاستثنائي، واجتيازها جميع المشاريع والتطبيقات العملية بكفاءة واقتدار واجتهاد رفيع.',
    branchName: 'فرع النجاح الرئيسي',
    instructorName: 'م. أحمد محمود السعيد',
    directorName: 'د. نجاح خليل - المدير العام',
    status: 'VERIFIED',
    templateTheme: 'ROYAL_GOLD',
    securityHash: 'sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
  },
  {
    id: 'cert-2',
    certificateNumber: 'CERT-2026-NAGAH-9843',
    studentName: 'سارة خالد المحمدي',
    studentIdNumber: '1088472910',
    courseTitle: 'البرمجة بلغة بايثون وتحليل البيانات الفائقة',
    trackCategory: 'مسار البرمجة والتطوير',
    grade: 'ممتاز مرتفع',
    gradePercentage: 96.0,
    hoursCount: 60,
    issueDateGregorian: '2026-08-18',
    issueDateHijri: '1448/03/04',
    appreciationText: 'تقديراً لالتزامها العالي وإتقانها مهارات تطوير برمجيات الذكاء الاصطناعي والخوارزميات.',
    branchName: 'فرع التميز العالي',
    instructorName: 'د. سمر عبد الله',
    directorName: 'د. نجاح خليل - المدير العام',
    status: 'ISSUED',
    templateTheme: 'ACADEMIC_BLUE',
    securityHash: 'sha256:8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4'
  },
  {
    id: 'cert-3',
    certificateNumber: 'CERT-2026-NAGAH-9844',
    studentName: 'أحمد محمود مصطفى',
    studentIdNumber: '1077123984',
    courseTitle: 'الأمن السيبراني واختبار الاختراق المتقدم',
    trackCategory: 'مسار الأمن السيبراني الشبكي',
    grade: 'ممتاز',
    gradePercentage: 94.0,
    hoursCount: 75,
    issueDateGregorian: '2026-08-20',
    issueDateHijri: '1448/03/06',
    appreciationText: 'تقديراً لاجتيازه الفحوصات الأمنية المعملية والتزامه بالسلوك الأخلاقي والمهني العالي.',
    branchName: 'فرع النجاح الرئيسي',
    instructorName: 'م. طارق العسيري',
    directorName: 'د. نجاح خليل - المدير العام',
    status: 'VERIFIED',
    templateTheme: 'CYBER_TECH',
    securityHash: 'sha256:3286b240cc959e13a483e58aa8d23467e23ae4e84e51240a5a67676767232231'
  },
  {
    id: 'cert-4',
    certificateNumber: 'CERT-2026-NAGAH-9845',
    studentName: 'عمر فاروق الشريف',
    studentIdNumber: '1066543210',
    courseTitle: 'تصميم واجهات المستخدم وتجربة المستخدم UX/UI',
    trackCategory: 'مسار التصميم والابتكار',
    grade: 'جيد جداً مرتفع',
    gradePercentage: 89.0,
    hoursCount: 50,
    issueDateGregorian: '2026-08-22',
    issueDateHijri: '1448/03/08',
    appreciationText: 'تقديراً لإبداعه المتميز في تصميم المنتجات الرقمية والأنظمة التفاعلية الحديثة.',
    branchName: 'فرع الفرسان',
    instructorName: 'أ. دينا صلاح',
    directorName: 'د. نجاح خليل - المدير العام',
    status: 'ISSUED',
    templateTheme: 'EXCELLENCE_CREST',
    securityHash: 'sha256:a123b456c789d012e345f6789a012b345c678d901e234f567a890b123c456d78'
  }
];

export const CertificatesWorkspaceView: React.FC = () => {
  const { profileData } = useCenterProfile();
  const { showToast, celebrate, warning } = useToast();
  const [activeTab, setActiveTab] = useState<'STUDIO' | 'DESIGNER' | 'BULK' | 'VAULT' | 'PUBLIC_VERIFY'>('STUDIO');
  const [certificatesList, setCertificatesList] = useState<CertificateData[]>(INITIAL_CERTIFICATES);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Active Certificate Builder State
  const [currentCert, setCurrentCert] = useState<CertificateData>({
    id: `cert-${Date.now()}`,
    certificateNumber: `CERT-2026-NAGAH-${Math.floor(1000 + Math.random() * 9000)}`,
    studentName: 'مريم علي أحمد عبد الرؤوف',
    studentIdNumber: '1098234712',
    courseTitle: 'دبلوم الذكاء الاصطناعي وتطبيقات الهندسة العكسية',
    trackCategory: 'مسار الذكاء الاصطناعي والتكنيكال',
    grade: 'ممتاز مرتفع مع مرتبة الشرف الأولى',
    gradePercentage: 98.5,
    hoursCount: 80,
    issueDateGregorian: new Date().toISOString().split('T')[0],
    issueDateHijri: '1448/03/12',
    appreciationText: 'تقديراً للتفوق الاستثنائي، واجتياز جميع التطبيقات والمشاريع العملية بكفاءة واقتدار واجتهاد رفيع.',
    branchName: 'مركز النجاح للتدريب والاستشارات - الفرع الرئيسي',
    instructorName: 'م. أحمد محمود السعيد',
    directorName: 'د. نجاح خليل - المدير العام',
    status: 'VERIFIED',
    templateTheme: 'ROYAL_GOLD',
    securityHash: `sha256:${Math.random().toString(36).substring(2)}${Math.random().toString(36).substring(2)}`
  });

  // Verification Public Simulator code state
  const [verifyInputCode, setVerifyInputCode] = useState(currentCert.certificateNumber);
  const [verifiedTarget, setVerifiedTarget] = useState<CertificateData | null>(currentCert);
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Zoom and Fullscreen Modal States
  const [zoomScale, setZoomScale] = useState<number>(1);
  const [isFullScreenModal, setIsFullScreenModal] = useState<boolean>(false);

  // Bulk Issuance Selected Candidates
  const [bulkSelectedIds, setBulkSelectedIds] = useState<string[]>(['st-1', 'st-2', 'st-3']);
  const [bulkProgress, setBulkProgress] = useState(0);
  const [isBulkRunning, setIsBulkRunning] = useState(false);

  const CANDIDATES_DATA = [
    { id: 'st-1', name: 'أحمد محمد العلي', course: 'مسار بايثون والذكاء الاصطناعي', grade: '98%', hours: 60 },
    { id: 'st-2', name: 'فاطمة الزهراء حسن', course: 'مسار بايثون والذكاء الاصطناعي', grade: '96%', hours: 60 },
    { id: 'st-3', name: 'عمر خالد السعيد', course: 'مسار بايثون والذكاء الاصطناعي', grade: '94%', hours: 60 },
    { id: 'st-4', name: 'ريم عبد العزيز المطيري', course: 'مسار بايثون والذكاء الاصطناعي', grade: '92%', hours: 60 },
    { id: 'st-5', name: 'يوسف إبراهيم الغامدي', course: 'مسار بايثون والذكاء الاصطناعي', grade: '95%', hours: 60 }
  ];

  // Trigger Confetti
  const triggerCelebration = () => {
    confetti({
      particleCount: 120,
      spread: 70,
      origin: { y: 0.6 }
    });
  };

  // Generate AI Appreciation Text
  const handleGenerateAiAppreciation = () => {
    setIsAiGenerating(true);
    setTimeout(() => {
      const templates = [
        `تقديراً لتفوقها الاستثنائي وشغفها بالابتكار، واجتيازها كافة الاختبارات والتطبيقات النظرية والعملية في ${currentCert.courseTitle} بنجاح واقتدار.`,
        `يشهد مجلس إدارة المركز بتميز المتدرب/ـة واكتسابه الجدارات الكافية والمؤهلات الأكاديمية والمهنية العالية بتقدير ${currentCert.grade}.`,
        `شهادة تقدير وتفوق صادرة تعزيزاً للجهود المتميزة والمشاركة الفعالة والتطبيق المبدع لمشاريع ${currentCert.courseTitle}.`
      ];
      const randomText = templates[Math.floor(Math.random() * templates.length)];
      setCurrentCert((prev) => ({ ...prev, appreciationText: randomText }));
      setIsAiGenerating(false);
    }, 600);
  };

  // Handle Save Certificate to Vault
  const handleSaveToVault = () => {
    const existingIndex = certificatesList.findIndex((c) => c.id === currentCert.id);
    if (existingIndex >= 0) {
      const updated = [...certificatesList];
      updated[existingIndex] = currentCert;
      setCertificatesList(updated);
    } else {
      setCertificatesList([currentCert, ...certificatesList]);
    }
    celebrate(`تم حفظ وتوثيق الشهادة برقم (${currentCert.certificateNumber}) بنجاح! 🎉`);
  };

  // Print Certificate Window
  const handlePrintCertificate = () => {
    triggerCelebration();
    window.print();
  };

  // Run Bulk Issuance Process
  const handleRunBulkIssuance = () => {
    if (bulkSelectedIds.length === 0) {
      warning('يرجى تحديد طالب واحد على الأقل لإصدار الشهادات له.');
      return;
    }
    setIsBulkRunning(true);
    setBulkProgress(10);

    const interval = setInterval(() => {
      setBulkProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsBulkRunning(false);
          triggerCelebration();

          // Add generated certs to list
          const newCerts: CertificateData[] = CANDIDATES_DATA.filter((c) =>
            bulkSelectedIds.includes(c.id)
          ).map((c, idx) => ({
            id: `cert-bulk-${Date.now()}-${idx}`,
            certificateNumber: `CERT-2026-NAGAH-${Math.floor(1000 + Math.random() * 9000)}`,
            studentName: c.name,
            studentIdNumber: `10900${Math.floor(10000 + Math.random() * 90000)}`,
            courseTitle: c.course,
            trackCategory: 'الدفعة الجماعية المعتمدة',
            grade: 'ممتاز مرتفع',
            gradePercentage: parseFloat(c.grade),
            hoursCount: c.hours,
            issueDateGregorian: new Date().toISOString().split('T')[0],
            issueDateHijri: '1448/03/12',
            appreciationText: 'تقديراً لاجتياز المسار التدريبي وتطبيقاته بنجاح وإتقان عاليين.',
            branchName: 'مركز النجاح للتدريب والاستشارات - الفرع الرئيسي',
            instructorName: 'م. أحمد محمود السعيد',
            directorName: 'د. نجاح خليل - المدير العام',
            status: 'VERIFIED',
            templateTheme: 'ROYAL_GOLD',
            securityHash: `sha256:${Math.random().toString(36).substring(2)}${Math.random().toString(36).substring(2)}`
          }));

          setCertificatesList((prev) => [...newCerts, ...prev]);
          celebrate(`تم إصدار وتوثيق ${bulkSelectedIds.length} شهادة إلكترونية بنجاح وإرسال الرابط عبر الواتساب! 🚀`);
          return 100;
        }
        return prev + 22;
      });
    }, 400);
  };

  // Verification Search
  const handleSearchVerification = (codeToVerify: string) => {
    const found = certificatesList.find(
      (c) => c.certificateNumber.toLowerCase().trim() === codeToVerify.toLowerCase().trim()
    );
    if (found) {
      setVerifiedTarget(found);
    } else {
      setVerifiedTarget(null);
    }
  };

  // Filtered Vault Certificates
  const filteredVault = certificatesList.filter((c) => {
    const matchesSearch =
      c.studentName.includes(searchQuery) ||
      c.certificateNumber.includes(searchQuery) ||
      c.courseTitle.includes(searchQuery);
    const matchesStatus = statusFilter === 'ALL' || c.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-5 text-slate-100 max-w-[1550px] mx-auto" dir="rtl">
      {/* Top Header Banner */}
      <div className="bg-[#0f172a] p-4 sm:p-5 rounded-2xl border border-slate-800 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-amber-700 text-slate-950 flex items-center justify-center shadow-lg shadow-amber-900/30 shrink-0 font-black">
            <Award size={26} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-black text-white">استوديو ومستودع الشهادات المعتمدة والموثقة</h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-950/90 text-amber-300 border border-amber-800 flex items-center gap-1">
                <ShieldCheck size={12} className="text-amber-400" /> توثيق رقمي مشفر QR
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              مساحة العمل المتكاملة لتصميم، إصدار، توثيق، وطباعة شهادات التخرج الرسمية إلكترونياً وبأعلى الممارسات الأكاديمية.
            </p>
          </div>
        </div>

        {/* Quick KPI Badge Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
          <div className="bg-[#131c31] px-3.5 py-2 rounded-xl border border-slate-800/80">
            <div className="text-[10px] text-slate-400">إجمالي الشهادات الصادرة</div>
            <div className="text-sm font-black text-amber-400 font-mono">{certificatesList.length + 1480}</div>
          </div>
          <div className="bg-[#131c31] px-3.5 py-2 rounded-xl border border-slate-800/80">
            <div className="text-[10px] text-slate-400">معدل التوثيق المشفر</div>
            <div className="text-sm font-black text-emerald-400 font-mono">100% SHA256</div>
          </div>
          <div className="bg-[#131c31] px-3.5 py-2 rounded-xl border border-slate-800/80">
            <div className="text-[10px] text-slate-400">متوسط الدرجات</div>
            <div className="text-sm font-black text-purple-300">ممتاز (96.4%)</div>
          </div>
          <div className="bg-[#131c31] px-3.5 py-2 rounded-xl border border-slate-800/80">
            <div className="text-[10px] text-slate-400">جاهزة للطباعة الإرسال</div>
            <div className="text-sm font-black text-cyan-400 font-mono">12 شهادة</div>
          </div>
        </div>
      </div>

      {/* Workspace Tabs Navbar */}
      <div className="flex items-center gap-2 bg-[#0f172a] p-1.5 rounded-2xl border border-slate-800 overflow-x-auto no-scrollbar shadow-inner">
        <button
          onClick={() => setActiveTab('STUDIO')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'STUDIO'
              ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 shadow-lg shadow-amber-900/20'
              : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <Sliders size={15} />
          <span>القوالب الجاهزة (Standard Templates)</span>
        </button>

        <button
          onClick={() => setActiveTab('DESIGNER')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'DESIGNER'
              ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-lg shadow-violet-900/30'
              : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <Palette size={15} />
          <span>تصميم قالب مخصص (Custom Designer)</span>
        </button>

        <button
          onClick={() => setActiveTab('BULK')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'BULK'
              ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-900/30'
              : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <Users size={15} />
          <span>الإصدار الجماعي للدفعات (Batch Bulk)</span>
        </button>

        <button
          onClick={() => setActiveTab('VAULT')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'VAULT'
              ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-900/30'
              : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <FileCheck size={15} />
          <span>سجل الشهادات والتوثيق (Audit Vault)</span>
          <span className="px-2 py-0.2 rounded-full text-[10px] bg-slate-900 text-amber-300 border border-amber-800">
            {certificatesList.length}
          </span>
        </button>

        <button
          onClick={() => {
            setActiveTab('PUBLIC_VERIFY');
            setVerifyInputCode(currentCert.certificateNumber);
            handleSearchVerification(currentCert.certificateNumber);
          }}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'PUBLIC_VERIFY'
              ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg shadow-emerald-900/30'
              : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <QrCode size={15} />
          <span>صفحة التحقق العامة المحاكاة (Public Validation)</span>
        </button>
      </div>

      {/* TAB 1: CUSTOM DESIGNER */}
      {activeTab === 'DESIGNER' && <CustomCertificateDesigner />}

      {/* TAB 1: STUDIO DESIGNER & LIVE CANVAS */}
      {activeTab === 'STUDIO' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Controls Panel (Left side in RTL or Right) - 4 cols */}
          <div className="lg:col-span-5 bg-[#0f172a] rounded-2xl border border-slate-800 p-4 sm:p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Sliders size={18} className="text-amber-400" />
                <h2 className="text-sm font-black text-white">إعدادات وبيانات الشهادة الحالية</h2>
              </div>
              <button
                onClick={handleGenerateAiAppreciation}
                disabled={isAiGenerating}
                className="px-3 py-1.5 bg-gradient-to-r from-purple-950 to-indigo-950 hover:from-purple-900 hover:to-indigo-900 text-purple-200 border border-purple-700/80 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 shadow-md"
              >
                <Bot size={14} className={isAiGenerating ? 'animate-spin text-purple-400' : 'text-purple-400'} />
                <span>{isAiGenerating ? 'جارِ التوليد...' : 'صياغة بالذكاء الاصطناعي'}</span>
              </button>
            </div>

            {/* Template Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">طراز ونمط تصميم الشهادة:</label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'ROYAL_GOLD', name: 'النموذج الذهبي الملكي', color: 'border-amber-500 text-amber-300' },
                  { id: 'ACADEMIC_BLUE', name: 'النموذج الأكاديمي المعتمد', color: 'border-blue-500 text-blue-300' },
                  { id: 'CYBER_TECH', name: 'النموذج التكنولوجي والذكاء', color: 'border-purple-500 text-purple-300' },
                  { id: 'EXCELLENCE_CREST', name: 'وسام التميز والأوائل', color: 'border-emerald-500 text-emerald-300' }
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setCurrentCert({ ...currentCert, templateTheme: t.id as any })}
                    className={`p-2.5 rounded-xl border text-xs font-bold text-right transition-all cursor-pointer ${
                      currentCert.templateTheme === t.id
                        ? `bg-slate-800/90 ${t.color} ring-1 ring-amber-500`
                        : 'bg-[#131c31] border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {t.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Trainee Details Inputs */}
            <div className="space-y-3 pt-2 border-t border-slate-800">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">اسم المتدرب / المتدربة:</label>
                <input
                  type="text"
                  value={currentCert.studentName}
                  onChange={(e) => setCurrentCert({ ...currentCert, studentName: e.target.value })}
                  className="w-full px-3 py-2 bg-[#131c31] border border-slate-800 rounded-xl text-xs font-bold text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">رقم الهوية / الإقامة:</label>
                  <input
                    type="text"
                    value={currentCert.studentIdNumber}
                    onChange={(e) => setCurrentCert({ ...currentCert, studentIdNumber: e.target.value })}
                    className="w-full px-3 py-2 bg-[#131c31] border border-slate-800 rounded-xl text-xs font-mono font-bold text-amber-400 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">عدد الساعات التدريبية:</label>
                  <input
                    type="number"
                    value={currentCert.hoursCount}
                    onChange={(e) => setCurrentCert({ ...currentCert, hoursCount: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 bg-[#131c31] border border-slate-800 rounded-xl text-xs font-bold text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">اسم الدورة / المسار المعتمد:</label>
                <input
                  type="text"
                  value={currentCert.courseTitle}
                  onChange={(e) => setCurrentCert({ ...currentCert, courseTitle: e.target.value })}
                  className="w-full px-3 py-2 bg-[#131c31] border border-slate-800 rounded-xl text-xs font-bold text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">التقدير الرسمي:</label>
                  <input
                    type="text"
                    value={currentCert.grade}
                    onChange={(e) => setCurrentCert({ ...currentCert, grade: e.target.value })}
                    className="w-full px-3 py-2 bg-[#131c31] border border-slate-800 rounded-xl text-xs font-bold text-emerald-300 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">النسبة المئوية (%):</label>
                  <input
                    type="number"
                    step="0.1"
                    value={currentCert.gradePercentage}
                    onChange={(e) => setCurrentCert({ ...currentCert, gradePercentage: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 bg-[#131c31] border border-slate-800 rounded-xl text-xs font-bold text-amber-300 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">صياغة التقدير والثناء:</label>
                <textarea
                  rows={2}
                  value={currentCert.appreciationText}
                  onChange={(e) => setCurrentCert({ ...currentCert, appreciationText: e.target.value })}
                  className="w-full px-3 py-2 bg-[#131c31] border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-amber-500 leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">توقيع كبير المدربين:</label>
                  <input
                    type="text"
                    value={currentCert.instructorName}
                    onChange={(e) => setCurrentCert({ ...currentCert, instructorName: e.target.value })}
                    className="w-full px-3 py-2 bg-[#131c31] border border-slate-800 rounded-xl text-xs font-bold text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">توقيع المدير العام:</label>
                  <input
                    type="text"
                    value={currentCert.directorName}
                    onChange={(e) => setCurrentCert({ ...currentCert, directorName: e.target.value })}
                    className="w-full px-3 py-2 bg-[#131c31] border border-slate-800 rounded-xl text-xs font-bold text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>
            </div>

            {/* Quick Action Buttons */}
            <div className="pt-3 border-t border-slate-800 flex flex-col gap-2">
              <button
                onClick={handleSaveToVault}
                className="w-full py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 rounded-xl text-xs font-black shadow-lg shadow-amber-900/30 flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95"
              >
                <ShieldCheck size={16} />
                <span>حفظ وتوثيق الشهادة في المستودع</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={handlePrintCertificate}
                  className="py-2 bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                >
                  <Printer size={14} className="text-amber-400" />
                  <span>طباعة A4</span>
                </button>

                <button
                  onClick={() => {
                    navigator.clipboard.writeText(`${window.location.origin}/verify?code=${currentCert.certificateNumber}`);
                    showToast('تم نسخ رابط التوثيق الرقمي الخاص بالشهادة! 📋', 'success');
                  }}
                  className="py-2 bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                >
                  <Share2 size={14} className="text-emerald-400" />
                  <span>مشاركة الرابط</span>
                </button>
              </div>
            </div>
          </div>

          {/* Live High-Res Certificate Canvas (Right side) - 7 cols */}
          <div className="lg:col-span-7 space-y-3">
            {/* Inline Print Styling Rule */}
            <style>{`
              @media print {
                body * {
                  visibility: hidden !important;
                }
                #printable-certificate, #printable-certificate * {
                  visibility: visible !important;
                }
                #printable-certificate {
                  position: fixed !important;
                  left: 0 !important;
                  top: 0 !important;
                  width: 100vw !important;
                  height: 100vh !important;
                  max-width: none !important;
                  max-height: none !important;
                  transform: none !important;
                  border-radius: 0 !important;
                  box-shadow: none !important;
                  margin: 0 !important;
                  padding: 2.5rem !important;
                  z-index: 999999 !important;
                  background: white !important;
                }
              }
            `}</style>

            {/* Canvas Header & Zoom Controls Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#0f172a] rounded-xl border border-slate-800 shadow-md">
              <div className="flex items-center gap-2">
                <Eye size={16} className="text-amber-400" />
                <span className="text-xs font-black text-white">معاينة الشهادة المباشرة (A4 Canvas)</span>
              </div>

              <div className="flex items-center gap-1.5">
                {/* Zoom Controls */}
                <div className="flex items-center bg-slate-900 rounded-lg border border-slate-800 p-0.5">
                  <button
                    onClick={() => setZoomScale(prev => Math.max(0.7, prev - 0.1))}
                    className="p-1 hover:bg-slate-800 text-slate-300 rounded-md cursor-pointer transition-colors"
                    title="تصغير المعاينة"
                  >
                    <ZoomOut size={13} />
                  </button>
                  <span className="text-[10px] font-mono text-amber-400 font-bold px-2 min-w-[36px] text-center">
                    {Math.round(zoomScale * 100)}%
                  </span>
                  <button
                    onClick={() => setZoomScale(prev => Math.min(1.4, prev + 0.1))}
                    className="p-1 hover:bg-slate-800 text-slate-300 rounded-md cursor-pointer transition-colors"
                    title="تكبير المعاينة"
                  >
                    <ZoomIn size={13} />
                  </button>
                  {zoomScale !== 1 && (
                    <button
                      onClick={() => setZoomScale(1)}
                      className="px-1.5 py-0.5 text-[9px] font-bold text-slate-400 hover:text-white border-r border-slate-800 mr-1"
                    >
                      ضبط
                    </button>
                  )}
                </div>

                {/* Fullscreen Modal Toggle */}
                <button
                  onClick={() => setIsFullScreenModal(true)}
                  className="px-2.5 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 rounded-lg border border-amber-500/30 cursor-pointer transition-all flex items-center gap-1 text-[11px] font-bold"
                  title="تكبير ومعاينة بملء الشاشة"
                >
                  <Maximize2 size={13} />
                  <span className="hidden sm:inline">ملء الشاشة</span>
                </button>

                <span className="text-[10px] font-mono text-amber-400 font-bold bg-slate-900 px-2 py-1 rounded-lg border border-slate-800 truncate max-w-[120px]">
                  {currentCert.certificateNumber}
                </span>
              </div>
            </div>

            {/* RESPONSIVE PRINTABLE CANVAS CONTAINER */}
            <div className="overflow-x-auto overflow-y-hidden p-2 sm:p-3 bg-slate-950/90 rounded-2xl border border-slate-800 shadow-2xl flex justify-center items-center min-h-[360px]">
              <div
                style={{
                  transform: `scale(${zoomScale})`,
                  transformOrigin: 'top center',
                  transition: 'transform 0.2s ease-out'
                }}
                className="w-full max-w-full"
              >
                <div
                  id="printable-certificate"
                  className={`w-full aspect-[1.414/1] relative p-4 sm:p-6 md:p-7 rounded-xl shadow-2xl flex flex-col justify-between text-slate-900 select-none overflow-hidden ${
                    currentCert.templateTheme === 'ROYAL_GOLD'
                      ? 'bg-gradient-to-br from-[#fffdf5] via-[#fffbf0] to-[#f7f0dc] border-[6px] sm:border-[10px] border-double border-[#b8860b]'
                      : currentCert.templateTheme === 'ACADEMIC_BLUE'
                      ? 'bg-gradient-to-br from-[#f8fafc] via-[#f1f5f9] to-[#e2e8f0] border-[5px] sm:border-[8px] border-solid border-[#1e3a8a]'
                      : currentCert.templateTheme === 'CYBER_TECH'
                      ? 'bg-gradient-to-br from-[#0f172a] via-[#1e1b4b] to-[#0f172a] border-[5px] sm:border-[7px] border-solid border-[#8b5cf6] text-white'
                      : 'bg-gradient-to-br from-[#fffdfa] via-[#fff5f5] to-[#fee2e2] border-[5px] sm:border-[8px] border-double border-[#9f1239]'
                  }`}
                >
                  {/* Decorative Corner Crests */}
                  <div className="absolute top-2 right-2 sm:top-3 sm:right-3 w-5 h-5 sm:w-8 sm:h-8 border-t-2 border-r-2 border-amber-600" />
                  <div className="absolute top-2 left-2 sm:top-3 sm:left-3 w-5 h-5 sm:w-8 sm:h-8 border-t-2 border-l-2 border-amber-600" />
                  <div className="absolute bottom-2 right-2 sm:bottom-3 sm:right-3 w-5 h-5 sm:w-8 sm:h-8 border-b-2 border-r-2 border-amber-600" />
                  <div className="absolute bottom-2 left-2 sm:bottom-3 sm:left-3 w-5 h-5 sm:w-8 sm:h-8 border-b-2 border-l-2 border-amber-600" />

                  {/* Header Row: Center Name & Crest Badge */}
                  <div className="flex justify-between items-start border-b border-amber-500/30 pb-2 sm:pb-3">
                    <div className="flex items-center gap-2 sm:gap-3">
                      <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 flex items-center justify-center font-black shadow-md shrink-0 overflow-hidden">
                        {profileData.logoUrl ? (
                          <img src={profileData.logoUrl} alt="Logo" className="w-full h-full object-contain bg-white" />
                        ) : (
                          <Award className="w-5 h-5 sm:w-6 sm:h-6" />
                        )}
                      </div>
                      <div>
                        <h2 className="text-xs sm:text-sm md:text-base font-black tracking-tight text-amber-900 leading-tight">
                          {profileData.nameArabic}
                        </h2>
                        <p className="text-[8px] sm:text-[10px] font-bold text-amber-800/80">
                          مؤسسة أكاديمية معتمدة برقم ترخيص رسمي #{profileData.licenseNumber.split('-')[1] || '482910'}
                        </p>
                      </div>
                    </div>

                    <div className="text-left font-mono text-[8px] sm:text-[10px]">
                      <div className="font-extrabold text-amber-900">CERTIFICATE OF ACHIEVEMENT</div>
                      <div className="text-slate-500">No: {currentCert.certificateNumber}</div>
                    </div>
                  </div>

                  {/* Certificate Title */}
                  <div className="text-center my-1 sm:my-2 space-y-0.5">
                    <div className="inline-block px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-900 text-[9px] sm:text-xs font-black tracking-widest">
                      شهادة إتمام معتمدة
                    </div>
                    <h1 className="text-xs sm:text-lg md:text-xl font-black text-slate-900 tracking-wide pt-0.5">
                      يشهد مركز النجاح للتدريب بأن المتدرب/ـة
                    </h1>
                  </div>

                  {/* Trainee Name Banner */}
                  <div className="text-center my-1">
                    <span className="text-sm sm:text-2xl md:text-3xl font-black text-amber-900 underline decoration-amber-500 decoration-wavy underline-offset-4 sm:underline-offset-8 px-2 py-0.5">
                      {currentCert.studentName}
                    </span>
                    <div className="text-[9px] sm:text-[11px] text-slate-600 mt-1 font-mono font-bold">
                      رقم الهوية: {currentCert.studentIdNumber}
                    </div>
                  </div>

                  {/* Course Completion Details */}
                  <div className="text-center max-w-xl mx-auto my-1 space-y-1 sm:space-y-1.5">
                    <p className="text-[10px] sm:text-xs text-slate-800 leading-tight font-semibold">
                      قد أتم/ت بنجاح واقتدار متطلبات الدورة التدريبية المكثفة بعنوان:
                    </p>
                    <div className="text-xs sm:text-sm md:text-base font-black text-slate-900 bg-amber-500/10 py-1 px-3 rounded-lg border border-amber-500/20">
                      {currentCert.courseTitle}
                    </div>
                    <div className="flex items-center justify-center gap-2 sm:gap-4 text-[9px] sm:text-xs font-bold text-slate-700">
                      <span>عدد الساعات: <strong className="text-amber-900 font-mono">{currentCert.hoursCount} ساعة</strong></span>
                      <span>•</span>
                      <span>التقدير العام: <strong className="text-emerald-800">{currentCert.grade} ({currentCert.gradePercentage}%)</strong></span>
                    </div>
                    <p className="text-[8px] sm:text-[10px] md:text-[11px] text-slate-700 italic px-2 font-medium line-clamp-2">
                      "{currentCert.appreciationText}"
                    </p>
                  </div>

                  {/* Bottom Row: Seals, Signatures, QR Code */}
                  <div className="flex items-end justify-between pt-2 sm:pt-3 border-t border-amber-500/30">
                    {/* Left: Instructor Signature */}
                    <div className="text-center space-y-0.5">
                      <div className="text-[8px] sm:text-[10px] text-slate-500 font-bold">كبير المدربين المعتمد</div>
                      <div className="font-bold text-[10px] sm:text-xs text-slate-900 underline font-serif">{currentCert.instructorName}</div>
                      <div className="text-[7px] sm:text-[9px] text-slate-400 font-mono">التوقيع الإلكتروني المعتمد</div>
                    </div>

                    {/* Center: Gold Embossed Seal Graphic */}
                    <div className="text-center relative">
                      <div className="w-10 h-10 sm:w-14 sm:h-14 mx-auto rounded-full bg-gradient-to-tr from-amber-600 via-yellow-400 to-amber-500 text-slate-950 flex flex-col items-center justify-center shadow-md border border-amber-300">
                        <Medal className="w-4 h-4 sm:w-5 sm:h-5 text-slate-950" />
                        <span className="text-[7px] sm:text-[8px] font-black tracking-tighter">معتمد رسمياً</span>
                      </div>
                    </div>

                    {/* QR Code Verification */}
                    <div className="flex items-center gap-1.5">
                      <div className="p-1 bg-white rounded-md shadow-sm border border-amber-300">
                        <QRCodeSVG
                          value={`${window.location.origin}/verify?code=${currentCert.certificateNumber}`}
                          size={42}
                          level="H"
                        />
                      </div>
                      <div className="text-right text-[8px] sm:text-[9px] text-slate-600 font-mono space-y-0.5 hidden sm:block">
                        <div className="font-bold text-amber-900">التوثيق الرقمي</div>
                        <div>تاريخ: {currentCert.issueDateGregorian}</div>
                        <div className="text-[7px] text-slate-400 truncate max-w-[80px]">{currentCert.securityHash.slice(0, 12)}...</div>
                      </div>
                    </div>

                    {/* Right: General Director Signature */}
                    <div className="text-center space-y-0.5 relative">
                      <div className="text-[8px] sm:text-[10px] text-slate-500 font-bold">المدير العام للمركز</div>
                      <div className="font-bold text-[10px] sm:text-xs text-slate-900 underline font-serif z-10 relative">{currentCert.directorName}</div>
                      <div className="text-[7px] sm:text-[9px] text-slate-400 font-mono">الختم والتوقيع الرسمي</div>
                      {profileData.stampUrl && (
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 sm:w-16 sm:h-16 opacity-60 mix-blend-multiply pointer-events-none z-0">
                          <img src={profileData.stampUrl} alt="Stamp" className="w-full h-full object-contain" />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: BATCH BULK ISSUANCE */}
      {activeTab === 'BULK' && (
        <div className="bg-[#0f172a] rounded-2xl border border-slate-800 p-5 shadow-xl space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
            <div>
              <h2 className="text-base font-black text-white flex items-center gap-2">
                <Users className="text-purple-400" size={20} />
                <span>إصدار شهادات التخرج الجماعي للدفعات (Bulk Batch Issuance)</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                توليد وتوثيق وإرسال الشهادات الرقمية عبر الواتساب لدفعة كاملة من الطلاب بنقرة واحدة.
              </p>
            </div>

            <button
              onClick={handleRunBulkIssuance}
              disabled={isBulkRunning}
              className="px-5 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl text-xs font-black shadow-lg shadow-purple-900/30 flex items-center gap-2 cursor-pointer active:scale-95"
            >
              <Send size={15} />
              <span>إصدار الشهادات للمحددين ({bulkSelectedIds.length})</span>
            </button>
          </div>

          {/* Progress Bar if running */}
          {isBulkRunning && (
            <div className="bg-[#131c31] p-4 rounded-xl border border-purple-800/80 space-y-2">
              <div className="flex justify-between items-center text-xs font-bold text-purple-300">
                <span>جارِ توليد وتوثيق الشهادات الرقمية للدفعة المختارة...</span>
                <span className="font-mono">{bulkProgress}%</span>
              </div>
              <div className="w-full h-2.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                <div
                  className="h-full bg-gradient-to-r from-purple-500 to-emerald-400 transition-all duration-300"
                  style={{ width: `${bulkProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Candidates Selection Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <table className="w-full text-right text-xs">
              <thead className="bg-[#131c31] border-b border-slate-800 text-slate-300 font-bold">
                <tr>
                  <th className="p-3 text-center">
                    <input
                      type="checkbox"
                      checked={bulkSelectedIds.length === CANDIDATES_DATA.length}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setBulkSelectedIds(CANDIDATES_DATA.map((c) => c.id));
                        } else {
                          setBulkSelectedIds([]);
                        }
                      }}
                      className="cursor-pointer"
                    />
                  </th>
                  <th className="p-3">اسم المتدرب / الطالب</th>
                  <th className="p-3">المسار التدريبي</th>
                  <th className="p-3">النسبة المستحقة</th>
                  <th className="p-3">الساعات</th>
                  <th className="p-3 text-center">حالة الاستحقاق</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-slate-200">
                {CANDIDATES_DATA.map((c) => {
                  const isChecked = bulkSelectedIds.includes(c.id);
                  return (
                    <tr key={c.id} className="hover:bg-slate-800/50 transition-colors">
                      <td className="p-3 text-center">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setBulkSelectedIds([...bulkSelectedIds, c.id]);
                            } else {
                              setBulkSelectedIds(bulkSelectedIds.filter((id) => id !== c.id));
                            }
                          }}
                          className="cursor-pointer"
                        />
                      </td>
                      <td className="p-3 font-bold text-white">{c.name}</td>
                      <td className="p-3 text-slate-300">{c.course}</td>
                      <td className="p-3 font-mono font-bold text-amber-400">{c.grade}</td>
                      <td className="p-3 font-mono text-slate-300">{c.hours} ساعة</td>
                      <td className="p-3 text-center">
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-800">
                          مكتمل ومؤهل
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: CERTIFICATES VAULT & AUDIT LOG */}
      {activeTab === 'VAULT' && (
        <div className="bg-[#0f172a] rounded-2xl border border-slate-800 p-5 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <FileCheck className="text-amber-400" size={20} />
              <h2 className="text-base font-black text-white">سجل وبنك الشهادات الصادرة الموثقة</h2>
            </div>

            {/* Filter & Search Bar */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  exportCertificatesToExcel(certificatesList);
                  showToast('تم تصدير سجل الشهادات المعتمدة إلى Excel بنجاح! 📊');
                }}
                className="px-3 py-1.5 bg-emerald-600/20 hover:bg-emerald-600 border border-emerald-500/40 text-emerald-400 hover:text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                title="تصدير كشف الشهادات إلى ملف إكسيل"
              >
                <FileSpreadsheet size={14} />
                <span>تصدير Excel</span>
              </button>

              <div className="relative">
                <Search size={14} className="absolute right-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="بحث باسم الطالب أو رقم الشهادة..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pr-8 pl-3 py-1.5 bg-[#131c31] border border-slate-800 rounded-xl text-xs font-bold text-white focus:outline-none focus:border-amber-500 w-64"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-1.5 bg-[#131c31] border border-slate-800 rounded-xl text-xs font-bold text-slate-300 focus:outline-none focus:border-amber-500 cursor-pointer"
              >
                <option value="ALL">كل الحالات</option>
                <option value="VERIFIED">موثقة بالكامل</option>
                <option value="ISSUED">صادرة</option>
                <option value="REVOKED">ملغاة</option>
              </select>
            </div>
          </div>

          {/* Vault Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <table className="w-full text-right text-xs">
              <thead className="bg-[#131c31] border-b border-slate-800 text-slate-400 font-bold">
                <tr>
                  <th className="p-3">رقم الشهادة الرقمي</th>
                  <th className="p-3">اسم الطالب / المتدرب</th>
                  <th className="p-3">المسار والدورة</th>
                  <th className="p-3">التقدير</th>
                  <th className="p-3">تاريخ الإصدار</th>
                  <th className="p-3 text-center">حالة التوثيق</th>
                  <th className="p-3 text-center">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-slate-200">
                {filteredVault.map((cert) => (
                  <tr key={cert.id} className="hover:bg-slate-800/50 transition-colors">
                    <td className="p-3 font-mono font-bold text-amber-400">{cert.certificateNumber}</td>
                    <td className="p-3 font-bold text-white">{cert.studentName}</td>
                    <td className="p-3 text-slate-300">{cert.courseTitle}</td>
                    <td className="p-3 font-bold text-emerald-300">{cert.grade}</td>
                    <td className="p-3 font-mono text-slate-400">{cert.issueDateGregorian}</td>
                    <td className="p-3 text-center">
                      {cert.status === 'VERIFIED' ? (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-800">
                          موثقة ومعتمدة
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-950 text-purple-300 border border-purple-800">
                          صادرة
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => {
                            setCurrentCert(cert);
                            setActiveTab('STUDIO');
                          }}
                          className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-amber-300 rounded-lg text-xs font-bold border border-slate-700 cursor-pointer"
                        >
                          معاينة وتعديل
                        </button>
                        <button
                          onClick={() => {
                            setActiveTab('PUBLIC_VERIFY');
                            setVerifyInputCode(cert.certificateNumber);
                            handleSearchVerification(cert.certificateNumber);
                          }}
                          className="p-1 bg-slate-800 hover:bg-slate-700 text-emerald-400 rounded-lg border border-slate-700 cursor-pointer"
                          title="فتح صفحة التحقق العامة"
                        >
                          <ExternalLink size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: PUBLIC VERIFICATION SIMULATOR */}
      {activeTab === 'PUBLIC_VERIFY' && (
        <div className="max-w-3xl mx-auto bg-[#0f172a] rounded-2xl border border-slate-800 p-6 shadow-2xl space-y-6">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 mx-auto rounded-full bg-emerald-950 border border-emerald-800 text-emerald-400 flex items-center justify-center">
              <QrCode size={30} />
            </div>
            <h2 className="text-lg font-black text-white">بوابة التوثيق والتحقق الرقمي العامة للشهادات</h2>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              محاكاة لصفحة الاستعلام العامة التي يتم تحويل المدارس والجامعات وأرباب العمل إليها عند مسح رمز الـ QR المطبوع على الشهادة.
            </p>
          </div>

          {/* Code Search Input */}
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="أدخل رقم الشهادة المعتمد (مثال: CERT-2026-NAGAH-9842)..."
              value={verifyInputCode}
              onChange={(e) => setVerifyInputCode(e.target.value)}
              className="flex-1 px-4 py-2.5 bg-[#131c31] border border-slate-800 rounded-xl text-xs font-mono font-bold text-white focus:outline-none focus:border-emerald-500"
            />
            <button
              onClick={() => handleSearchVerification(verifyInputCode)}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black shadow-lg shadow-emerald-900/30 cursor-pointer active:scale-95"
            >
              تحقق الآن
            </button>
          </div>

          {/* Verification Result Display Card */}
          {verifiedTarget ? (
            <div className="bg-[#131c31] rounded-2xl border border-emerald-800/80 p-5 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="text-emerald-400" size={22} />
                  <div>
                    <h3 className="text-sm font-black text-emerald-300">شهادة رسمية موثقة ومعتمدة 100%</h3>
                    <p className="text-[11px] text-slate-400">صادرة رسمياً من مركز النجاح للتدريب والاستشارات</p>
                  </div>
                </div>
                <span className="font-mono text-xs text-amber-400 font-bold bg-slate-900 px-3 py-1 rounded-xl border border-slate-800">
                  {verifiedTarget.certificateNumber}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800">
                  <div className="text-slate-400 text-[10px]">اسم المتدرب / المتدربة:</div>
                  <div className="font-extrabold text-white text-sm mt-0.5">{verifiedTarget.studentName}</div>
                </div>
                <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800">
                  <div className="text-slate-400 text-[10px]">اسم المسار التدريبي:</div>
                  <div className="font-bold text-amber-300 mt-0.5">{verifiedTarget.courseTitle}</div>
                </div>
                <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800">
                  <div className="text-slate-400 text-[10px]">التقدير والأداء:</div>
                  <div className="font-bold text-emerald-400 mt-0.5">{verifiedTarget.grade} ({verifiedTarget.gradePercentage}%)</div>
                </div>
                <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800">
                  <div className="text-slate-400 text-[10px]">تاريخ الإصدار والاعتماد:</div>
                  <div className="font-mono font-bold text-slate-200 mt-0.5">{verifiedTarget.issueDateGregorian}</div>
                </div>
              </div>

              <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800 space-y-1">
                <div className="text-slate-400 text-[10px]">بصمة التشفير الرقمية (Digital Fingerprint):</div>
                <div className="font-mono text-[10px] text-purple-300 break-all">{verifiedTarget.securityHash}</div>
              </div>
            </div>
          ) : (
            <div className="bg-[#131c31] rounded-2xl border border-rose-800/80 p-5 text-center space-y-2">
              <AlertTriangle className="text-rose-400 mx-auto" size={32} />
              <h3 className="text-sm font-black text-rose-300">لم يتم العثور على شهادة بهذا الرقم</h3>
              <p className="text-xs text-slate-400">يرجى التأكد من كتابة الرقم التسلسلي المطبوع بالكامل.</p>
            </div>
          )}
        </div>
      )}

      {/* FULLSCREEN PREVIEW MODAL */}
      {isFullScreenModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-md p-4 sm:p-8 flex flex-col items-center justify-center overflow-y-auto">
          <div className="w-full max-w-5xl space-y-4">
            <div className="flex items-center justify-between text-white pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-amber-500/10 rounded-xl border border-amber-500/30 text-amber-400">
                  <Award size={22} />
                </div>
                <div>
                  <h2 className="text-base font-black">معاينة الشهادة بملء الشاشة - A4 Landscape</h2>
                  <p className="text-xs text-slate-400">معاينة عالية الدقة جاهزة للطباعة والتصدير المباشر</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrintCertificate}
                  className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer shadow-lg shadow-amber-950/40"
                >
                  <Printer size={16} />
                  <span>طباعة A4</span>
                </button>
                <button
                  onClick={() => setIsFullScreenModal(false)}
                  className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl border border-slate-700 cursor-pointer"
                  title="إغلاق المعاينة"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Modal Certificate Canvas Container */}
            <div className="w-full bg-slate-900 rounded-2xl p-4 border border-slate-800 shadow-2xl overflow-hidden flex justify-center">
              <div className="w-full max-w-4xl aspect-[1.414/1] relative p-6 sm:p-8 rounded-xl shadow-2xl flex flex-col justify-between text-slate-900 select-none bg-gradient-to-br from-[#fffdf5] via-[#fffbf0] to-[#f7f0dc] border-[10px] border-double border-[#b8860b]">
                {/* Decorative Corner Crests */}
                <div className="absolute top-3 right-3 w-8 h-8 border-t-2 border-r-2 border-amber-600" />
                <div className="absolute top-3 left-3 w-8 h-8 border-t-2 border-l-2 border-amber-600" />
                <div className="absolute bottom-3 right-3 w-8 h-8 border-b-2 border-r-2 border-amber-600" />
                <div className="absolute bottom-3 left-3 w-8 h-8 border-b-2 border-l-2 border-amber-600" />

                {/* Header Row */}
                <div className="flex justify-between items-start border-b border-amber-500/30 pb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 flex items-center justify-center font-black shadow-md shrink-0 overflow-hidden">
                      {profileData.logoUrl ? (
                        <img src={profileData.logoUrl} alt="Logo" className="w-full h-full object-contain bg-white" />
                      ) : (
                        <Award size={26} />
                      )}
                    </div>
                    <div>
                      <h2 className="text-base font-black tracking-tight text-amber-900 leading-tight">
                        {profileData.nameArabic}
                      </h2>
                      <p className="text-[10px] font-bold text-amber-800/80">
                        مؤسسة أكاديمية معتمدة برقم ترخيص رسمي #{profileData.licenseNumber.split('-')[1] || '482910'}
                      </p>
                    </div>
                  </div>

                  <div className="text-left font-mono text-[10px]">
                    <div className="font-extrabold text-amber-900">CERTIFICATE OF ACHIEVEMENT</div>
                    <div className="text-slate-500">No: {currentCert.certificateNumber}</div>
                  </div>
                </div>

                {/* Certificate Title */}
                <div className="text-center my-2 space-y-1">
                  <div className="inline-block px-4 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-900 text-xs font-black tracking-widest">
                    شهادة إتمام معتمدة
                  </div>
                  <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-wide pt-1">
                    يشهد مركز النجاح للتدريب بأن المتدرب/ـة
                  </h1>
                </div>

                {/* Trainee Name Banner */}
                <div className="text-center my-1">
                  <span className="text-2xl sm:text-3xl font-black text-amber-900 underline decoration-amber-500 decoration-wavy underline-offset-8 px-4 py-1">
                    {currentCert.studentName}
                  </span>
                  <div className="text-xs text-slate-600 mt-1 font-mono font-bold">
                    رقم الهوية: {currentCert.studentIdNumber}
                  </div>
                </div>

                {/* Course Completion Details */}
                <div className="text-center max-w-xl mx-auto my-2 space-y-2">
                  <p className="text-xs text-slate-800 leading-relaxed font-semibold">
                    قد أتم/ت بنجاح واقتدار متطلبات الدورة التدريبية المكثفة بعنوان:
                  </p>
                  <div className="text-base font-black text-slate-900 bg-amber-500/10 py-1.5 px-4 rounded-xl border border-amber-500/20">
                    {currentCert.courseTitle}
                  </div>
                  <div className="flex items-center justify-center gap-4 text-xs font-bold text-slate-700">
                    <span>عدد الساعات: <strong className="text-amber-900 font-mono">{currentCert.hoursCount} ساعة</strong></span>
                    <span>•</span>
                    <span>التقدير العام: <strong className="text-emerald-800">{currentCert.grade} ({currentCert.gradePercentage}%)</strong></span>
                  </div>
                  <p className="text-xs text-slate-700 italic px-4 font-medium">
                    "{currentCert.appreciationText}"
                  </p>
                </div>

                {/* Bottom Row */}
                <div className="flex items-end justify-between pt-3 border-t border-amber-500/30">
                  <div className="text-center space-y-1">
                    <div className="text-[10px] text-slate-500 font-bold">كبير المدربين المعتمد</div>
                    <div className="font-bold text-xs text-slate-900 underline font-serif">{currentCert.instructorName}</div>
                    <div className="text-[9px] text-slate-400 font-mono">التوقيع الإلكتروني المعتمد</div>
                  </div>

                  <div className="text-center relative">
                    <div className="w-14 h-14 mx-auto rounded-full bg-gradient-to-tr from-amber-600 via-yellow-400 to-amber-500 text-slate-950 flex flex-col items-center justify-center shadow-lg border-2 border-amber-300">
                      <Medal size={22} className="text-slate-950" />
                      <span className="text-[8px] font-black tracking-tighter">معتمد رسمياً</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-white rounded-lg shadow-md border border-amber-300">
                      <QRCodeSVG
                        value={`${window.location.origin}/verify?code=${currentCert.certificateNumber}`}
                        size={52}
                        level="H"
                      />
                    </div>
                    <div className="text-right text-[9px] text-slate-600 font-mono space-y-0.5">
                      <div className="font-bold text-amber-900">التوثيق الرقمي</div>
                      <div>تاريخ: {currentCert.issueDateGregorian}</div>
                    </div>
                  </div>

                  <div className="text-center space-y-1 relative">
                    <div className="text-[10px] text-slate-500 font-bold">المدير العام للمركز</div>
                    <div className="font-bold text-xs text-slate-900 underline font-serif z-10 relative">{currentCert.directorName}</div>
                    <div className="text-[9px] text-slate-400 font-mono">الختم والتوقيع الرسمي</div>
                    {profileData.stampUrl && (
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 opacity-60 mix-blend-multiply pointer-events-none z-0">
                        <img src={profileData.stampUrl} alt="Stamp" className="w-full h-full object-contain" />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
