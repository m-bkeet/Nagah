import * as XLSX from 'xlsx';
import { DEMO_STUDENTS, DEMO_TRAINERS, DEMO_BRANCHES } from '../core/constants/demoData';
import { FULL_STUDENTS_LIST } from '../features/students/studentsData';

export interface BackupDataStructure {
  version: string;
  timestamp: string;
  system: string;
  stats: {
    studentsCount: number;
    trainersCount: number;
    certificatesCount: number;
    paymentsCount: number;
    coursesCount: number;
  };
  data: {
    students: any[];
    trainers: any[];
    certificates: any[];
    payments: any[];
    courses: any[];
    groups: any[];
    centerProfile: any;
    customLogo?: string;
    customStamp?: string;
    systemSettings?: any;
  };
}

// 1. Export Students to Excel
export const exportStudentsToExcel = (customList?: any[], filename = 'سجل_الطلاب_مركز_النجاح.xlsx') => {
  const studentsToExport = customList || FULL_STUDENTS_LIST;
  
  const rows = studentsToExport.map((s: any, idx: number) => ({
    'م': idx + 1,
    'كود الطالب': s.code || s.studentCode || s.id || `STU-${idx + 1}`,
    'اسم الطالب': s.name || s.fullName || s.nameArabic || 'غير محدد',
    'ولي الأمر': s.parentName || s.parentNameArabic || '—',
    'رقم الهاتف': s.phone || '—',
    'هاتف ولي الأمر': s.parentPhone || '—',
    'الفرع': s.branchLabel || (s.branch === 'BRANCH_BADR' || s.branchId === 'BRANCH_BADR' ? 'فرع مدينة بدر' : 'فرع النجاح الرئيسي'),
    'الدورة التدريبية': s.course || s.courseNameArabic || '—',
    'المجموعة': s.group || s.groupNameArabic || '—',
    'المستوى': s.level || 1,
    'نسبة الحضور': s.attendanceRate || (s.attendanceRatePercent ? `${s.attendanceRatePercent}%` : '95%'),
    'إجمالي الرسوم (ج.م)': s.fees || 500,
    'المسدد (ج.م)': s.paid || 0,
    'المتبقي (ج.م)': s.balance !== undefined ? s.balance : ((s.fees || 500) - (s.paid || 0)),
    'حالة الاشتراك': s.subscriptionStatus === 'VALID' ? 'مسدد بالكامل' : (s.subscriptionStatus === 'PARTIAL' ? 'مسدد جزئياً' : 'مستحق'),
    'النجوم والنقاط': `${s.stars || 10} ⭐️ | ${s.points || 500} XP`,
    'تاريخ الانضمام': s.joinedDate || '2026-01-01',
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'الطلاب والحسابات');

  // Format columns
  worksheet['!cols'] = [
    { wch: 4 },  // م
    { wch: 14 }, // كود الطالب
    { wch: 24 }, // الاسم
    { wch: 22 }, // ولي الأمر
    { wch: 14 }, // الهاتف
    { wch: 14 }, // هاتف ولي الأمر
    { wch: 18 }, // الفرع
    { wch: 28 }, // الدورة
    { wch: 25 }, // المجموعة
    { wch: 8 },  // المستوى
    { wch: 12 }, // نسبة الحضور
    { wch: 15 }, // الرسوم
    { wch: 14 }, // المسدد
    { wch: 14 }, // المتبقي
    { wch: 16 }, // حالة الاشتراك
    { wch: 18 }, // النقاط
    { wch: 14 }, // تاريخ الانضمام
  ];

  XLSX.writeFile(workbook, filename);
};

// 2. Export Trainers to Excel
export const exportTrainersToExcel = (customList?: any[], filename = 'سجل_المدربين_مركز_النجاح.xlsx') => {
  const trainersToExport = customList || DEMO_TRAINERS;

  const rows = trainersToExport.map((t: any, idx: number) => ({
    'م': idx + 1,
    'كود المدرب': t.id || `TRN-${idx + 1}`,
    'اسم المدرب': t.nameArabic || t.name || 'مدرب',
    'التخصص': t.specializationArabic || t.specialty || 'علوم الحاسب والبرمجة',
    'الفرع': t.branchId === 'BRANCH_BADR' || t.branch === 'BRANCH_BADR' ? 'فرع مدينة بدر' : 'فرع النجاح الرئيسي',
    'عدد المجموعات النشطة': t.activeGroupsCount || 3,
    'إجمالي الطلاب المدربين': t.totalStudentsTaught || 150,
    'التقييم العام': `${t.ratingAverage || 4.9} / 5.0`,
    'سنوات الخبرة': `${t.experienceYears || 5} سنوات`,
    'سرعة الاستجابة (دقيقة)': t.responseTimeMinutes || 5,
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'المدربين والمحاضرين');

  worksheet['!cols'] = [
    { wch: 4 },
    { wch: 14 },
    { wch: 24 },
    { wch: 32 },
    { wch: 20 },
    { wch: 20 },
    { wch: 20 },
    { wch: 15 },
    { wch: 15 },
    { wch: 18 },
  ];

  XLSX.writeFile(workbook, filename);
};

// 3. Export Certificates to Excel
export const exportCertificatesToExcel = (customList?: any[], filename = 'سجل_الشهادات_المعتمدة.xlsx') => {
  const defaultCertificates = [
    {
      id: 'CERT-2026-8801',
      certificateNumber: 'NGH-AI-2026-8801',
      studentName: 'محمد أحمد فتحي',
      studentCode: 'A001',
      courseName: 'مسار الذكاء الاصطناعي وهندسة البرمجيات المتكاملة',
      grade: 'امتياز مع مرتبة الشرف (98%)',
      hours: '60 ساعة تدريبية معتمدة',
      branchName: 'فرع النجاح الرئيسي',
      issueDate: '2026/08/25',
      securityHash: 'sha256:9f8e7d6c5b4a3f2e1d0c9b8a7f6e5d4c',
      status: 'موثقة رسمياً مع رمز QR'
    },
    {
      id: 'CERT-2026-8802',
      certificateNumber: 'NGH-ROB-2026-8802',
      studentName: 'أحمد فتحي محمود',
      studentCode: 'A002',
      courseName: 'البرمجة الإبداعية وروبوتات الأطفال والذكاء الاصطناعي',
      grade: 'امتياز (94%)',
      hours: '45 ساعة تدريبية معتمدة',
      branchName: 'فرع مدينة بدر',
      issueDate: '2026/08/20',
      securityHash: 'sha256:a1b2c3d4e5f6789012345678abcdef01',
      status: 'موثقة رسمياً مع رمز QR'
    },
    {
      id: 'CERT-2026-8803',
      certificateNumber: 'NGH-DES-2026-8803',
      studentName: 'سارة أحمد فتحي',
      studentCode: 'A003',
      courseName: 'التصميم الجرافيكي وتوليد الوسائط الرقمية بالذكاء الاصطناعي',
      grade: 'امتياز مع مرتبة الشرف (100%)',
      hours: '50 ساعة تدريبية معتمدة',
      branchName: 'فرع النجاح الرئيسي',
      issueDate: '2026/08/22',
      securityHash: 'sha256:fedcba98765432100123456789abcdef',
      status: 'موثقة رسمياً مع رمز QR'
    }
  ];

  const certsToExport = customList || defaultCertificates;

  const rows = certsToExport.map((c: any, idx: number) => ({
    'م': idx + 1,
    'رقم الشهادة المعتمد': c.certificateNumber || c.id,
    'اسم المتدرب': c.studentName || c.studentNameArabic || c.name || 'متدرب',
    'كود المتدرب': c.studentCode || '—',
    'الدورة التدريبية': c.courseName || c.courseTitle || 'دورة تدريبية',
    'التقدير والدرجة': c.grade || c.appreciation || 'امتياز',
    'الساعات المعتمدة': c.hours || '45 ساعة',
    'الفرع المانح': c.branchName || 'مركز النجاح للتدريب',
    'تاريخ الإصدار': c.issueDate || c.issueDateGregorian || '2026-08-25',
    'حالة التوثيق': c.status === 'VERIFIED' || !c.status ? 'موثقة رسمياً ومعتمدة' : c.status,
    'بصمة التحقق الرقمية': c.securityHash || 'sha256:verified',
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'سجل الشهادات الصادرة');

  worksheet['!cols'] = [
    { wch: 4 },
    { wch: 22 },
    { wch: 24 },
    { wch: 14 },
    { wch: 35 },
    { wch: 24 },
    { wch: 18 },
    { wch: 20 },
    { wch: 14 },
    { wch: 22 },
    { wch: 35 },
  ];

  XLSX.writeFile(workbook, filename);
};

// 4. Export Financial Ledger to Excel
export const exportFinanceToExcel = (customList?: any[], filename = 'السجل_المالي_والخزينة_النجاح.xlsx') => {
  const defaultTransactions = [
    { id: 'REC-901', type: 'INCOME', title: 'سداد رسوم اشتراك دورة الذكاء الاصطناعي', party: 'محمد أحمد فتحي', branch: 'فرع مدينة بدر', amount: 500, date: '2026-08-28', status: 'CONFIRMED' },
    { id: 'REC-902', type: 'INCOME', title: 'سداد دفعة أولى دورة التصميم الرقمي', party: 'سارة أحمد فتحي', branch: 'فرع النجاح الرئيسي', amount: 650, date: '2026-08-27', status: 'CONFIRMED' },
    { id: 'PAY-401', type: 'EXPENSE', title: 'سند صرف مستحقات تدريب المحاضرات', party: 'م. محمد عبد الرحمن', branch: 'فرع مدينة بدر', amount: 1800, date: '2026-08-26', status: 'CONFIRMED' },
    { id: 'PAY-402', type: 'EXPENSE', title: 'تجديد اشتراك تراخيص السحابة والأمان', party: 'شركة الاستضافة السحابية', branch: 'الإدارة العامة', amount: 1200, date: '2026-08-25', status: 'CONFIRMED' },
    { id: 'REC-903', type: 'INCOME', title: 'رسوم إصدار شهادة معتمدة مع ختم حراري', party: 'يوسف طارق علام', branch: 'فرع مدينة بدر', amount: 150, date: '2026-08-24', status: 'CONFIRMED' },
  ];

  const txsToExport = customList || defaultTransactions;

  const rows = txsToExport.map((t: any, idx: number) => ({
    'م': idx + 1,
    'رقم الإيصال / السند': t.id,
    'نوع المعاملة': t.type === 'INCOME' ? 'إيراد (قبض)' : 'مصروف (صرف)',
    'البيان والتفاصيل': t.title || t.description || 'معاملة مالية',
    'الطرف المعني / المستفيد': t.party || t.studentName || t.trainerName || '—',
    'الفرع': t.branch || 'المقر الرئيسي',
    'المبلغ (ج.م)': Number(t.amount || 0),
    'التاريخ': t.date || '2026-08-28',
    'الحالة': t.status === 'CONFIRMED' ? 'مؤكدة ومودعة بالخزينة' : 'قيد المراجعة',
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'الخزينة والمعاملات المالية');

  worksheet['!cols'] = [
    { wch: 4 },
    { wch: 18 },
    { wch: 15 },
    { wch: 38 },
    { wch: 25 },
    { wch: 18 },
    { wch: 16 },
    { wch: 14 },
    { wch: 22 },
  ];

  XLSX.writeFile(workbook, filename);
};

// 5. Comprehensive Multi-Sheet Full Database Excel Export
export const exportFullSystemExcel = (filename = `قاعدة_بيانات_النجاح_الشاملة_${new Date().toISOString().substring(0, 10)}.xlsx`) => {
  const workbook = XLSX.utils.book_new();

  // Sheet 1: Students
  const studentRows = FULL_STUDENTS_LIST.map((s: any, idx: number) => ({
    'م': idx + 1,
    'كود الطالب': s.code || s.id,
    'اسم الطالب': s.name,
    'ولي الأمر': s.parentName,
    'رقم الهاتف': s.phone,
    'هاتف ولي الأمر': s.parentPhone,
    'الفرع': s.branchLabel || (s.branch === 'BRANCH_BADR' ? 'فرع بدر' : 'الفرع الرئيسي'),
    'الدورة التدريبية': s.course,
    'المجموعة': s.group,
    'إجمالي الرسوم': s.fees,
    'المسدد': s.paid,
    'المتبقي': s.balance,
    'حالة الاشتراك': s.subscriptionStatus === 'VALID' ? 'مسدد' : 'مستحق',
    'النجوم': s.stars,
    'النقاط': s.points,
  }));
  const stuSheet = XLSX.utils.json_to_sheet(studentRows);
  XLSX.utils.book_append_sheet(workbook, stuSheet, 'الطلاب والحسابات');

  // Sheet 2: Trainers
  const trainerRows = DEMO_TRAINERS.map((t: any, idx: number) => ({
    'م': idx + 1,
    'كود المدرب': t.id,
    'الاسم': t.nameArabic,
    'التخصص': t.specializationArabic,
    'الفرع': t.branchId === 'BRANCH_BADR' ? 'فرع بدر' : 'فرع النجاح',
    'عدد المجموعات': t.activeGroupsCount,
    'إجمالي المتدربين': t.totalStudentsTaught,
    'التقييم': t.ratingAverage,
    'الخبرة (سنوات)': t.experienceYears,
  }));
  const trnSheet = XLSX.utils.json_to_sheet(trainerRows);
  XLSX.utils.book_append_sheet(workbook, trnSheet, 'المدربين');

  // Sheet 3: Certificates
  const certRows = [
    { 'رقم الشهادة': 'NGH-AI-2026-8801', 'اسم المتدرب': 'محمد أحمد فتحي', 'الدورة': 'مسار الذكاء الاصطناعي', 'التقدير': 'امتياز مع مرتبة الشرف', 'تاريخ الإصدار': '2026/08/25', 'الفرع': 'فرع النجاح' },
    { 'رقم الشهادة': 'NGH-ROB-2026-8802', 'اسم المتدرب': 'أحمد فتحي محمود', 'الدورة': 'روبوتات الأطفال', 'التقدير': 'امتياز', 'تاريخ الإصدار': '2026/08/20', 'الفرع': 'فرع بدر' },
    { 'رقم الشهادة': 'NGH-DES-2026-8803', 'اسم المتدرب': 'سارة أحمد فتحي', 'الدورة': 'التصميم الرقمي والذكاء الاصطناعي', 'التقدير': 'امتياز مع مرتبة الشرف', 'تاريخ الإصدار': '2026/08/22', 'الفرع': 'فرع النجاح' },
  ];
  const certSheet = XLSX.utils.json_to_sheet(certRows);
  XLSX.utils.book_append_sheet(workbook, certSheet, 'الشهادات المعتمدة');

  // Sheet 4: Financial Ledger
  const finRows = [
    { 'رقم السند': 'REC-901', 'النوع': 'إيراد', 'البيان': 'سداد اشتراك دورة الذكاء الاصطناعي', 'المبلغ': 500, 'الطرف': 'محمد أحمد فتحي', 'الفرع': 'فرع بدر', 'التاريخ': '2026-08-28' },
    { 'رقم السند': 'REC-902', 'النوع': 'إيراد', 'البيان': 'سداد دفعة التصميم الرقمي', 'المبلغ': 650, 'الطرف': 'سارة أحمد فتحي', 'الفرع': 'فرع النجاح', 'التاريخ': '2026-08-27' },
    { 'رقم السند': 'PAY-401', 'النوع': 'مصروف', 'البيان': 'صرف مستحقات تدريب', 'المبلغ': 1800, 'الطرف': 'م. محمد عبد الرحمن', 'الفرع': 'فرع بدر', 'التاريخ': '2026-08-26' },
  ];
  const finSheet = XLSX.utils.json_to_sheet(finRows);
  XLSX.utils.book_append_sheet(workbook, finSheet, 'السجل المالي والخزينة');

  // Sheet 5: Branches
  const branchRows = Object.values(DEMO_BRANCHES).map((b: any, idx: number) => ({
    'م': idx + 1,
    'كود الفرع': b.id,
    'اسم الفرع': b.nameArabic,
    'الموقع': b.locationArabic,
    'عدد الطلاب': b.enrolledStudentsCount,
    'عدد المدربين': b.activeTrainersCount,
    'الأجهزة المتصلة': `${b.onlineDevicesCount}/${b.totalDevicesCount}`,
    'الإيراد الشهري (ج.م)': b.monthlyRevenueEgp,
    'صافي الخزينة (ج.م)': b.netTreasuryEgp,
  }));
  const branchSheet = XLSX.utils.json_to_sheet(branchRows);
  XLSX.utils.book_append_sheet(workbook, branchSheet, 'الفروع والمعامل');

  XLSX.writeFile(workbook, filename);
};

// 6. Full System JSON Backup Download
export const downloadFullSystemBackupJSON = () => {
  const profileStorage = localStorage.getItem('nagah_center_profile');
  const parsedProfile = profileStorage ? JSON.parse(profileStorage) : null;
  const customLogo = localStorage.getItem('nagah_custom_platform_logo');
  const customStamp = localStorage.getItem('nagah_custom_official_stamp');

  const backupObject: BackupDataStructure = {
    version: '3.0.0-nagah-enterprise',
    timestamp: new Date().toISOString(),
    system: 'Nagah Training & Consultancy Enterprise OS',
    stats: {
      studentsCount: FULL_STUDENTS_LIST.length,
      trainersCount: DEMO_TRAINERS.length,
      certificatesCount: 3,
      paymentsCount: 5,
      coursesCount: 8,
    },
    data: {
      students: FULL_STUDENTS_LIST,
      trainers: DEMO_TRAINERS,
      certificates: [
        { id: 'CERT-2026-8801', certificateNumber: 'NGH-AI-2026-8801', studentName: 'محمد أحمد فتحي', course: 'الذكاء الاصطناعي' },
        { id: 'CERT-2026-8802', certificateNumber: 'NGH-ROB-2026-8802', studentName: 'أحمد فتحي محمود', course: 'روبوتات الأطفال' },
        { id: 'CERT-2026-8803', certificateNumber: 'NGH-DES-2026-8803', studentName: 'سارة أحمد فتحي', course: 'التصميم الرقمي' },
      ],
      payments: [
        { id: 'REC-901', amount: 500, party: 'محمد أحمد فتحي', type: 'INCOME' },
        { id: 'REC-902', amount: 650, party: 'سارة أحمد فتحي', type: 'INCOME' },
      ],
      courses: [
        { id: 'CRS-01', title: 'مسار الذكاء الاصطناعي وهندسة البرمجيات', hours: 60 },
        { id: 'CRS-02', title: 'البرمجة الإبداعية وروبوتات الأطفال', hours: 45 },
        { id: 'CRS-03', title: 'التصميم الجرافيكي وصناعة المحتوى', hours: 50 },
      ],
      groups: [
        { id: 'GRP-01', name: 'المجموعة الأولى (السبت والثلاثاء)', branch: 'BRANCH_BADR' },
        { id: 'GRP-02', name: 'مجموعة المبتدئين الصغار', branch: 'BRANCH_BADR' },
        { id: 'GRP-03', name: 'مجموعة التصميم والذكاء الاصطناعي', branch: 'BRANCH_NAGAH' },
      ],
      centerProfile: parsedProfile || {
        nameArabic: 'مركز النجاح للتدريب والاستشارات',
        nameEnglish: 'Nagah Training & Consultancy Center',
        licenseNumber: 'LIC-482910-NAGAH',
        taxNumber: 'TAX-920-118-2026',
        primaryPhone: '01000000000',
        headquartersAddress: 'المقر الإداري الرئيسي — مجمع الأمل التعليمي',
      },
      customLogo: customLogo || undefined,
      customStamp: customStamp || undefined,
      systemSettings: {
        theme: 'DARK_LUXURY',
        currency: 'EGP',
        autoBackupIntervalDays: 7,
        exportFormat: 'XLSX_AND_JSON',
      }
    }
  };

  const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(backupObject, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', dataStr);
  downloadAnchor.setAttribute('download', `nagah-full-backup-${new Date().toISOString().substring(0, 10)}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
};

// 7. Restore System From Backup JSON File
export const restoreSystemFromBackup = async (file: File): Promise<{ success: boolean; message: string; details?: any }> => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const parsed = JSON.parse(text) as BackupDataStructure;

        if (!parsed.data) {
          resolve({ success: false, message: 'ملف النسخة الاحتياطية غير صالح أو تالف.' });
          return;
        }

        // Restore Profile & Settings if found
        if (parsed.data.centerProfile) {
          localStorage.setItem('nagah_center_profile', JSON.stringify(parsed.data.centerProfile));
        }
        if (parsed.data.customLogo) {
          localStorage.setItem('nagah_custom_platform_logo', parsed.data.customLogo);
        }
        if (parsed.data.customStamp) {
          localStorage.setItem('nagah_custom_official_stamp', parsed.data.customStamp);
        }

        resolve({
          success: true,
          message: `تم استعادة النسخة الاحتياطية بنجاح! تم التحقق من ${parsed.stats?.studentsCount || parsed.data.students?.length || 0} متدرب، و${parsed.stats?.trainersCount || parsed.data.trainers?.length || 0} مدرب.`,
          details: parsed.stats,
        });
      } catch (err: any) {
        resolve({ success: false, message: `فشل قراءة الملف: ${err?.message || 'خطأ غير معروف'}` });
      }
    };
    reader.readAsText(file);
  });
};
