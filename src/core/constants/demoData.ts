// ============================================================================
// Nagah Official Demo State & Canonical Mock Data
// System: Nagah (النجاح للتدريب والاستشارات)
// Reflects Domain Lock v3 specifications for Branches, Roles, Lab, and Finance
// ============================================================================

import { BranchId } from '../../types/identity';
import { LabWorkstation } from '../../types/lab';
import { UnifiedReportArtifact } from '../../types/reportFactory';
import { LectureRecordingSession } from '../../types/aiAssistants';

export interface DemoBranchInfo {
  id: BranchId;
  nameArabic: string;
  locationArabic: string;
  activeTrainersCount: number;
  enrolledStudentsCount: number;
  onlineDevicesCount: number;
  totalDevicesCount: number;
  projectorStatus: 'ONLINE' | 'OFFLINE' | 'BROADCASTING';
  smartDisplayStatus: 'ONLINE' | 'OFFLINE';
  activeSessionsCount: number;
  monthlyRevenueEgp: number;
  netTreasuryEgp: number;
}

export const DEMO_BRANCHES: Record<string, DemoBranchInfo> = {
  BRANCH_NAGAH: {
    id: 'BRANCH_NAGAH',
    nameArabic: 'فرع النجاح الرئيسي',
    locationArabic: 'المقر الإداري — المعمل المركزي 1',
    activeTrainersCount: 6,
    enrolledStudentsCount: 142,
    onlineDevicesCount: 16,
    totalDevicesCount: 16,
    projectorStatus: 'ONLINE',
    smartDisplayStatus: 'ONLINE',
    activeSessionsCount: 2,
    monthlyRevenueEgp: 68500,
    netTreasuryEgp: 42300,
  },
  BRANCH_BADR: {
    id: 'BRANCH_BADR',
    nameArabic: 'فرع مدينة بدر',
    locationArabic: 'مجمع الأمل — المعمل التقني المتقدم',
    activeTrainersCount: 5,
    enrolledStudentsCount: 118,
    onlineDevicesCount: 14,
    totalDevicesCount: 15,
    projectorStatus: 'BROADCASTING',
    smartDisplayStatus: 'ONLINE',
    activeSessionsCount: 1,
    monthlyRevenueEgp: 54200,
    netTreasuryEgp: 36800,
  },
};

export interface DemoStudentProfile {
  id: string;
  studentCode: string;
  nameArabic: string;
  avatarUrl: string;
  branchId: BranchId;
  groupNameArabic: string;
  courseNameArabic: string;
  level: number;
  progressPercent: number;
  xpPoints: number;
  coinsCount: number;
  starsCount: number;
  learningStreakDays: number;
  attendanceRatePercent: number;
  parentNameArabic: string;
  parentPhone: string;
  balanceDueEgp: number;
  nextInstallmentDate: string;
  skills: Array<{ nameArabic: string; levelPercent: number; category: string }>;
  badges: Array<{ id: string; nameArabic: string; icon: string; rarity: 'COMMON' | 'RARE' | 'LEGENDARY'; awardedAt: string }>;
  missions: Array<{ id: string; titleArabic: string; rewardXp: number; rewardCoins: number; isCompleted: boolean; deadline: string }>;
  homeworks: Array<{ id: string; titleArabic: string; dueDate: string; status: 'SUBMITTED' | 'PENDING' | 'GRADED'; score?: number; feedback?: string }>;
  recentActivities: Array<{ id: string; titleArabic: string; timestampArabic: string; icon: string }>;
}

export const DEMO_STUDENTS: DemoStudentProfile[] = [
  {
    id: 'STU-001',
    studentCode: 'A001',
    nameArabic: 'محمد أحمد فتحي',
    avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
    branchId: 'BRANCH_BADR',
    groupNameArabic: 'المجموعة الأولى (السبت والثلاثاء)',
    courseNameArabic: 'أساسيات علوم الحاسب والبرمجة',
    level: 4,
    progressPercent: 78,
    xpPoints: 3420,
    coinsCount: 480,
    starsCount: 38,
    learningStreakDays: 14,
    attendanceRatePercent: 96,
    parentNameArabic: 'أحمد فتحي محمود',
    parentPhone: '01012345678',
    balanceDueEgp: 0,
    nextInstallmentDate: '2026-09-01',
    skills: [
      { nameArabic: 'المكونات المادية والعتاد (Hardware)', levelPercent: 92, category: 'Hardware' },
      { nameArabic: 'المنطق البرمجي واللوغاريتمات', levelPercent: 85, category: 'Coding' },
      { nameArabic: 'بناء الواجهات وتنسيق الصفحات', levelPercent: 70, category: 'Design' },
      { nameArabic: 'حل المشكلات والتفكير النقدي', levelPercent: 88, category: 'Logic' },
    ],
    badges: [
      { id: 'b1', nameArabic: 'بطل المعمل الأول', icon: 'Crown', rarity: 'LEGENDARY', awardedAt: '2026-08-20' },
      { id: 'b2', nameArabic: 'سلسلة الحضور الذهبي (14 يوم)', icon: 'Flame', rarity: 'RARE', awardedAt: '2026-08-22' },
      { id: 'b3', nameArabic: 'أسرع مجيب على البازر', icon: 'Zap', rarity: 'RARE', awardedAt: '2026-08-18' },
      { id: 'b4', nameArabic: 'متقن عتاد الكمبيوتر', icon: 'Cpu', rarity: 'COMMON', awardedAt: '2026-08-15' },
    ],
    missions: [
      { id: 'm1', titleArabic: 'تجميع خريطة اللوحة الأم التفاعلية', rewardXp: 150, rewardCoins: 30, isCompleted: true, deadline: '2026-08-24' },
      { id: 'm2', titleArabic: 'شرح الفرق بين RAM و ROM للمساعد الذكي', rewardXp: 200, rewardCoins: 50, isCompleted: false, deadline: '2026-08-28' },
      { id: 'm3', titleArabic: 'حل تحدي السرعة البرمجي في Live Studio', rewardXp: 300, rewardCoins: 75, isCompleted: false, deadline: '2026-08-30' },
    ],
    homeworks: [
      { id: 'hw1', titleArabic: 'تقرير مقارنة وسائط التخزين SSD vs HDD', dueDate: '2026-08-22', status: 'GRADED', score: 98, feedback: 'ممتاز جدًا وإجابة نموذجية مع رسومات توضيحية' },
      { id: 'hw2', titleArabic: 'حل تدريبات وحدة المعالجة المركزية (CPU)', dueDate: '2026-08-27', status: 'PENDING' },
    ],
    recentActivities: [
      { id: 'a1', titleArabic: 'أجاب أولاً في تحدي البازر وحصل على +50 نقطة', timestampArabic: 'منذ ساعتين', icon: 'Zap' },
      { id: 'a2', titleArabic: 'حصل على وسام سلسلة الحضور الذهبي', timestampArabic: 'أمس 04:30 م', icon: 'Flame' },
      { id: 'a3', titleArabic: 'اجتاز اختبار العتاد العملي بنسبة 95%', timestampArabic: 'السبت 06:15 م', icon: 'Award' },
    ],
  },
  {
    id: 'STU-002',
    studentCode: 'A002',
    nameArabic: 'أحمد فتحي محمود (الابن الثاني)',
    avatarUrl: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80',
    branchId: 'BRANCH_BADR',
    groupNameArabic: 'مجموعة المبتدئين الصغار (الأحد والأربعاء)',
    courseNameArabic: 'البرمجة الإبداعية وروبوتات الأطفال',
    level: 2,
    progressPercent: 62,
    xpPoints: 1850,
    coinsCount: 220,
    starsCount: 24,
    learningStreakDays: 8,
    attendanceRatePercent: 100,
    parentNameArabic: 'أحمد فتحي محمود',
    parentPhone: '01012345678',
    balanceDueEgp: 250,
    nextInstallmentDate: '2026-09-05',
    skills: [
      { nameArabic: 'البرمجة بالبلوكات (Block Coding)', levelPercent: 88, category: 'Coding' },
      { nameArabic: 'تصميم الروبوتات البسيطة', levelPercent: 65, category: 'Robotics' },
      { nameArabic: 'العمل الجماعي وروح الفريق', levelPercent: 95, category: 'SoftSkills' },
    ],
    badges: [
      { id: 'b5', nameArabic: 'المبرمج الواعد', icon: 'Code', rarity: 'COMMON', awardedAt: '2026-08-10' },
      { id: 'b6', nameArabic: 'صديق الروبوتات', icon: 'Bot', rarity: 'RARE', awardedAt: '2026-08-14' },
    ],
    missions: [
      { id: 'm4', titleArabic: 'برمجة مسار الروبوت لتفادي العوائق', rewardXp: 120, rewardCoins: 25, isCompleted: true, deadline: '2026-08-25' },
    ],
    homeworks: [
      { id: 'hw3', titleArabic: 'تطبيق متاهة سكراتش التفاعلية', dueDate: '2026-08-26', status: 'SUBMITTED' },
    ],
    recentActivities: [
      { id: 'a4', titleArabic: 'سلّم مشروع المتاهة وحصل على مراجعة ذكية', timestampArabic: 'منذ 3 ساعات', icon: 'Upload' },
    ],
  },
  {
    id: 'STU-003',
    studentCode: 'A003',
    nameArabic: 'سارة أحمد فتحي',
    avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
    branchId: 'BRANCH_NAGAH',
    groupNameArabic: 'مجموعة التصميم الرقمي والذكاء الاصطناعي',
    courseNameArabic: 'التصميم الجرافيكي وصناعة المحتوى الرقمي',
    level: 3,
    progressPercent: 84,
    xpPoints: 2980,
    coinsCount: 410,
    starsCount: 35,
    learningStreakDays: 12,
    attendanceRatePercent: 92,
    parentNameArabic: 'أحمد فتحي محمود',
    parentPhone: '01012345678',
    balanceDueEgp: 0,
    nextInstallmentDate: '2026-09-01',
    skills: [
      { nameArabic: 'التصميم البصري وتناسق الألوان', levelPercent: 95, category: 'Design' },
      { nameArabic: 'أدوات الذكاء الاصطناعي التوليدي', levelPercent: 88, category: 'AI' },
      { nameArabic: 'تعديل الصور الاحترافي', levelPercent: 80, category: 'Media' },
    ],
    badges: [
      { id: 'b7', nameArabic: 'الفنان الرقمي المبدع', icon: 'Palette', rarity: 'LEGENDARY', awardedAt: '2026-08-19' },
      { id: 'b8', nameArabic: 'سفيرة الذكاء الاصطناعي', icon: 'Sparkles', rarity: 'RARE', awardedAt: '2026-08-21' },
    ],
    missions: [
      { id: 'm5', titleArabic: 'تصميم بوستر رسمي لفعالية النجاح', rewardXp: 250, rewardCoins: 60, isCompleted: true, deadline: '2026-08-23' },
    ],
    homeworks: [
      { id: 'hw4', titleArabic: 'توليد هوية بصرية كاملة لشركة ناشئة', dueDate: '2026-08-25', status: 'GRADED', score: 100, feedback: 'عمل استثنائي فائق الإبداع والدقة' },
    ],
    recentActivities: [
      { id: 'a5', titleArabic: 'نالت المركز الأول في مسابقة التصميم الأسبوعية', timestampArabic: 'أمس 07:00 م', icon: 'Trophy' },
    ],
  },
  {
    id: 'STU-004',
    studentCode: 'NGH-2026-004',
    nameArabic: 'نور الدين مصطفى',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    branchId: 'BRANCH_BADR',
    groupNameArabic: 'المجموعة الأولى (السبت والثلاثاء)',
    courseNameArabic: 'أساسيات علوم الحاسب والبرمجة',
    level: 4,
    progressPercent: 74,
    xpPoints: 3100,
    coinsCount: 390,
    starsCount: 32,
    learningStreakDays: 11,
    attendanceRatePercent: 94,
    parentNameArabic: 'مصطفى كمال الدين',
    parentPhone: '01099887766',
    balanceDueEgp: 300,
    nextInstallmentDate: '2026-08-30',
    skills: [
      { nameArabic: 'العتاد وتجميع الحواسب', levelPercent: 86, category: 'Hardware' },
      { nameArabic: 'لغة بايثون وتراكيب البيانات', levelPercent: 80, category: 'Coding' },
    ],
    badges: [
      { id: 'b9', nameArabic: 'المساعد الفني للمعمل', icon: 'Wrench', rarity: 'RARE', awardedAt: '2026-08-16' },
    ],
    missions: [],
    homeworks: [],
    recentActivities: [],
  },
  {
    id: 'STU-005',
    studentCode: 'NGH-2026-005',
    nameArabic: 'يوسف طارق علام',
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    branchId: 'BRANCH_BADR',
    groupNameArabic: 'المجموعة الأولى (السبت والثلاثاء)',
    courseNameArabic: 'أساسيات علوم الحاسب والبرمجة',
    level: 3,
    progressPercent: 68,
    xpPoints: 2650,
    coinsCount: 310,
    starsCount: 28,
    learningStreakDays: 6,
    attendanceRatePercent: 88,
    parentNameArabic: 'طارق علام',
    parentPhone: '01122334455',
    balanceDueEgp: 0,
    nextInstallmentDate: '2026-09-01',
    skills: [
      { nameArabic: 'العتاد ونظم التشغيل', levelPercent: 78, category: 'Hardware' },
      { nameArabic: 'البرمجة التفاعلية', levelPercent: 72, category: 'Coding' },
    ],
    badges: [],
    missions: [],
    homeworks: [],
    recentActivities: [],
  }
];

export interface DemoTrainerProfile {
  id: string;
  nameArabic: string;
  avatarUrl: string;
  specializationArabic: string;
  branchId: BranchId;
  activeGroupsCount: number;
  totalStudentsTaught: number;
  ratingAverage: number;
  responseTimeMinutes: number;
  experienceYears: number;
  todaySchedule: Array<{
    id: string;
    courseNameArabic: string;
    groupNameArabic: string;
    timeLabelArabic: string;
    roomArabic: string;
    branchId: BranchId;
    status: 'IN_PROGRESS' | 'UPCOMING' | 'COMPLETED';
    studentsCount: number;
  }>;
}

export const DEMO_TRAINERS: DemoTrainerProfile[] = [
  {
    id: 'TRN-001',
    nameArabic: 'م. محمد عبد الرحمن',
    avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80',
    specializationArabic: 'كبير مدربي هندسة البرمجيات وعلوم الحاسب',
    branchId: 'BRANCH_BADR',
    activeGroupsCount: 4,
    totalStudentsTaught: 320,
    ratingAverage: 4.95,
    responseTimeMinutes: 4,
    experienceYears: 8,
    todaySchedule: [
      {
        id: 'SCH-01',
        courseNameArabic: 'أساسيات علوم الحاسب والبرمجة',
        groupNameArabic: 'المجموعة الأولى (فرع بدر)',
        timeLabelArabic: '06:00 م – 08:00 م (الآن)',
        roomArabic: 'المعمل التقني 1',
        branchId: 'BRANCH_BADR',
        status: 'IN_PROGRESS',
        studentsCount: 15,
      },
      {
        id: 'SCH-02',
        courseNameArabic: 'تطوير تطبيقات الويب المتقدمة',
        groupNameArabic: 'مجموعة النخبة (فرع النجاح)',
        timeLabelArabic: '08:30 م – 10:30 م',
        roomArabic: 'قاعة الخوارزمي',
        branchId: 'BRANCH_NAGAH',
        status: 'UPCOMING',
        studentsCount: 12,
      },
    ],
  },
  {
    id: 'TRN-002',
    nameArabic: 'م. سارة كمال الديب',
    avatarUrl: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
    specializationArabic: 'مدربة التصميم التفاعلي والذكاء الاصطناعي',
    branchId: 'BRANCH_NAGAH',
    activeGroupsCount: 3,
    totalStudentsTaught: 210,
    ratingAverage: 4.9,
    responseTimeMinutes: 6,
    experienceYears: 5,
    todaySchedule: [
      {
        id: 'SCH-03',
        courseNameArabic: 'التصميم الجرافيكي وصناعة المحتوى',
        groupNameArabic: 'مجموعة المبدعين (فرع النجاح)',
        timeLabelArabic: '04:00 م – 06:00 م',
        roomArabic: 'أستوديو الإبداع',
        branchId: 'BRANCH_NAGAH',
        status: 'COMPLETED',
        studentsCount: 14,
      },
    ],
  },
];

export const DEMO_LAB_WORKSTATIONS: LabWorkstation[] = [
  {
    id: 'PC-BADR-01',
    hostname: 'LAB-BADR-STU-01',
    ipAddress: '192.168.10.101',
    macAddress: '00:1A:2B:3C:4D:01',
    labRoomId: 'ROOM_TECH_01',
    gridRow: 1,
    gridColumn: 1,
    connectionState: 'ONLINE',
    lockState: 'UNLOCKED',
    activeStudentId: 'STU-001',
    activeStudentName: 'محمد أحمد فتحي',
    lastHeartbeat: new Date().toISOString(),
    activeWindowTitle: 'VS Code & Python IDE',
    idleDurationSeconds: 12,
    networkLatencyMs: 14,
    agentVersion: '2.4.0-nagah',
    isPointerActive: false,
  },
  {
    id: 'PC-BADR-02',
    hostname: 'LAB-BADR-STU-02',
    ipAddress: '192.168.10.102',
    macAddress: '00:1A:2B:3C:4D:02',
    labRoomId: 'ROOM_TECH_01',
    gridRow: 1,
    gridColumn: 2,
    connectionState: 'ATTENTION_REQUIRED',
    lockState: 'UNLOCKED',
    activeStudentId: 'STU-004',
    activeStudentName: 'نور الدين مصطفى',
    lastHeartbeat: new Date().toISOString(),
    activeWindowTitle: 'Tinkercad Hardware Simulator',
    idleDurationSeconds: 45,
    networkLatencyMs: 22,
    agentVersion: '2.4.0-nagah',
    isPointerActive: false,
  },
  {
    id: 'PC-BADR-03',
    hostname: 'LAB-BADR-STU-03',
    ipAddress: '192.168.10.103',
    macAddress: '00:1A:2B:3C:4D:03',
    labRoomId: 'ROOM_TECH_01',
    gridRow: 1,
    gridColumn: 3,
    connectionState: 'ONLINE',
    lockState: 'UNLOCKED',
    activeStudentId: 'STU-005',
    activeStudentName: 'يوسف طارق علام',
    lastHeartbeat: new Date().toISOString(),
    activeWindowTitle: 'Nagah Student Portal',
    idleDurationSeconds: 5,
    networkLatencyMs: 18,
    agentVersion: '2.4.0-nagah',
    isPointerActive: false,
  },
  {
    id: 'PC-BADR-04',
    hostname: 'LAB-BADR-STU-04',
    ipAddress: '192.168.10.104',
    macAddress: '00:1A:2B:3C:4D:04',
    labRoomId: 'ROOM_TECH_01',
    gridRow: 2,
    gridColumn: 1,
    connectionState: 'ONLINE',
    lockState: 'UNLOCKED',
    lastHeartbeat: new Date().toISOString(),
    activeWindowTitle: 'Python 3.12 Terminal',
    idleDurationSeconds: 120,
    networkLatencyMs: 16,
    agentVersion: '2.4.0-nagah',
    isPointerActive: false,
  },
  {
    id: 'PC-BADR-05',
    hostname: 'LAB-BADR-STU-05',
    ipAddress: '192.168.10.105',
    macAddress: '00:1A:2B:3C:4D:05',
    labRoomId: 'ROOM_TECH_01',
    gridRow: 2,
    gridColumn: 2,
    connectionState: 'ONLINE',
    lockState: 'UNLOCKED',
    lastHeartbeat: new Date().toISOString(),
    activeWindowTitle: 'Chrome - Motherboard Architecture',
    idleDurationSeconds: 30,
    networkLatencyMs: 19,
    agentVersion: '2.4.0-nagah',
    isPointerActive: false,
  },
  {
    id: 'PC-BADR-06',
    hostname: 'LAB-BADR-STU-06',
    ipAddress: '192.168.10.106',
    macAddress: '00:1A:2B:3C:4D:06',
    labRoomId: 'ROOM_TECH_01',
    gridRow: 2,
    gridColumn: 3,
    connectionState: 'OFFLINE',
    lockState: 'KIOSK_LOGIN_LOCKED',
    lastHeartbeat: '2026-08-25T14:20:00Z',
    activeWindowTitle: 'Screen Saver',
    idleDurationSeconds: 9999,
    networkLatencyMs: 0,
    agentVersion: '2.4.0-nagah',
    isPointerActive: false,
  },
];

export const DEMO_LECTURE_SESSION: LectureRecordingSession = {
  recordingId: 'REC-2026-0825-01',
  sessionId: 'SES-BADR-HW-01',
  courseId: 'CRS-CS-01',
  trainerId: 'TRN-001',
  rawTranscriptArabic: 'أهلاً بكم يا أبطال في درس اليوم عن المكونات الداخلية للحاسوب. اليوم سنتعرف بالتفصيل على وحدة المعالجة المركزية CPU، ولماذا نعتبرها العقل المدبر، والفرق بين ذاكرة الوصول العشوائي RAM وذاكرة القراءة فقط ROM، ودور اللوحة الأم في ربط جميع هذه الأجزاء بناقلات بيانات فائقة السرعة.',
  speakerSegments: [
    { speakerTag: 'TRAINER', timestampOffsetSeconds: 0, spokenTextArabic: 'مساء الخير جميعاً. نفتح معاً جهاز المعمل على برنامج المحاكاة لنرى تشريح وحدة المعالجة المركزية.' },
    { speakerTag: 'STUDENT', timestampOffsetSeconds: 45, spokenTextArabic: 'يا مستر، هل الـ Cache Memory جزء من المعالج ولا ذاكرة خارجية؟' },
    { speakerTag: 'TRAINER', timestampOffsetSeconds: 62, spokenTextArabic: 'سؤال رائع يا محمد! الكاش ميموري مدمجة داخل شريحة السي بي يو نفسها لتمنح سرعة وصول فائقة للبيانات المتكررة.' },
    { speakerTag: 'TRAINER', timestampOffsetSeconds: 120, spokenTextArabic: 'والآن نبدأ نشاط البازر التفاعلي لمعرفة من أسرع من يحدد موقع جسر الشمال وجسر الجنوب على اللوحة الأم.' },
  ],
  keyConcepts: [
    'وحدة المعالجة المركزية (CPU) ومكوناتها: وحدة الحساب والمنطق ALU، وحدة التحكم CU، ومسجلات الذاكرة',
    'الذاكرة العشوائية (RAM) كذاكرة متطايرة سريعة مقابل وسائط التخزين الدائم (SSD / HDD)',
    'اللوحة الأم (Motherboard) ومسارات نقل البيانات (Buses) ومقبس المعالج (Socket)',
    'نظام التبريد والمعجون الحراري وأهميتهما لاستقرار الأداء وسرعة التردد (Clock Speed)',
  ],
  extractedStudentQuestions: [
    {
      studentName: 'محمد أحمد فتحي',
      questionTextArabic: 'هل زيادة حجم الرام يسرع الألعاب والبرامج دائماً أم هناك حد أقصى؟',
      trainerAnswerSummaryArabic: 'الرام تسمح بفتح برامج أكثر دون اختناق، لكن السرعة الفعلية تعتمد على المعالج وبطاقة الرسوميات وسرعة تردد الرام نفسها.',
    },
    {
      studentName: 'نور الدين مصطفى',
      questionTextArabic: 'ما الفرق بين كابل HDMI وكابل DisplayPort في نقل الشاشة والصوت؟',
      trainerAnswerSummaryArabic: 'كلاهما رقمي، لكن DisplayPort يدعم معدلات تحديث وترددات أعلى وتعدد شاشات بتقنية Daisy Chaining.',
    },
  ],
  practicalStepsDemonstratedArabic: [
    'تحديد مقبس LGA على اللوحة الأم وتركيب المعالج بزاوية المثلث الذهبي الصحيحة دون ضغط',
    'وضع نقطة بحجم حبة البازلاء من المعجون الحراري في منتصف سطح المعالج',
    'تثبيت مشتت التبريد وتوصيل كابل 4-Pin بمقبس CPU_FAN',
    'تركيب شرائح الرام في مسارات Dual-Channel (الشقوق 2 و 4) حتى سماع صوت القفل',
  ],
  criticalMomentsTimestamps: [
    { titleArabic: 'شرح معمارية وحدة الحساب والمنطق ALU', timestampSeconds: 180 },
    { titleArabic: 'تحدي البازر السريع الأول', timestampSeconds: 740 },
    { titleArabic: 'تجربة محاكاة تركيب المعالج واللوحة الأم', timestampSeconds: 1420 },
  ],
  homeworkSuggestionsArabic: [
    'تصميم مخطط انفوجرافيك يقارن بين أنواع ذواكر RAM (DDR4 vs DDR5)',
    'حل اختبار الأسئلة الذكية المتاح في مساعد الطالب حول عتاد الكمبيوتر',
  ],
  learningObjectivesAchievedArabic: [
    'التعرف على المكونات الرئيسية لصندوق الحاسب ووظيفة كل مكون بدقة',
    'القدرة على التمييز بين أنواع الذواكر والتخزين المؤقت والدائم',
    'اكتساب مهارة تركيب المعالج ومشتت التبريد افتراضياً وعملياً',
  ],
  studentSummaryMarkdownArabic: `### ملخص درس: المكونات الداخلية للكمبيوتر 🚀
- **وحدة المعالجة المركزية (CPU):** عقل الحاسوب، وتقاس سرعتها بالجيجاهرتز (GHz).
- **ذاكرة RAM:** ذاكرة العمل السريعة المؤقتة تفقد بياناتها عند انقطاع الكهرباء.
- **اللوحة الأم (Motherboard):** العمود الفقري الذي يربط جميع القطع ببعضها.
💡 **نصيحة للمراجعة:** تذكر أن تراجع خطوات تركيب المعجون الحراري ومنافذ الـ Dual-Channel!`,
  trainerSummaryMarkdownArabic: `### التقرير التدريبي للمحاضرة:
- **تفاعل الطلاب:** 94% مشاركة إيجابية في تحدي البازر.
- **النقاط التي احتاجت توضيحاً إضافياً:** الفرق بين الكاش L1/L2/L3 ومفهوم التردد المعزز (Turbo Boost).
- **توصية الحصة القادمة:** بدء الحصة بتطبيق عملي 10 دقائق لتجميع حاسوب كامل في المحاكي.`,
  parentSummaryMarkdownArabic: `### إشعار ولي الأمر — ملخص حصة اليوم ✨
أكمل ابنكم اليوم دراسة مكونات الكمبيوتر الداخلية وفهم كيفية عمل المعالج والذاكرة، وشارك بحماس في مسابقة الأسئلة التفاعلية وحقق إنجازاً متميزاً في النشاط العملي.`,
  managerExecutiveSummaryArabic: `### الموجز الإداري لجلسة فرع بدر:
- نسبة الحضور: 15/15 طالباً (100%).
- استقرار المعمل: كافة الأجهزة متصلة بالشبكة، وتم بث شاشة المدرب للبروجكتور وشاشات الطلاب بسلاسة دون تأخير.`,
  isApprovedByTrainer: true,
  isDeliveredToPortals: true,
  createdAtTimestamp: new Date().toISOString(),
};

export const DEMO_REPORT_ARTIFACT: UnifiedReportArtifact = {
  reportId: 'RPT-2026-0825-089',
  serialReferenceCode: 'NGH-RPT-2026-0819',
  reportType: 'STUDENT_ACADEMIC_REPORT',
  titleArabic: 'التقرير الأكاديمي الشامل لتقدم الطالب',
  subtitleArabic: 'تقييم الأداء الميداني، المشاركات، وسجل المهارات المعتمد',
  generatedByUserId: 'DIR-001',
  generatedByUserRole: 'ADMIN',
  branchId: 'BRANCH_BADR',
  periodLabel: 'أغسطس 2026',
  format: 'PDF',
  branding: {
    officialLogoUrl: '/logo.png',
    centerNameArabic: 'النجاح للتدريب والاستشارات — Nagah Training & Consulting',
    primaryBrandColor: '#0284c7',
    isOfficialVerifiedDoc: true,
  },
  executiveSummaryMarkdownArabic: 'يظهر الطالب تقدماً استثنائياً في استيعاب المفاهيم الهندسية والبرمجية مع التزام تام بمواعيد الحضور والمشاركة الفعالة في تحديات المعمل الذكي.',
  keyMetrics: [
    { labelArabic: 'نسبة الحضور التراكمي', numericValue: 96, unitArabic: '%', trendIndicator: 'UP' },
    { labelArabic: 'نقاط الخبرة (XP)', numericValue: 3420, unitArabic: 'XP', trendIndicator: 'UP' },
    { labelArabic: 'الواجبات المكتملة', numericValue: 100, unitArabic: '%', trendIndicator: 'STABLE' },
    { labelArabic: 'مؤشر التفاعل الصفي', numericValue: 9.8, unitArabic: '/10', trendIndicator: 'UP' },
  ],
  tableHeadersArabic: ['المعيار / الوحدة', 'الدرجة المحققة', 'التقدير', 'ملاحظات المدرب المعتمدة'],
  tableRows: [
    { unit: 'العتاد الصلب والمكونات الداخلية', score: '98%', grade: 'ممتاز مرتفع', notes: 'أداء مبهر وسرعة فائقة في التشخيص' },
    { unit: 'المنطق البرمجي والخوارزميات', score: '92%', grade: 'ممتاز', notes: 'تفكير تحليلي سليم وحلول مختصرة' },
    { unit: 'العمل الجماعي وتحديات البازر', score: '95%', grade: 'ممتاز', notes: 'روح قيادية وتنسيق ممتاز مع الزملاء' },
  ],
  generatedAtTimestamp: new Date().toISOString(),
  requiredCapabilityToView: 'GENERATE_REPORT_FACTORY',
};
