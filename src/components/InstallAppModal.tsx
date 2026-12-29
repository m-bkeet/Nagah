import React, { useState, useEffect } from 'react';
import { 
  Download, 
  Monitor, 
  Smartphone, 
  Tablet, 
  CheckCircle2, 
  Copy, 
  Share2, 
  Sparkles, 
  X, 
  Globe, 
  ShieldCheck, 
  ExternalLink,
  Server,
  Database,
  Cpu,
  Layers,
  GraduationCap,
  Users,
  Presentation,
  QrCode,
  Search,
  MessageSquare,
  MapPin,
  Check
} from 'lucide-react';
import { useToast } from '../core/notifications/ToastContext';

interface InstallAppModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface PlatformLink {
  id: string;
  nameArabic: string;
  nameEnglish: string;
  category: 'INTERNAL' | 'EXTERNAL_CLOUD' | 'INTEGRATION';
  description: string;
  url: string;
  badge: string;
  icon: any;
  iconColor: string;
}

export const InstallAppModal: React.FC<InstallAppModalProps> = ({ isOpen, onClose }) => {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [activeMainSection, setActiveMainSection] = useState<'INSTALL' | 'INTERNAL_LINKS' | 'EXTERNAL_LINKS'>('INSTALL');
  const [installDeviceTab, setInstallDeviceTab] = useState<'all' | 'desktop' | 'android' | 'ios'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const { celebrate } = useToast();

  const platformBaseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://nagah.cloud';

  const PLATFORM_LINKS: PlatformLink[] = [
    // Internal Portals
    {
      id: 'student-portal',
      nameArabic: 'بوابة المتدربين والطلاب',
      nameEnglish: 'Student & Trainee Portal',
      category: 'INTERNAL',
      description: 'لوحة تفاعلية لمتابعة الدروس، الحضور، التقارير الأكاديمية، وسجل النقاط',
      url: `${platformBaseUrl}?view=STUDENT_PORTAL`,
      badge: 'داخلي نشط',
      icon: GraduationCap,
      iconColor: 'text-amber-400 bg-amber-500/10 border-amber-500/30'
    },
    {
      id: 'trainer-portal',
      nameArabic: 'بوابة المدربين والمحاضرين',
      nameEnglish: 'Trainer & Instructor Hub',
      category: 'INTERNAL',
      description: 'رصد الغياب الفوري، إدارة المجموعات، بنك الأسئلة وتقييم أداء المتدربين',
      url: `${platformBaseUrl}?view=TRAINER_PORTAL`,
      badge: 'داخلي نشط',
      icon: Users,
      iconColor: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
    },
    {
      id: 'parent-portal',
      nameArabic: 'بوابة أولياء الأمور الذكية',
      nameEnglish: 'Parent Live Monitoring Portal',
      category: 'INTERNAL',
      description: 'متابعة مباشرة لحظة بلحظة للدرجات، الحضور والغياب، والإيصالات المالية للأبناء',
      url: `${platformBaseUrl}?view=PARENT_PORTAL`,
      badge: 'داخلي نشط',
      icon: ShieldCheck,
      iconColor: 'text-blue-400 bg-blue-500/10 border-blue-500/30'
    },
    {
      id: 'projector-view',
      nameArabic: 'وضع العرض على الشاشات والبروجيكتور',
      nameEnglish: 'Classroom Projector Mode',
      category: 'INTERNAL',
      description: 'عرض عالي التباين مصمم للشاشات الذكية، السبورة التفاعلية، ومعامل الحاسب',
      url: `${platformBaseUrl}?view=PROJECTOR_MODE`,
      badge: 'داخلي نشط',
      icon: Presentation,
      iconColor: 'text-purple-400 bg-purple-500/10 border-purple-500/30'
    },
    {
      id: 'cert-verify',
      nameArabic: 'بوابة التحقق الفوري من الشهادات',
      nameEnglish: 'Universal QR Certificate Verification',
      category: 'INTERNAL',
      description: 'التحقق المشفر من صحة واعتماد شهادات الدورات برمز الـ QR والباركود',
      url: `${platformBaseUrl}/api/certificates/verify/SAMPLE`,
      badge: 'API معتمد',
      icon: QrCode,
      iconColor: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30'
    },
    {
      id: 'lab-control',
      nameArabic: 'شاشة التحكم بأجهزة المعامل',
      nameEnglish: 'Lab Workstations Device Control',
      category: 'INTERNAL',
      description: 'إدارة أجهزة المتدربين، التحكم بالشاشات، وتوزيع التحديات البرمجية',
      url: `${platformBaseUrl}?view=DEVICES`,
      badge: 'داخلي نشط',
      icon: Monitor,
      iconColor: 'text-rose-400 bg-rose-500/10 border-rose-500/30'
    },

    // External & Cloud Links
    {
      id: 'cloud-run-api',
      nameArabic: 'خادم الإنتاج السحابي Google Cloud Run',
      nameEnglish: 'Google Cloud Run Production Backend',
      category: 'EXTERNAL_CLOUD',
      description: 'الخادم السحابي المستقل المعالج لطلبات REST والربط المباشر مع واجهات النظام',
      url: 'https://ais-pre-2er5trw65huii5w5do2ams-44504194853.europe-west2.run.app/api/health',
      badge: 'Cloud Run Active',
      icon: Server,
      iconColor: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/30'
    },
    {
      id: 'supabase-db',
      nameArabic: 'قاعدة بيانات الإنتاج السحابية PostgreSQL',
      nameEnglish: 'Supabase PostgreSQL Production Cloud',
      category: 'EXTERNAL_CLOUD',
      description: 'المستودع الرئيسي لقواعد البيانات والجداول والعلاقات وتوثيق المعاملات',
      url: 'https://supabase.com/dashboard/project/qxfgupesjhyuhffkewri',
      badge: 'Supabase Connected',
      icon: Database,
      iconColor: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
    },
    {
      id: 'gemini-ai',
      nameArabic: 'محرك الذكاء الاصطناعي Google Gemini 2.5',
      nameEnglish: 'Google Gen AI Gateway',
      category: 'EXTERNAL_CLOUD',
      description: 'المساعد الذكي لتوليد الأسئلة، تقييم الأكواد، وتحليل أداء الطلاب',
      url: `${platformBaseUrl}/api/ai/generate`,
      badge: 'Gemini Active',
      icon: Cpu,
      iconColor: 'text-amber-400 bg-amber-500/10 border-amber-500/30'
    },
    {
      id: 'whatsapp-bot',
      nameArabic: 'خدمة التنبيهات المباشرة وبوت واتساب',
      nameEnglish: 'Official WhatsApp Notification Gateway',
      category: 'INTEGRATION',
      description: 'إرسال إشعارات الحضور والغياب وكشوف الحسابات إلى أولياء الأمور تلقائياً',
      url: 'https://wa.me/201000000000',
      badge: 'WhatsApp Bot',
      icon: MessageSquare,
      iconColor: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
    },
    {
      id: 'google-maps-nagah',
      nameArabic: 'الموقع الرسمي للفروع على خرائط جوجل',
      nameEnglish: 'Nagah Training Center Branches on Google Maps',
      category: 'INTEGRATION',
      description: 'دليل الوصول الجغرافي لفروع المؤسسة وقاعات التدريب والمعامل',
      url: 'https://maps.google.com/?q=Nagah+Training+Center',
      badge: 'Google Maps GPS',
      icon: MapPin,
      iconColor: 'text-rose-400 bg-rose-500/10 border-rose-500/30'
    }
  ];

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
        celebrate('تم تثبيت تطبيق منظومة النجاح بنجاح على جهازك!');
      }
      setDeferredPrompt(null);
    } else {
      celebrate('التطبيق متاح للتثبيت مباشرة من قائمة متصفحك (Add to Home Screen أو تثبيت التطبيق)');
    }
  };

  const handleCopyLink = (url: string, id: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    celebrate('تم نسخ الرابط بنجاح');
    setTimeout(() => setCopiedId(null), 2500);
  };

  if (!isOpen) return null;

  const filteredLinks = PLATFORM_LINKS.filter(link => {
    if (activeMainSection === 'INTERNAL_LINKS' && link.category !== 'INTERNAL') return false;
    if (activeMainSection === 'EXTERNAL_LINKS' && link.category === 'INTERNAL') return false;
    
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    return (
      link.nameArabic.toLowerCase().includes(term) ||
      link.nameEnglish.toLowerCase().includes(term) ||
      link.description.toLowerCase().includes(term) ||
      link.url.toLowerCase().includes(term)
    );
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200" dir="rtl">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] text-slate-100">
        
        {/* Header */}
        <div className="flex items-center justify-between p-5 pb-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-xs">
              <Download className="w-5 h-5 animate-bounce" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-100">
                تثبيت التطبيق ودليل روابط المنظومة
              </h3>
              <p className="text-xs text-slate-400">
                تثبيت المنظومة على كافة الأجهزة + دليل الروابط الداخلية والسحابية المصنفة
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8.5 h-8.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Top Categorized Navigation Tabs */}
        <div className="p-3 bg-slate-950/40 border-b border-slate-800/80">
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-800/80 rounded-2xl text-xs font-bold">
            <button
              onClick={() => setActiveMainSection('INSTALL')}
              className={`py-2 px-3 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                activeMainSection === 'INSTALL'
                  ? 'bg-amber-500 text-slate-950 shadow-sm font-black'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <Download className="w-3.5 h-3.5" />
              <span>تثبيت التطبيق (PWA)</span>
            </button>

            <button
              onClick={() => setActiveMainSection('INTERNAL_LINKS')}
              className={`py-2 px-3 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                activeMainSection === 'INTERNAL_LINKS'
                  ? 'bg-amber-500 text-slate-950 shadow-sm font-black'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>الروابط الداخلية ({PLATFORM_LINKS.filter(l => l.category === 'INTERNAL').length})</span>
            </button>

            <button
              onClick={() => setActiveMainSection('EXTERNAL_LINKS')}
              className={`py-2 px-3 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                activeMainSection === 'EXTERNAL_LINKS'
                  ? 'bg-amber-500 text-slate-950 shadow-sm font-black'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>الروابط السحابية والخارجية</span>
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          
          {/* ========================================================================= */}
          {/* SECTION 1: INSTALL APP & PWA GUIDES */}
          {/* ========================================================================= */}
          {activeMainSection === 'INSTALL' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              {/* Quick Native Install Banner */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/15 via-indigo-500/10 to-slate-800 border border-amber-500/30 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3 text-right">
                  <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-black shrink-0 shadow-md">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-black text-amber-300">التثبيت السريع بضغطة زر</div>
                    <div className="text-xs text-slate-300">ثبت المنظومة كتطبيق أصلي على جهازك الحالي مع دعم العمل دون اتصال</div>
                  </div>
                </div>
                <button
                  onClick={handleInstallClick}
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs transition-all shadow-lg hover:shadow-amber-500/20 cursor-pointer active:scale-95 flex items-center gap-2 shrink-0 w-full sm:w-auto justify-center"
                >
                  <Download className="w-4 h-4" />
                  <span>{isInstalled ? 'التطبيق مثبت بالفعل ✓' : 'تثبيت الآن'}</span>
                </button>
              </div>

              {/* Device Selector Tabs */}
              <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-800/80 rounded-xl text-xs font-bold">
                <button
                  onClick={() => setInstallDeviceTab('all')}
                  className={`py-1.5 rounded-lg transition-all cursor-pointer ${installDeviceTab === 'all' ? 'bg-slate-700 text-amber-400 font-black' : 'text-slate-400 hover:text-white'}`}
                >
                  الكل
                </button>
                <button
                  onClick={() => setInstallDeviceTab('desktop')}
                  className={`py-1.5 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1 ${installDeviceTab === 'desktop' ? 'bg-slate-700 text-amber-400 font-black' : 'text-slate-400 hover:text-white'}`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span>كمبيوتر</span>
                </button>
                <button
                  onClick={() => setInstallDeviceTab('android')}
                  className={`py-1.5 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1 ${installDeviceTab === 'android' ? 'bg-slate-700 text-amber-400 font-black' : 'text-slate-400 hover:text-white'}`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>أندرويد</span>
                </button>
                <button
                  onClick={() => setInstallDeviceTab('ios')}
                  className={`py-1.5 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1 ${installDeviceTab === 'ios' ? 'bg-slate-700 text-amber-400 font-black' : 'text-slate-400 hover:text-white'}`}
                >
                  <Tablet className="w-3.5 h-3.5" />
                  <span>آيفون / آيباد</span>
                </button>
              </div>

              {/* Platform Guides */}
              <div className="space-y-3 text-xs">
                {(installDeviceTab === 'all' || installDeviceTab === 'desktop') && (
                  <div className="p-3.5 rounded-2xl bg-slate-800/60 border border-slate-700/60 space-y-2">
                    <div className="flex items-center gap-2 font-bold text-amber-400">
                      <Monitor className="w-4 h-4" />
                      <span>تثبيت على سطح المكتب (Windows / Mac / Linux)</span>
                    </div>
                    <ol className="list-decimal list-inside space-y-1 text-slate-300 pr-1 leading-relaxed">
                      <li>افتح المنظومة عبر متصفح (Google Chrome أو Microsoft Edge أو Brave).</li>
                      <li>انقر على أيقونة التثبيت <span className="text-amber-400 font-mono font-bold">(⊕ أو Install)</span> في شريط العنوان أعلى المتصفح.</li>
                      <li>أو افتح قائمة الخيارات (⋮) واضغط على <span className="font-bold text-slate-200">"تثبيت منظومة النجاح" (Install App)</span>.</li>
                      <li>سيتم إنشاء أيقونة تشغيل مباشرة على سطح المكتب وشريط المهام.</li>
                    </ol>
                  </div>
                )}

                {(installDeviceTab === 'all' || installDeviceTab === 'android') && (
                  <div className="p-3.5 rounded-2xl bg-slate-800/60 border border-slate-700/60 space-y-2">
                    <div className="flex items-center gap-2 font-bold text-emerald-400">
                      <Smartphone className="w-4 h-4" />
                      <span>تثبيت على هواتف وأجهزة أندرويد (Android)</span>
                    </div>
                    <ol className="list-decimal list-inside space-y-1 text-slate-300 pr-1 leading-relaxed">
                      <li>افتح الرابط عبر متصفح Google Chrome على هاتفك أو تابلت أندرويد.</li>
                      <li>اضغط على قائمة الثلاث نقاط (⋮) في أعلى المتصفح.</li>
                      <li>اختر <span className="font-bold text-slate-200">"تثبيت التطبيق"</span> أو <span className="font-bold text-slate-200">"الإضافة إلى الشاشة الرئيسية" (Add to Home screen)</span>.</li>
                      <li>ستظهر أيقونة التطبيق على شاشة الهاتف لتعمل فوراً بلمسة واحدة.</li>
                    </ol>
                  </div>
                )}

                {(installDeviceTab === 'all' || installDeviceTab === 'ios') && (
                  <div className="p-3.5 rounded-2xl bg-slate-800/60 border border-slate-700/60 space-y-2">
                    <div className="flex items-center gap-2 font-bold text-indigo-400">
                      <Tablet className="w-4 h-4" />
                      <span>تثبيت على أجهزة آبل (iPhone / iPad / Safari)</span>
                    </div>
                    <ol className="list-decimal list-inside space-y-1 text-slate-300 pr-1 leading-relaxed">
                      <li>افتح الرابط حصراً عبر متصفح <span className="font-bold text-slate-200">Safari</span> على جهازك.</li>
                      <li>اضغط على زر المشاركة <span className="text-indigo-400 font-bold"><Share2 className="w-3.5 h-3.5 inline" /></span> في الشريط السفلي.</li>
                      <li>قم بالتمرير واضغط على <span className="font-bold text-slate-200">"إضافة إلى الصفحة الرئيسية" (Add to Home Screen)</span>.</li>
                      <li>اضغط "إضافة" (Add) أعلى اليمين.</li>
                    </ol>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* SECTION 2 & 3: INTERNAL AND EXTERNAL CLASSIFIED LINKS */}
          {/* ========================================================================= */}
          {(activeMainSection === 'INTERNAL_LINKS' || activeMainSection === 'EXTERNAL_LINKS') && (
            <div className="space-y-3 animate-in fade-in duration-150">
              {/* Search Bar */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="ابحث بالاسم أو الرابط أو الوصف..."
                  className="w-full pl-3 pr-10 py-2 bg-slate-800/90 border border-slate-700 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-hidden focus:border-amber-500 transition-colors"
                />
              </div>

              {/* Links Grid */}
              <div className="space-y-2.5">
                {filteredLinks.length === 0 ? (
                  <div className="text-center py-10 text-slate-500 text-xs">
                    لم يتم العثور على روابط مطابقة لبحثك.
                  </div>
                ) : (
                  filteredLinks.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-2xl bg-slate-800/50 hover:bg-slate-800/90 border border-slate-700/60 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                    >
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <div className={`p-2 rounded-xl border shrink-0 mt-0.5 ${item.iconColor}`}>
                          <item.icon className="w-4 h-4" />
                        </div>
                        <div className="space-y-1 flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-bold text-slate-100 text-xs sm:text-sm">
                              {item.nameArabic}
                            </h4>
                            <span className="text-[10px] text-slate-400 font-mono">
                              ({item.nameEnglish})
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-slate-900 text-amber-400 border border-slate-700 font-mono text-[9px] font-bold">
                              {item.badge}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 line-clamp-2">
                            {item.description}
                          </p>
                          <div className="font-mono text-[11px] text-slate-500 group-hover:text-amber-400/80 transition-colors truncate">
                            {item.url}
                          </div>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-700/50 w-full sm:w-auto justify-end">
                        <button
                          onClick={() => handleCopyLink(item.url, item.id)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-700/80 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all cursor-pointer active:scale-95"
                          title="نسخ الرابط"
                        >
                          {copiedId === item.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              <span className="text-emerald-400 font-bold">تم النسخ</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>نسخ</span>
                            </>
                          )}
                        </button>

                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-95"
                        >
                          <span>فتح</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between">
          <button
            onClick={() => handleCopyLink(window.location.href, 'main-app-link')}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-all cursor-pointer active:scale-95"
          >
            <Copy className="w-3.5 h-3.5 text-amber-400" />
            <span>نسخ رابط المنظومة الرئيسي</span>
          </button>

          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all cursor-pointer"
          >
            إغلاق
          </button>
        </div>

      </div>
    </div>
  );
};
