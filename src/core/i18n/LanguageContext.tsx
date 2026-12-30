import React, { createContext, useContext, useState, useEffect } from 'react';

export type Language = 'ar' | 'en';
export type Direction = 'rtl' | 'ltr';

export interface Translations {
  [key: string]: {
    ar: string;
    en: string;
  };
}

export const TRANSLATIONS: Translations = {
  // Brand & General
  'brand.name': { ar: 'النجاح', en: 'Nagah' },
  'brand.subtitle': { ar: 'النجاح للتدريب والاستشارات', en: 'Nagah Training & Consulting' },
  'brand.motto': { ar: 'منظومة إدارة المعامل والتدريب الذكية', en: 'Smart Lab & Training Management System' },
  'brand.copyright': { ar: 'النجاح للتدريب والاستشارات (Nagah) © جميع الحقوق محفوظة', en: 'Nagah Training & Consulting © All rights reserved' },
  'brand.demo_mode': { ar: 'وضع التجربة', en: 'Demo Mode' },

  // Navigation Items
  'nav.dashboard': { ar: 'الرئيسية', en: 'Dashboard' },
  'nav.courses': { ar: 'الدورات', en: 'Courses' },
  'nav.groups': { ar: 'المجموعات', en: 'Groups' },
  'nav.schedules': { ar: 'المحاضرات', en: 'Lectures' },
  'nav.students': { ar: 'الطلاب', en: 'Students' },
  'nav.trainers': { ar: 'المدربون', en: 'Trainers' },
  'nav.attendance': { ar: 'الحضور', en: 'Attendance' },
  'nav.finance': { ar: 'المالية', en: 'Finance Vault' },
  'nav.live_studio': { ar: 'الحصة', en: 'Live Session' },
  'nav.language_lab': { ar: 'اللغات', en: 'Languages' },
  'nav.lab': { ar: 'المعامل', en: 'Smart Labs' },
  'nav.devices': { ar: 'الأجهزة', en: 'Command Center' },
  'nav.ai_center': { ar: 'مركز الذكاء', en: 'AI Center' },
  'nav.gamification': { ar: 'النقاط', en: 'Points' },
  'nav.community': { ar: 'المجتمع', en: 'Community' },
  'nav.reports': { ar: 'التقارير', en: 'Report Factory' },
  'nav.certificates': { ar: 'الشهادات', en: 'Certificates' },
  'nav.settings': { ar: 'الإعدادات', en: 'Settings' },

  // Common UI Actions
  'action.search': { ar: 'بحث أو أمر سريع...', en: 'Search or quick command...' },
  'action.save': { ar: 'حفظ', en: 'Save' },
  'action.cancel': { ar: 'إلغاء', en: 'Cancel' },
  'action.close': { ar: 'إغلاق', en: 'Close' },
  'action.back': { ar: 'رجوع', en: 'Back' },
  'action.next': { ar: 'التالي', en: 'Next' },
  'action.add': { ar: 'إضافة جديد', en: 'Add New' },
  'action.edit': { ar: 'تعديل', en: 'Edit' },
  'action.delete': { ar: 'حذف', en: 'Delete' },
  'action.export': { ar: 'تصدير', en: 'Export' },
  'action.import': { ar: 'استيراد', en: 'Import' },
  'action.print': { ar: 'طباعة', en: 'Print' },
  'action.share': { ar: 'مشاركة', en: 'Share' },
  'action.copy': { ar: 'نسخ', en: 'Copy' },
  'action.copied': { ar: 'تم النسخ!', en: 'Copied!' },
  'action.filter': { ar: 'تصفية', en: 'Filter' },
  'action.refresh': { ar: 'تحديث', en: 'Refresh' },
  'action.confirm': { ar: 'تأكيد', en: 'Confirm' },
  'action.logout': { ar: 'تسجيل الخروج', en: 'Logout' },
  'action.help': { ar: 'المساعدة', en: 'Help' },
  'action.theme': { ar: 'المظهر والألوان', en: 'Theme & Colors' },
  'action.notifications': { ar: 'التنبيهات', en: 'Notifications' },
  'action.sync': { ar: 'المزامنة السحابية', en: 'Cloud Sync' },
  'action.guide': { ar: 'دليل المنصة', en: 'Platform Guide' },
  'action.language': { ar: 'اللغة', en: 'Language' },
  'action.switch_to_en': { ar: 'English', en: 'English' },
  'action.switch_to_ar': { ar: 'العربية', en: 'Arabic' },

  // Branches
  'branch.all': { ar: 'جميع الفروع', en: 'All Branches' },
  'branch.nagah': { ar: 'فرع النجاح الرئيسي', en: 'Nagah Main Branch' },
  'branch.badr': { ar: 'فرع مدينة بدر', en: 'Badr City Branch' },

  // Roles
  'role.super_admin': { ar: 'المدير العام', en: 'Super Admin' },
  'role.admin': { ar: 'إدارة العمليات', en: 'Operations Admin' },
  'role.branch_manager': { ar: 'مدير الفرع', en: 'Branch Manager' },
  'role.accountant': { ar: 'المحاسب المالي', en: 'Accountant' },
  'role.trainer': { ar: 'المدرب الأكاديمي', en: 'Instructor / Trainer' },
  'role.student': { ar: 'الطالب', en: 'Student' },
  'role.parent': { ar: 'ولي الأمر', en: 'Parent' },
  'role.lab_operator': { ar: 'مشرف المعمل', en: 'Lab Operator' },

  // Login Screen
  'login.admin_title': { ar: 'تسجيل دخول الإدارة المركزية', en: 'Central Management Sign In' },
  'login.admin_desc': { ar: 'لوحة التحكم والإشراف العام على فروع النجاح، الجداول، المعامل، والماليات', en: 'Central dashboard and supervision over Nagah branches, schedules, labs & finance' },
  'login.role_label': { ar: 'الدور الإداري المصرح به', en: 'Authorized Management Role' },
  'login.branch_label': { ar: 'فرع العمل المخصص', en: 'Designated Branch' },
  'login.pin_label': { ar: 'رمز المرور أو PIN الحماية', en: 'Security PIN / Passcode' },
  'login.submit_admin': { ar: 'الدخول للوحة الإدارة المركزية', en: 'Enter Central Management' },
  'login.external_portals': { ar: 'بوابات المنظومة المباشرة', en: 'Direct User Portals' },
  'login.external_desc': { ar: 'وصول فوري مخصص للطلاب، أولياء الأمور، والمدربين', en: 'Instant tailored access for students, parents & instructors' },
  'login.student_portal': { ar: 'بوابة الطالب التفاعلية', en: 'Student Interactive Portal' },
  'login.student_desc': { ar: 'متابعة المسار، تسليم الواجبات، بطاقة الهوية الرقمية ومساعد الذكاء الاصطناعي', en: 'Learning track, homework submission, digital ID card & AI tutor' },
  'login.parent_portal': { ar: 'بوابة الأسرة وولي الأمر', en: 'Parent & Family Hub' },
  'login.parent_desc': { ar: 'التقارير الشهرية، الحضور المباشر، السجل المالي، وملاحظات المرشد الأكاديمي', en: 'Monthly reports, live attendance, ledger and trainer feedback' },
  'login.trainer_portal': { ar: 'بوابة المدرب الأكاديمي', en: 'Trainer & Instructor Portal' },
  'login.trainer_desc': { ar: 'إدارة المجموعات، بنك التحديات البرمجية، وتصحيح الواجبات التلقائي', en: 'Group management, coding challenge bank & automated homework grading' },

  // Student Portal
  'student.welcome': { ar: 'مرحباً بك في بوابتك التعليمية', en: 'Welcome to your Learning Portal' },
  'student.level': { ar: 'المستوى', en: 'Level' },
  'student.points': { ar: 'نقاط XP', en: 'XP Points' },
  'student.attendance': { ar: 'نسبة الحضور', en: 'Attendance Rate' },
  'student.tab_wall': { ar: 'الرئيسية', en: 'Overview' },
  'student.tab_homework': { ar: 'الواجبات والتحديات', en: 'Homework & Challenges' },
  'student.tab_card': { ar: 'بطاقة الطالب الرقمية', en: 'Digital ID Card' },
  'student.tab_ai': { ar: 'المساعد الذكي (AI Tutor)', en: 'AI Tutor' },
  'student.learning_track': { ar: 'مسار التعلم الحالي', en: 'Current Learning Path' },
  'student.next_session': { ar: 'الحصة القادمة', en: 'Next Session' },
  'student.assigned_pc': { ar: 'الجهاز المخصص بالمعمل', en: 'Assigned Lab Workstation' },

  // Parent Portal
  'parent.hub_title': { ar: 'بوابة الأسرة وولي الأمر', en: 'Parent & Family Hub' },
  'parent.hub_desc': { ar: 'متابعة حية وشاملة للأداء الأكاديمي والمالي والسلوكي للطالب', en: 'Live comprehensive tracking of academic, financial & behavioral progress' },
  'parent.ai_report': { ar: 'التقرير التراكمي للذكاء الاصطناعي', en: 'Cumulative AI Progress Report' },
  'parent.strengths': { ar: 'نقاط القوة والإشادة', en: 'Strengths & Commendations' },
  'parent.recommendations': { ar: 'التوصيات المنزلية', en: 'Home Practice Recommendations' },
  'parent.trainer_notes': { ar: 'ملاحظات المرشد والمدرب', en: 'Trainer & Counselor Notes' },
  'parent.balance': { ar: 'الرصيد المالي', en: 'Financial Balance' },
  'parent.paid_full': { ar: 'مسدد بالكامل', en: 'Fully Paid' },
  'parent.last_attendance': { ar: 'آخر تسجيل حضور', en: 'Latest Attendance' },

  // Trainer Portal
  'trainer.portal_title': { ar: 'بوابة المدرب الأكاديمي', en: 'Trainer & Instructor Hub' },
  'trainer.rating': { ar: 'تقييم المدرب', en: 'Trainer Rating' },
  'trainer.groups_count': { ar: 'المجموعات النشطة', en: 'Active Groups' },
  'trainer.students_taught': { ar: 'إجمالي الطلاب', en: 'Total Students' },
  'trainer.tab_dashboard': { ar: 'لوحة الإنجاز', en: 'Overview' },
  'trainer.tab_schedule': { ar: 'المحاضرات', en: 'Lectures' },
  'trainer.tab_co_trainer': { ar: 'المساعد الأكاديمي الذكي', en: 'AI Co-Trainer' },
  'trainer.tab_homework_queue': { ar: 'قائمة تصحيح الواجبات', en: 'Homework Grading Queue' },

  // Language Lab
  'langlab.title': { ar: 'معمل اللغات التفاعلي الذكي (AI Language Lab)', en: 'Smart Interactive AI Language Lab' },
  'langlab.ladder1': { ar: 'سلم الكلمات المفردة (Word Level)', en: 'Ladder 1: Isolated Words' },
  'langlab.ladder2': { ar: 'سلم العبارات الشائعة (Phrases)', en: 'Ladder 2: Daily Phrases' },
  'langlab.ladder3': { ar: 'سلم الجمل والتراكيب (Sentences)', en: 'Ladder 3: Sentences & Grammar' },
  'langlab.ladder4': { ar: 'سلم المحادثة الطليقة (Dialogue)', en: 'Ladder 4: Fluent Conversation' },
  'langlab.record_btn': { ar: 'اضغط للتحدث والتقييم الفوري', en: 'Press to Speak & Get Instant Evaluation' },
  'langlab.accuracy': { ar: 'دقة النطق', en: 'Pronunciation Accuracy' },
  'langlab.fluency': { ar: 'الطلاقة', en: 'Fluency' },
  'langlab.intonation': { ar: 'النغمة الصوتية', en: 'Intonation & Pitch' },
};

interface LanguageContextType {
  language: Language;
  dir: Direction;
  isRTL: boolean;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: string, defaultText?: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const STORAGE_KEY = 'nagah_platform_language_v2';

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'ar' || saved === 'en') return saved;
    } catch {
      // fallback
    }
    return 'ar';
  });

  const dir: Direction = language === 'ar' ? 'rtl' : 'ltr';
  const isRTL = language === 'ar';

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // ignore
    }
    document.documentElement.lang = language;
    document.documentElement.dir = dir;
    if (dir === 'rtl') {
      document.documentElement.classList.add('rtl-layout');
      document.documentElement.classList.remove('ltr-layout');
    } else {
      document.documentElement.classList.add('ltr-layout');
      document.documentElement.classList.remove('rtl-layout');
    }
  }, [language, dir]);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
  };

  const toggleLanguage = () => {
    setLanguageState((prev) => (prev === 'ar' ? 'en' : 'ar'));
  };

  const t = (key: string, defaultText?: string): string => {
    const entry = TRANSLATIONS[key];
    if (entry) {
      return entry[language] || entry.ar || defaultText || key;
    }
    return defaultText || key;
  };

  return (
    <LanguageContext.Provider
      value={{
        language,
        dir,
        isRTL,
        setLanguage,
        toggleLanguage,
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
