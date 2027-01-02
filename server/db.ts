import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import os from 'os';
import { saveFullDbToFirestore, loadFullDbFromFirestore, loadCollectionFromFirestore, saveCollectionToFirestore, loadLiveDeltasFromFirestore, getSyncMeta, CORE_COLLECTION_SET, updateSyncMetaHeartbeat, mergeWallPostSmart, syncWallPostsBatchToFirestore, isFirestoreReadBlocked, isFirestoreWriteBlocked } from './firestoreStorage';
import {
  isCloudflareD1Available,
  getD1RuntimeStatus,
  loadFullDbFromD1,
  loadD1CollectionTimestamps,
  loadSelectedCollectionsFromD1,
  saveCollectionsToD1,
  saveFullDbToD1,
  scheduleCloudflareBackgroundTask,
  isMinimalSeedDataForD1
} from './cloudflareD1';
import { optimizeEmbeddedMediaInObject } from './mediaStorage';
import { localFirstSyncEngine } from './localFirstSyncEngine';
import {
  buildGroupSessionCountsByTrainer,
  computePaymentTrainerAllocation
} from '../src/utils/trainerSplitUtils';
import {
  User,
  Branch,
  Trainee,
  Trainer,
  Course,
  Program,
  Group,
  AttendanceRecord,
  Payment,
  Expense,
  TrainerSettlement,
  PointRule,
  PointTransaction,
  Exam,
  ExamQuestion,
  ExamResult,
  InteractiveSession,
  Certificate,
  TrainerAttestation,
  CertificateTemplate,
  AuditLog,
  CenterSettings,
  SystemNotification,
  AssignmentTask
} from '../src/types.ts';

export interface DatabaseSchema {
  assignments?: AssignmentTask[];
  users: User[];
  branches: Branch[];
  trainees: Trainee[];
  trainers: Trainer[];
  courses: Course[];
  programs: Program[];
  groups: Group[];
  attendance: AttendanceRecord[];
  payments: Payment[];
  expenses: Expense[];
  trainerSettlements: TrainerSettlement[];
  pointRules: PointRule[];
  pointTransactions: PointTransaction[];
  exams: Exam[];
  questions: ExamQuestion[];
  examResults: ExamResult[];
  interactiveSessions: InteractiveSession[];
  certificates: Certificate[];
  certificateTemplates?: CertificateTemplate[];
  trainerAttestations?: TrainerAttestation[];
  auditLogs: AuditLog[];
  settings: CenterSettings;
  notifications: SystemNotification[];
  secretFinancialArchives?: any[];
  traineeBadges?: any[];
  homeworkSubmissions?: any[];
  homeworkArchiveNotes?: any[];
  attendanceArchiveSummary?: Record<string, {
    present: number;
    absent: number;
    late: number;
    excused: number;
    total: number;
    lastArchivedDate?: string;
  }>;
  freedTraineeCodes?: Array<{
    code: string;
    prefix: string;
    groupId?: string;
    courseId?: string;
    grade?: string;
    branchId?: string;
    freedAt: string;
    traineeName?: string;
  }>;
  googleDriveSync?: any;
  studentPosts?: any[];
  socialComments?: any[];
  portalMessages?: any[];
  sessionGrades?: Array<{
    id: string;
    traineeId: string;
    groupId: string;
    date: string;
    score: number;
    maxScore: number;
    note?: string;
    updatedAt: string;
    updatedBy?: string;
  }>;
  languageProfiles?: Record<string, any>;
  languageActivities?: any[];
  languageSubmissions?: any[];
  secretTreasuryState?: {
    currentBalance?: number;
    lastResetAt?: string;
    lastResetBy?: string;
    lastPreviousBalance?: number;
    status?: string;
    updatedAt?: string;
  };
  liveLectures?: Record<string, any>;
  termArchives?: any[];
  examTimetable?: any[];
  revisionOverrides?: any[];
  customRevisionModels?: any[];
  wallPosts?: any[];
  deletedWallPostIds?: string[];
}

function isCloudflareWorkerRuntime(): boolean {
  return Boolean(
    process.env.CLOUDFLARE_WORKERS ||
    process.env.CF_PAGES ||
    typeof (globalThis as any).WebSocketPair !== 'undefined' ||
    (typeof navigator !== 'undefined' && /Cloudflare-Workers/i.test(navigator.userAgent || ''))
  );
}

function safeCwd(): string {
  try {
    return typeof process.cwd === 'function' ? process.cwd() : '/';
  } catch {
    return '/';
  }
}

function safeTmpdir(): string {
  try {
    return typeof os.tmpdir === 'function' ? os.tmpdir() : '/tmp';
  } catch {
    return '/tmp';
  }
}

const isServerless = Boolean(
  isCloudflareWorkerRuntime() ||
  process.env.VERCEL ||
  process.env.Cloud ||
  process.env.AWS_LAMBDA_FUNCTION_NAME ||
  process.env.VERCEL_ENV ||
  safeCwd().startsWith('/var/task') ||
  safeCwd() === '/'
);
const ACTUAL_DATA_DIR = process.env.NAGAH_LOCAL_DATA_DIR
  ? path.resolve(process.env.NAGAH_LOCAL_DATA_DIR)
  : isServerless
  ? path.join(safeTmpdir(), 'nagah_data')
  : path.join(safeCwd(), 'data');
const BACKUPS_DIR = path.join(ACTUAL_DATA_DIR, 'backups');
const DB_FILE = path.join(ACTUAL_DATA_DIR, 'database.json');
const BACKUP_FILE = path.join(ACTUAL_DATA_DIR, 'database.backup.json');
const VAULT_FILE = path.join(ACTUAL_DATA_DIR, 'trainees_vault.json');
const POINTS_ARCHIVE_FILE = path.join(ACTUAL_DATA_DIR, 'pointTransactions_archive.json');
const ATTENDANCE_ARCHIVE_FILE = path.join(ACTUAL_DATA_DIR, 'attendance_archive.json');
const BUNDLED_DB_PATHS = [ path.join(safeCwd(), 'data', 'database.json'), path.join(safeCwd(), 'database.json'), '/var/task/data/database.json', '/Cloud/path0/data/database.json' ];

// Simple secure hash
export function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password + '_success_v7_salt').digest('hex');
}

const defaultPointRules: PointRule[] = [
  { id: 'rule-1', title: 'تسجيل الحضور', pointValue: 10, ruleType: 'attendance', description: 'نقاط الحضور في الموعد المحدد', isActive: true },
  { id: 'rule-2', title: 'المشاركة والتفاعل', pointValue: 20, ruleType: 'participation', description: 'التفاعل الإيجابي أثناء المحاضرة', isActive: true },
  { id: 'rule-3', title: 'إنجاز المهمة / الواجب', pointValue: 30, ruleType: 'task', description: 'تسليم التطبيقات العملية والواجبات', isActive: true },
  { id: 'rule-4', title: 'التميز والتفوق', pointValue: 50, ruleType: 'excellence', description: 'الحصول على المركز الأول أو عمل مميز', isActive: true },
  { id: 'rule-5', title: 'مخالفة أو تأخير', pointValue: -10, ruleType: 'violation', description: 'التأخير أو عدم الالتزام بقواعد القاعة', isActive: true },
];

const initialData: DatabaseSchema = {
  freedTraineeCodes: [],
  branches: [
    {
      id: 'branch-1',
      name: 'فرع النجاح',
      code: 'NGAH',
      address: 'المقر الرئيسي - مبنى النجاح للتدريب',
      phone: '01012345678',
      managerName: 'مدير فرع النجاح',
      status: 'active',
      createdAt: new Date().toISOString()
    },
    {
      id: 'branch-2',
      name: 'فرع بدر',
      code: 'BADR',
      address: 'فرع مدينة بدر - سنتر التدريب',
      phone: '01087654321',
      managerName: 'مدير فرع بدر',
      status: 'active',
      createdAt: new Date().toISOString()
    }
  ],
  users: [
    {
      id: 'user-admin',
      username: 'admin',
      fullName: 'مدير عام النظام',
      role: 'super_admin',
      phone: '01000000000',
      email: 'admin@nagah.eg',
      status: 'active',
      createdAt: new Date().toISOString()
    },
    {
      id: 'user-accountant',
      username: 'accountant',
      fullName: 'المدير المالي',
      role: 'accountant',
      branchId: 'branch-1',
      phone: '01055556666',
      email: 'finance@nagah.eg',
      status: 'active',
      createdAt: new Date().toISOString()
    },
    {
      id: 'user-reception',
      username: 'reception',
      fullName: 'مسئول التسجيل',
      role: 'receptionist',
      branchId: 'branch-1',
      phone: '01077778888',
      email: 'reception@nagah.eg',
      status: 'active',
      createdAt: new Date().toISOString()
    },
    {
      id: 'user-trainer',
      username: 'trainer',
      fullName: 'مدرب معتمد',
      role: 'trainer',
      branchId: 'branch-1',
      phone: '01099990000',
      email: 'trainer@nagah.eg',
      status: 'active',
      createdAt: new Date().toISOString()
    },
    {
      id: 'user-branch-1',
      username: 'manager_ngah',
      fullName: 'مدير فرع النجاح',
      role: 'branch_manager',
      branchId: 'branch-1',
      phone: '01011112222',
      email: 'ngah@nagah.eg',
      status: 'active',
      createdAt: new Date().toISOString()
    },
    {
      id: 'user-branch-2',
      username: 'manager_badr',
      fullName: 'مدير فرع بدر',
      role: 'branch_manager',
      branchId: 'branch-2',
      phone: '01033334444',
      email: 'badr@nagah.eg',
      status: 'active',
      createdAt: new Date().toISOString()
    }
  ],
  trainers: [
    {
        "id": "trainer-1787349806643",
        "name": "د. محمد رمضان بخيت",
        "photoUrl": "",
        "phone": "01001500686",
        "email": "M_bkeet@yahoo.com",
        "branchId": "branch-1",
        "specialty": "ICT",
        "courseIds": [
            "course-1787347401956"
        ],
        "programIds": [],
        "commissionType": "percentage",
        "trainerSharePercentage": 50,
        "commissionRate": 50,
        "status": "active",
        "contractDate": "2026-08-21",
        "notes": "",
        "totalEarned": 0,
        "totalPaid": 0,
        "balanceDue": 0,
        "commissionValue": 50
    },
    {
        "id": "trainer-1787349870400",
        "name": "د. عماد حامد ابو النيل",
        "photoUrl": "",
        "phone": "01066264312",
        "email": "",
        "branchId": "branch-2",
        "specialty": "تكنولوجيا معلومات",
        "courseIds": [
            "course-1787347401956"
        ],
        "programIds": [],
        "commissionType": "percentage",
        "trainerSharePercentage": 50,
        "commissionRate": 50,
        "status": "active",
        "contractDate": "2026-08-21",
        "notes": "",
        "totalEarned": 0,
        "totalPaid": 0,
        "balanceDue": 0,
        "commissionValue": 50
    }
],
  trainees: [
    {
        "id": "trainee-1787459300939-62ly",
        "code": "A001",
        "fullName": "لين محمد رمضان بخيت",
        "grade": "الصف الرابع الابتدائي",
        "nationalId": "",
        "birthDate": "",
        "gender": "female",
        "phone": "01001500686",
        "parentPhone": "01001500686",
        "parentName": "محمد رمضان بخيت",
        "address": "",
        "branchId": "branch-1",
        "courseId": "course-1787347401956",
        "groupId": "grp-1787350487970",
        "trainerId": "trainer-1787349806643",
        "registrationDate": "2026-08-23",
        "status": "active",
        "feeAmount": 0,
        "discountAmount": 0,
        "netAmount": 0,
        "paidAmount": 0,
        "remainingAmount": 0,
        "notes": "الصف الرابع الابتدائي - إعفاء أبناء الإدارة",
        "totalPoints": 133,
        "ranking": 3,
        "points": 133,
        "courseIds": [
            "course-1787347401956"
        ],
        "isExempt": true,
        "exemptReason": "management_children",
        "siblingIds": [
            "trainee-1787361330810-d1if",
            "trainee-1787361410293-aeko"
        ],
        "siblingNames": [
            "مرام محمد رمضان بخيت",
            "رفيف محمد رمضان بخيت"
        ]
    },
    {
        "id": "trainee-1787361410293-aeko",
        "code": "B001",
        "fullName": "رفيف محمد رمضان بخيت",
        "grade": "الصف الخامس الابتدائي",
        "nationalId": "",
        "birthDate": "",
        "gender": "female",
        "phone": "01005400325",
        "parentPhone": "01001500686",
        "parentName": "محمد رمضان بخيت",
        "address": "",
        "branchId": "branch-1",
        "courseId": "course-1787347462419",
        "groupId": "grp-1787431608023",
        "trainerId": "trainer-1787349806643",
        "registrationDate": "2026-08-22",
        "status": "active",
        "feeAmount": 0,
        "discountAmount": 0,
        "netAmount": 0,
        "paidAmount": 0,
        "remainingAmount": 0,
        "notes": "الصف الخامس الابتدائي - إعفاء أبناء الإدارة",
        "totalPoints": 200,
        "ranking": 2,
        "points": 200,
        "courseIds": [
            "course-1787347462419"
        ],
        "isExempt": true,
        "exemptReason": "management_children",
        "siblingIds": [
            "trainee-1787361330810-d1if",
            "trainee-1787459300939-62ly"
        ],
        "siblingNames": [
            "مرام محمد رمضان بخيت",
            "لين محمد رمضان بخيت"
        ]
    },
    {
        "id": "trainee-1787361330810-d1if",
        "code": "D001",
        "fullName": "مرام محمد رمضان بخيت",
        "grade": "الصف الأول الإعدادي",
        "nationalId": "",
        "birthDate": "",
        "gender": "female",
        "phone": "01001500686",
        "parentPhone": "01001500686",
        "parentName": "محمد رمضان بخيت",
        "address": "",
        "branchId": "branch-1",
        "courseId": "course-1787347569318",
        "groupId": "grp-1787358595611",
        "trainerId": "trainer-1787349806643",
        "registrationDate": "2026-08-22",
        "status": "active",
        "feeAmount": 0,
        "discountAmount": 0,
        "netAmount": 0,
        "paidAmount": 0,
        "remainingAmount": 0,
        "notes": "الصف الأول الإعدادي - إعفاء أبناء الإدارة",
        "totalPoints": 277,
        "ranking": 1,
        "points": 277,
        "courseIds": [
            "course-1787347569318"
        ],
        "isExempt": true,
        "exemptReason": "management_children",
        "siblingIds": [
            "trainee-1787361410293-aeko",
            "trainee-1787459300939-62ly"
        ],
        "siblingNames": [
            "رفيف محمد رمضان بخيت",
            "لين محمد رمضان بخيت"
        ]
    }
],
  courses: [
    {
        "id": "course-1787347401956",
        "code": "CRS-472",
        "name": "ICT4",
        "branchId": "branch-1",
        "hoursCount": 8,
        "lecturesCount": 64,
        "feeAmount": 200,
        "startDate": "",
        "endDate": "",
        "maxTrainees": 20,
        "status": "active",
        "description": "دورة منهج مادة الحاسب الالي للصف الرابع",
        "category": "دورة منهج ICT",
        "billingType": "monthly",
        "trainerSharePercentage": 50,
        "centerSharePercentage": 50
    },
    {
        "id": "course-1787347462419",
        "code": "CRS-695",
        "name": "ICT5",
        "branchId": "branch-1",
        "hoursCount": 8,
        "lecturesCount": 64,
        "feeAmount": 200,
        "startDate": "",
        "endDate": "",
        "maxTrainees": 20,
        "status": "active",
        "description": "دورة منهج الحاسب الالي الصف الخامس",
        "category": "دورة منهج ICT",
        "billingType": "monthly",
        "trainerSharePercentage": 50,
        "centerSharePercentage": 50
    },
    {
        "id": "course-1787347508908",
        "code": "CRS-182",
        "name": "ICT6",
        "branchId": "branch-1",
        "hoursCount": 8,
        "lecturesCount": 64,
        "feeAmount": 200,
        "startDate": "",
        "endDate": "",
        "maxTrainees": 20,
        "status": "active",
        "description": "دورة منهج الحاسب الالي الصف السادس",
        "category": "دورة منهج ICT",
        "billingType": "monthly",
        "trainerSharePercentage": 50,
        "centerSharePercentage": 50
    },
    {
        "id": "course-1787347569318",
        "code": "CRS-892",
        "name": "ICT-P1",
        "branchId": "branch-1",
        "hoursCount": 8,
        "lecturesCount": 64,
        "feeAmount": 200,
        "startDate": "",
        "endDate": "",
        "maxTrainees": 20,
        "status": "active",
        "description": "دورة منهج الحاسب الالي الصف الاول الاعدادي",
        "category": "دورة منهج ICT",
        "billingType": "monthly",
        "trainerSharePercentage": 50,
        "centerSharePercentage": 50
    },
    {
        "id": "crs-1787427719238",
        "code": "CRS-573",
        "name": "ICT-P2",
        "branchId": "branch-1",
        "hoursCount": 8,
        "lecturesCount": 64,
        "feeAmount": 200,
        "startDate": "",
        "endDate": "",
        "maxTrainees": 20,
        "status": "active",
        "description": "دورة منهج الحاسب الالي الصف الثاني الاعدادي",
        "category": "دورة منهج ICT",
        "billingType": "monthly",
        "trainerSharePercentage": 50,
        "centerSharePercentage": 50
    },
    {
        "id": "crs-1787427763144",
        "code": "CRS-644",
        "name": "ICT-P3",
        "branchId": "branch-1",
        "hoursCount": 8,
        "lecturesCount": 64,
        "feeAmount": 200,
        "startDate": "",
        "endDate": "",
        "maxTrainees": 20,
        "status": "active",
        "description": "دورة منهج الحاسب الالي الصف الثالث الاعدادي",
        "category": "دورة منهج ICT",
        "billingType": "monthly",
        "trainerSharePercentage": 50,
        "centerSharePercentage": 50
    },
    {
        "id": "crs-1787427970903",
        "code": "CRS-220",
        "name": "ICT-S1",
        "branchId": "branch-1",
        "hoursCount": 8,
        "lecturesCount": 64,
        "feeAmount": 250,
        "startDate": "",
        "endDate": "",
        "maxTrainees": 20,
        "status": "active",
        "description": "دورة منهج الحاسب الالي الصف الاول الثانوي",
        "category": "دورة منهج ICT",
        "billingType": "monthly",
        "trainerSharePercentage": 50,
        "centerSharePercentage": 50
    },
    {
        "id": "crs-1787428009076",
        "code": "CRS-796",
        "name": "ICT-S2",
        "grade": "الصف الثاني الثانوي",
        "branchId": "branch-1",
        "hoursCount": 8,
        "lecturesCount": 64,
        "feeAmount": 250,
        "startDate": "",
        "endDate": "",
        "maxTrainees": 20,
        "status": "active",
        "description": "منهج البرمجة والذكاء الاصطناعي - الصف الثاني الثانوي بكالوريا لغات (الجزء الأول ٢٠٢٦/٢٠٢٧)",
        "languagesMaterial": "/assets/aistudio/Programming-ArtificialIntelligence-En-EB-part1_f77de121.pdf",
        "category": "دورة منهج ICT",
        "billingType": "monthly",
        "trainerSharePercentage": 50,
        "centerSharePercentage": 50
    },
    {
        "id": "crs-1787428039994",
        "code": "CRS-131",
        "name": "ICT-S3",
        "branchId": "branch-1",
        "hoursCount": 8,
        "lecturesCount": 64,
        "feeAmount": 250,
        "startDate": "",
        "endDate": "",
        "maxTrainees": 20,
        "status": "active",
        "description": "دورة منهج الحاسب الالي الصف الثالث الثانوي",
        "category": "دورة منهج ICT",
        "billingType": "monthly",
        "trainerSharePercentage": 50,
        "centerSharePercentage": 50
    }
],
  programs: [],
  groups: [
    {
        "id": "grp-1787350487970",
        "name": "ICT4 - 1",
        "branchId": "branch-1",
        "courseId": "course-1787347401956",
        "trainerId": "trainer-1787349806643",
        "hallName": "قاعة 1",
        "days": [
            "الاثنين",
            "الخميس"
        ],
        "timeSlot": "04:00 م - 06:00 م",
        "maxStudents": 11,
        "status": "active",
        "roomName": "قاعة 1",
        "scheduleDays": [
            "الاثنين",
            "الخميس"
        ],
        "startTime": "15:00",
        "endTime": "16:00",
        "maxCapacity": 11,
        "startDate": "",
        "endDate": "",
        "whatsappGroupLink": "https://chat.whatsapp.com/LbqSa2quIAt3cvKjOTI5rI",
        "notes": ""
    },
    {
        "id": "grp-1787350488774",
        "name": "ICT4 - 2",
        "branchId": "branch-1",
        "courseId": "course-1787347401956",
        "trainerId": "trainer-1787349806643",
        "hallName": "قاعة 1",
        "days": [
            "الاثنين",
            "الخميس"
        ],
        "timeSlot": "04:00 م - 06:00 م",
        "maxStudents": 11,
        "status": "active",
        "roomName": "قاعة 1",
        "scheduleDays": [
            "الاثنين",
            "الخميس"
        ],
        "startTime": "16:00",
        "endTime": "17:00",
        "maxCapacity": 11,
        "startDate": "2026-09-01",
        "endDate": "",
        "whatsappGroupLink": "https://chat.whatsapp.com/LbqSa2quIAt3cvKjOTI5rI",
        "notes": ""
    },
    {
        "id": "grp-1787351870532",
        "name": "ICT4 - 3",
        "branchId": "branch-1",
        "courseId": "course-1787347401956",
        "trainerId": "trainer-1787349806643",
        "hallName": "قاعة 1",
        "days": [
            "الاثنين",
            "الخميس"
        ],
        "timeSlot": "04:00 م - 06:00 م",
        "maxStudents": 11,
        "status": "active",
        "roomName": "قاعة 1",
        "scheduleDays": [
            "الاثنين",
            "الخميس"
        ],
        "startTime": "18:00",
        "endTime": "19:00",
        "maxCapacity": 11,
        "startDate": "2026-09-01",
        "endDate": "",
        "whatsappGroupLink": "https://chat.whatsapp.com/LbqSa2quIAt3cvKjOTI5rI",
        "notes": ""
    },
    {
        "id": "grp-1787358559234",
        "name": "ICT - p1 - 1",
        "branchId": "branch-1",
        "courseId": "course-1787347569318",
        "trainerId": "trainer-1787349806643",
        "hallName": "قاعة 1",
        "days": [
            "الأحد",
            "الأربعاء"
        ],
        "timeSlot": "04:00 م - 06:00 م",
        "maxStudents": 11,
        "status": "active",
        "roomName": "قاعة 1",
        "scheduleDays": [
            "الأحد",
            "الأربعاء"
        ],
        "startTime": "15:00",
        "endTime": "16:00",
        "maxCapacity": 11,
        "startDate": "2026-08-22",
        "endDate": "",
        "whatsappGroupLink": "https://chat.whatsapp.com/LhAXWwUy35uJaFODxXZfdH",
        "notes": ""
    },
    {
        "id": "grp-1787358595611",
        "name": "ICT - p1 - 2",
        "branchId": "branch-1",
        "courseId": "course-1787347569318",
        "trainerId": "trainer-1787349806643",
        "hallName": "قاعة 1",
        "days": [
            "الأربعاء"
        ],
        "timeSlot": "04:00 م - 06:00 م",
        "maxStudents": 11,
        "status": "active",
        "roomName": "قاعة 1",
        "scheduleDays": [
            "الأربعاء"
        ],
        "startTime": "16:00",
        "endTime": "17:00",
        "maxCapacity": 11,
        "startDate": "2026-09-01",
        "endDate": "",
        "whatsappGroupLink": "https://chat.whatsapp.com/LhAXWwUy35uJaFODxXZfdH",
        "notes": ""
    },
    {
        "id": "grp-1787358828709",
        "name": "ICT - p1 - 3",
        "branchId": "branch-1",
        "courseId": "course-1787347569318",
        "trainerId": "trainer-1787349806643",
        "hallName": "قاعة 1",
        "days": [
            "الاثنين",
            "الخميس"
        ],
        "timeSlot": "04:00 م - 06:00 م",
        "maxStudents": 11,
        "status": "active",
        "roomName": "قاعة 1",
        "scheduleDays": [
            "الاثنين",
            "الخميس"
        ],
        "startTime": "17:00",
        "endTime": "18:00",
        "maxCapacity": 11,
        "startDate": "2026-08-22",
        "endDate": "",
        "whatsappGroupLink": "https://chat.whatsapp.com/LhAXWwUy35uJaFODxXZfdH",
        "notes": ""
    },
    {
        "id": "grp-1787431608023",
        "name": "ICT5 - 1",
        "branchId": "branch-1",
        "courseId": "course-1787347462419",
        "trainerId": "trainer-1787349806643",
        "hallName": "قاعة 1",
        "days": [
            "الاثنين",
            "الخميس"
        ],
        "timeSlot": "04:00 م - 06:00 م",
        "maxStudents": 11,
        "status": "active",
        "roomName": "قاعة 1",
        "scheduleDays": [
            "الاثنين",
            "الخميس"
        ],
        "startTime": "14:00",
        "endTime": "15:00",
        "maxCapacity": 11,
        "startDate": "2026-08-22",
        "endDate": "",
        "whatsappGroupLink": "https://chat.whatsapp.com/FoJVTjwgWDtLNEE4X38Qo3",
        "notes": ""
    },
    {
        "id": "grp-1787431802246",
        "name": "ICT6 - 1",
        "branchId": "branch-1",
        "courseId": "course-1787347508908",
        "trainerId": "trainer-1787349806643",
        "hallName": "قاعة 1",
        "days": [
            "الأحد",
            "الأربعاء"
        ],
        "timeSlot": "04:00 م - 06:00 م",
        "maxStudents": 11,
        "status": "active",
        "roomName": "قاعة 1",
        "scheduleDays": [
            "الأحد",
            "الأربعاء"
        ],
        "startTime": "14:00",
        "endTime": "15:00",
        "maxCapacity": 11,
        "startDate": "2026-09-01",
        "endDate": "",
        "whatsappGroupLink": "https://chat.whatsapp.com/JjcTmBV8vnnKh9nhVTnQD1",
        "notes": ""
    },
    {
        "id": "grp-1787431825818",
        "name": "ICT6 - 2",
        "branchId": "branch-1",
        "courseId": "course-1787347508908",
        "trainerId": "trainer-1787349806643",
        "hallName": "قاعة 1",
        "days": [
            "الأحد",
            "الأربعاء"
        ],
        "timeSlot": "04:00 م - 06:00 م",
        "maxStudents": 11,
        "status": "active",
        "roomName": "قاعة 1",
        "scheduleDays": [
            "الأحد",
            "الأربعاء"
        ],
        "startTime": "17:00",
        "endTime": "18:00",
        "maxCapacity": 11,
        "startDate": "2026-09-01",
        "endDate": "",
        "whatsappGroupLink": "https://chat.whatsapp.com/JjcTmBV8vnnKh9nhVTnQD1",
        "notes": ""
    },
    {
        "id": "grp-1787432103884",
        "name": "ICT4 - B1",
        "branchId": "branch-2",
        "courseId": "course-1787347401956",
        "trainerId": "trainer-1787349806643",
        "hallName": "قاعة 1",
        "days": [
            "السبت",
            "الثلاثاء"
        ],
        "timeSlot": "04:00 م - 06:00 م",
        "maxStudents": 12,
        "status": "active",
        "roomName": "قاعة 1",
        "scheduleDays": [
            "السبت",
            "الثلاثاء"
        ],
        "startTime": "18:00",
        "endTime": "19:00",
        "maxCapacity": 12,
        "startDate": "2026-09-01",
        "endDate": "",
        "whatsappGroupLink": "https://chat.whatsapp.com/LbqSa2quIAt3cvKjOTI5rI",
        "notes": "",
        "feeAmount": 250
    },
    {
        "id": "grp-1787432635686",
        "name": "ICT5 - B1",
        "branchId": "branch-2",
        "courseId": "course-1787347462419",
        "trainerId": "trainer-1787349806643",
        "hallName": "قاعة 1",
        "days": [
            "السبت",
            "الثلاثاء"
        ],
        "timeSlot": "04:00 م - 06:00 م",
        "maxStudents": 12,
        "status": "active",
        "roomName": "قاعة 1",
        "scheduleDays": [
            "السبت",
            "الثلاثاء"
        ],
        "startTime": "15:00",
        "endTime": "16:00",
        "maxCapacity": 12,
        "startDate": "2026-09-01",
        "endDate": "",
        "whatsappGroupLink": "https://chat.whatsapp.com/FoJVTjwgWDtLNEE4X38Qo3",
        "notes": "",
        "feeAmount": 250
    },
    {
        "id": "grp-1787433082510",
        "name": "ICT6 - B1",
        "branchId": "branch-2",
        "courseId": "course-1787347508908",
        "trainerId": "trainer-1787349806643",
        "hallName": "قاعة 1",
        "days": [
            "الثلاثاء"
        ],
        "timeSlot": "04:00 م - 06:00 م",
        "maxStudents": 12,
        "status": "active",
        "roomName": "قاعة 1",
        "scheduleDays": [
            "الثلاثاء"
        ],
        "startTime": "16:00",
        "endTime": "17:00",
        "maxCapacity": 12,
        "startDate": "2026-09-01",
        "endDate": "",
        "whatsappGroupLink": "https://chat.whatsapp.com/JjcTmBV8vnnKh9nhVTnQD1",
        "notes": "",
        "feeAmount": 250
    },
    {
        "id": "grp-1787433160347",
        "name": "ICT - p1 - B1",
        "branchId": "branch-2",
        "courseId": "course-1787347569318",
        "trainerId": "trainer-1787349806643",
        "hallName": "قاعة 1",
        "days": [
            "السبت",
            "الثلاثاء"
        ],
        "timeSlot": "04:00 م - 06:00 م",
        "maxStudents": 12,
        "status": "active",
        "roomName": "قاعة 1",
        "scheduleDays": [
            "السبت",
            "الثلاثاء"
        ],
        "startTime": "17:00",
        "endTime": "18:00",
        "maxCapacity": 12,
        "startDate": "2026-09-01",
        "endDate": "",
        "whatsappGroupLink": "https://chat.whatsapp.com/LhAXWwUy35uJaFODxXZfdH",
        "notes": "",
        "feeAmount": 250
    },
    {
        "id": "grp-1787433234491",
        "name": "ICT - S1 - B1",
        "branchId": "branch-2",
        "courseId": "course-1787347569318",
        "trainerId": "trainer-1787349806643",
        "hallName": "قاعة 1",
        "days": [
            "السبت",
            "الثلاثاء"
        ],
        "timeSlot": "04:00 م - 06:00 م",
        "maxStudents": 12,
        "status": "active",
        "roomName": "قاعة 1",
        "scheduleDays": [
            "السبت",
            "الثلاثاء"
        ],
        "startTime": "14:00",
        "endTime": "15:00",
        "maxCapacity": 12,
        "startDate": "2026-09-01",
        "endDate": "",
        "whatsappGroupLink": "https://chat.whatsapp.com/GTFUoMgvlkQ413pntoZAT9",
        "notes": "",
        "feeAmount": 250
    },
    {
        "id": "grp-1787433327552",
        "name": "ICT - S2 - B1",
        "branchId": "branch-2",
        "courseId": "course-1787347569318",
        "trainerId": "trainer-1787349806643",
        "hallName": "قاعة 1",
        "days": [
            "السبت",
            "الثلاثاء"
        ],
        "timeSlot": "04:00 م - 06:00 م",
        "maxStudents": 12,
        "status": "active",
        "roomName": "قاعة 1",
        "scheduleDays": [
            "السبت",
            "الثلاثاء"
        ],
        "startTime": "19:00",
        "endTime": "20:00",
        "maxCapacity": 12,
        "startDate": "2026-08-22",
        "endDate": "",
        "whatsappGroupLink": "https://chat.whatsapp.com/GTFUoMgvlkQ413pntoZAT9",
        "notes": "",
        "feeAmount": 250
    }
],
  attendance: [
    {
        "id": "att-1787466295224-u89e",
        "date": "2026-08-23",
        "time": "٠٦:٢٤ ص",
        "branchId": "branch-1",
        "groupId": "grp-1787350487970",
        "courseId": "course-1787347401956",
        "traineeId": "trainee-1787459300939-62ly",
        "status": "present",
        "notes": "تسجيل حضور تلقائي من جهاز المعمل (جهاز PC-83 - IP: ais-dev-7wkppak7c63am6ebvulppu-481160813332.europe-west2.run.app)"
    },
    {
        "id": "att-1787464456274-6gb2",
        "date": "2026-08-23",
        "time": "٠٥:٥٤ ص",
        "branchId": "branch-1",
        "groupId": "grp-1787358595611",
        "courseId": "course-1787347569318",
        "traineeId": "trainee-1787361330810-d1if",
        "status": "present",
        "notes": "تسجيل حضور تلقائي من جهاز المعمل (جهاز PC-83 - IP: ais-dev-7wkppak7c63am6ebvulppu-481160813332.europe-west2.run.app)"
    }
],
  payments: [],
  expenses: [],
  trainerSettlements: [],
  pointRules: defaultPointRules,
  pointTransactions: [
    {
        "id": "pt-1787466295224",
        "traineeId": "trainee-1787459300939-62ly",
        "groupId": "grp-1787350487970",
        "branchId": "branch-1",
        "points": 10,
        "reason": "حضور المحاضرة عبر جهاز المعمل (جهاز PC-83)",
        "ruleId": "rule-1",
        "addedByUserId": "system",
        "addedByUserName": "النظام الآلي للمعمل",
        "createdAt": "2026-08-23T06:24:55.224Z"
    },
    {
        "id": "pt-reinf-1787465508933-s3j0",
        "traineeId": "trainee-1787361330810-d1if",
        "groupId": "grp-1787358595611",
        "branchId": "branch-1",
        "points": 16,
        "reason": "[تعزيز وتحفيز مباشر]: مشاركة وتعاون متميز! - دعم ومساعدة الزملاء في حل التحديات البرمجية!",
        "addedByUserId": "trainer",
        "addedByUserName": "المدرب",
        "createdAt": "2026-08-23T06:11:48.933Z"
    },
    {
        "id": "pt-1787464456275",
        "traineeId": "trainee-1787361330810-d1if",
        "groupId": "grp-1787358595611",
        "branchId": "branch-1",
        "points": 10,
        "reason": "حضور المحاضرة عبر جهاز المعمل (جهاز PC-83)",
        "ruleId": "rule-1",
        "addedByUserId": "system",
        "addedByUserName": "النظام الآلي للمعمل",
        "createdAt": "2026-08-23T05:54:16.275Z"
    },
    {
        "id": "pt-1787459955413-444o",
        "traineeId": "trainee-1787361410293-aeko",
        "groupId": "grp-1787431608023",
        "branchId": "branch-1",
        "points": 100,
        "reason": "مشاركة ممتازة وتسليم المشروع العملي",
        "addedByUserId": "admin",
        "addedByUserName": "مسؤول النقاط",
        "createdAt": "2026-08-23T04:39:15.413Z"
    },
    {
        "id": "pt-1787459946569-3pse",
        "traineeId": "trainee-1787459300939-62ly",
        "groupId": "grp-1787350487970",
        "branchId": "branch-1",
        "points": 100,
        "reason": "مشاركة ممتازة وتسليم المشروع العملي",
        "addedByUserId": "admin",
        "addedByUserName": "مسؤول النقاط",
        "createdAt": "2026-08-23T04:39:06.569Z"
    },
    {
        "id": "pt-1787459938649-2nop",
        "traineeId": "trainee-1787459300939-62ly",
        "groupId": "grp-1787350487970",
        "branchId": "branch-1",
        "points": 23,
        "reason": "مشاركة ممتازة وتسليم المشروع العملي",
        "addedByUserId": "admin",
        "addedByUserName": "مسؤول النقاط",
        "createdAt": "2026-08-23T04:38:58.649Z"
    },
    {
        "id": "pt-1787430858701-5izp",
        "traineeId": "trainee-1787361330810-d1if",
        "groupId": "grp-1787358595611",
        "branchId": "branch-1",
        "points": 100,
        "reason": "إنجاز أسطوري وجائزة التميز الكبرى",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T20:34:18.701Z"
    },
    {
        "id": "pt-reinf-1787362796188-3kij",
        "traineeId": "trainee-1787361330810-d1if",
        "groupId": "grp-1787358595611",
        "branchId": "branch-1",
        "points": 51,
        "reason": "[تعزيز وتحفيز مباشر]: تحية وتشجيع لجميع متدربي القاعة! 🚀 - تفاعل ممتاز وجهد جماعي رائع في هذا التمرين التدريبي!",
        "addedByUserId": "trainer",
        "addedByUserName": "المدرب",
        "createdAt": "2026-08-22T01:39:56.188Z"
    },
    {
        "id": "pt-1787362695962-fjl7",
        "traineeId": "trainee-1787361410293-aeko",
        "groupId": "grp-1787358559234",
        "branchId": "branch-1",
        "points": 15,
        "reason": "إجابة صحيحة في الجلسة التفاعلية",
        "addedByUserId": "admin",
        "addedByUserName": "مسؤول النقاط",
        "createdAt": "2026-08-22T01:38:15.962Z"
    },
    {
        "id": "pt-1787362526303-m12r",
        "traineeId": "trainee-1787361410293-aeko",
        "groupId": "grp-1787358559234",
        "branchId": "branch-1",
        "points": 10,
        "reason": "مشاركة ممتازة وتسليم المشروع العملي",
        "addedByUserId": "admin",
        "addedByUserName": "مسؤول النقاط",
        "createdAt": "2026-08-22T01:35:26.303Z"
    },
    {
        "id": "pt-1787362380117-64xv",
        "traineeId": "trainee-1787361410293-aeko",
        "groupId": "grp-1787358559234",
        "branchId": "branch-1",
        "points": 15,
        "reason": "إجابة صحيحة في الجلسة التفاعلية",
        "addedByUserId": "admin",
        "addedByUserName": "مسؤول النقاط",
        "createdAt": "2026-08-22T01:33:00.117Z"
    },
    {
        "id": "pt-1787362271687",
        "traineeId": "trainee-1787361410293-aeko",
        "groupId": "grp-1787358559234",
        "branchId": "branch-1",
        "points": 10,
        "reason": "حضور المحاضرة عبر جهاز المعمل (جهاز PC-71)",
        "ruleId": "rule-1",
        "addedByUserId": "system",
        "addedByUserName": "النظام الآلي للمعمل",
        "createdAt": "2026-08-22T01:31:11.687Z"
    },
    {
        "id": "pt-reinf-1787362006056-suqi",
        "traineeId": "trainee-1787361330810-d1if",
        "groupId": "grp-1787358595611",
        "branchId": "branch-1",
        "points": 51,
        "reason": "[تعزيز وتحفيز مباشر]: تحية وتشجيع لجميع متدربي القاعة! 🚀 - تفاعل ممتاز وجهد جماعي رائع في هذا التمرين التدريبي!",
        "addedByUserId": "trainer",
        "addedByUserName": "المدرب",
        "createdAt": "2026-08-22T01:26:46.056Z"
    },
    {
        "id": "pt-1787361922519",
        "traineeId": "trainee-1787361330810-d1if",
        "groupId": "grp-1787358595611",
        "branchId": "branch-1",
        "points": 10,
        "reason": "حضور المحاضرة عبر جهاز المعمل (جهاز PC-71)",
        "ruleId": "rule-1",
        "addedByUserId": "system",
        "addedByUserName": "النظام الآلي للمعمل",
        "createdAt": "2026-08-22T01:25:22.519Z"
    },
    {
        "id": "pt-1787361433577-8oxr",
        "traineeId": "trainee-1787361410293-aeko",
        "groupId": "grp-1787358559234",
        "branchId": "branch-1",
        "points": 30,
        "reason": "إجابة نموذجية وسرعة بديهة",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T01:17:13.577Z"
    },
    {
        "id": "pt-1787361426705-x0vc",
        "traineeId": "trainee-1787361330810-d1if",
        "groupId": "grp-1787358595611",
        "branchId": "branch-1",
        "points": 30,
        "reason": "إجابة نموذجية وسرعة بديهة",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T01:17:06.705Z"
    },
    {
        "id": "pt-1787360877177",
        "traineeId": "trainee-1787352042655-o2znr",
        "branchId": "branch-1",
        "points": 10,
        "reason": "حضور المحاضرة عبر جهاز المعمل (جهاز PC-71)",
        "ruleId": "rule-1",
        "addedByUserId": "system",
        "addedByUserName": "النظام الآلي للمعمل",
        "createdAt": "2026-08-22T01:07:57.177Z"
    },
    {
        "id": "pt-1787359878296",
        "traineeId": "trainee-1787352042655-bkzr9",
        "groupId": "grp-1787358559234",
        "branchId": "branch-1",
        "points": 10,
        "reason": "حضور المحاضرة عبر جهاز المعمل (جهاز PC-71)",
        "ruleId": "rule-1",
        "addedByUserId": "system",
        "addedByUserName": "النظام الآلي للمعمل",
        "createdAt": "2026-08-22T00:51:18.296Z"
    },
    {
        "id": "pt-1787359713319",
        "traineeId": "trainee-1787352042654-aj70e",
        "groupId": "",
        "branchId": "branch-1",
        "points": 10,
        "reason": "حضور المحاضرة عبر جهاز المعمل (جهاز PC-71)",
        "ruleId": "rule-1",
        "addedByUserId": "system",
        "addedByUserName": "النظام الآلي للمعمل",
        "createdAt": "2026-08-22T00:48:33.319Z"
    },
    {
        "id": "pt-1787356997939-907a",
        "traineeId": "trainee-1787352054266-40z66",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.939Z"
    },
    {
        "id": "pt-1787356997939-59aa",
        "traineeId": "trainee-1787352054266-s4ys4",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.939Z"
    },
    {
        "id": "pt-1787356997939-ubxr",
        "traineeId": "trainee-1787352054266-jijye",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.939Z"
    },
    {
        "id": "pt-1787356997939-pk4l",
        "traineeId": "trainee-1787352054266-1fxlt",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.939Z"
    },
    {
        "id": "pt-1787356997939-5mia",
        "traineeId": "trainee-1787352054266-te1p2",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.939Z"
    },
    {
        "id": "pt-1787356997939-fua0",
        "traineeId": "trainee-1787352054266-ab5pp",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.939Z"
    },
    {
        "id": "pt-1787356997939-r3p6",
        "traineeId": "trainee-1787352054266-whiuc",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.939Z"
    },
    {
        "id": "pt-1787356997939-z7py",
        "traineeId": "trainee-1787352054265-b1r9p",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.939Z"
    },
    {
        "id": "pt-1787356997939-jin9",
        "traineeId": "trainee-1787352054265-mvg2v",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.939Z"
    },
    {
        "id": "pt-1787356997939-k78n",
        "traineeId": "trainee-1787352054265-e68mx",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.939Z"
    },
    {
        "id": "pt-1787356997939-r8hk",
        "traineeId": "trainee-1787352054265-tnqmk",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.939Z"
    },
    {
        "id": "pt-1787356997939-6tg2",
        "traineeId": "trainee-1787352054265-89sik",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.939Z"
    },
    {
        "id": "pt-1787356997939-mehg",
        "traineeId": "trainee-1787352054265-s3igz",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.939Z"
    },
    {
        "id": "pt-1787356997939-v46t",
        "traineeId": "trainee-1787352054265-jd4tp",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.939Z"
    },
    {
        "id": "pt-1787356997939-7ffv",
        "traineeId": "trainee-1787352054265-hx8no",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.939Z"
    },
    {
        "id": "pt-1787356997939-a2vo",
        "traineeId": "trainee-1787352054265-i39ds",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.939Z"
    },
    {
        "id": "pt-1787356997939-p4jl",
        "traineeId": "trainee-1787352054265-h6wwj",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.939Z"
    },
    {
        "id": "pt-1787356997939-b4g6",
        "traineeId": "trainee-1787352054265-x6x9f",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.939Z"
    },
    {
        "id": "pt-1787356997939-rfh1",
        "traineeId": "trainee-1787352054264-rv552",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.939Z"
    },
    {
        "id": "pt-1787356997939-4wwh",
        "traineeId": "trainee-1787352054264-zxwq0",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.939Z"
    },
    {
        "id": "pt-1787356997939-1jqb",
        "traineeId": "trainee-1787352054264-kl9ca",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.939Z"
    },
    {
        "id": "pt-1787356997938-qyyb",
        "traineeId": "trainee-1787352054264-0vyqu",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.939Z"
    },
    {
        "id": "pt-1787356997938-e6it",
        "traineeId": "trainee-1787352054264-b4aee",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-vyhk",
        "traineeId": "trainee-1787352054264-xkezz",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-khrh",
        "traineeId": "trainee-1787352054263-tuyfw",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-2n68",
        "traineeId": "trainee-1787352054263-81qro",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-f7v9",
        "traineeId": "trainee-1787352054263-wuwwn",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-lkua",
        "traineeId": "trainee-1787352054263-e6srh",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-qbe5",
        "traineeId": "trainee-1787352054263-d4hmz",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-tz9l",
        "traineeId": "trainee-1787352054263-2wlgz",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-leow",
        "traineeId": "trainee-1787352054263-zrex8",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-i5ym",
        "traineeId": "trainee-1787352054262-fehxv",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-rhmr",
        "traineeId": "trainee-1787352054262-hvrlu",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-lvks",
        "traineeId": "trainee-1787352042663-wgwj3",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-z072",
        "traineeId": "trainee-1787352042663-jye60",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-g4qj",
        "traineeId": "trainee-1787352042663-lrb0e",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-ik96",
        "traineeId": "trainee-1787352042662-kh71r",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-cqb3",
        "traineeId": "trainee-1787352042662-58hi5",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-216e",
        "traineeId": "trainee-1787352042662-b5noo",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-k6tj",
        "traineeId": "trainee-1787352042662-avarj",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-mjlw",
        "traineeId": "trainee-1787352042662-t70xe",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-07j9",
        "traineeId": "trainee-1787352042662-b9go0",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-q89t",
        "traineeId": "trainee-1787352042662-z17c5",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-0cjj",
        "traineeId": "trainee-1787352042662-3tq3x",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-gme9",
        "traineeId": "trainee-1787352042661-yss51",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-i9yq",
        "traineeId": "trainee-1787352042661-vllz8",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-0cc2",
        "traineeId": "trainee-1787352042661-2h51r",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-n4r6",
        "traineeId": "trainee-1787352042661-4ky49",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-g88v",
        "traineeId": "trainee-1787352042661-gatx4",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-yr8d",
        "traineeId": "trainee-1787352042661-kwgj5",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-fd0x",
        "traineeId": "trainee-1787352042661-bn13o",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-v49t",
        "traineeId": "trainee-1787352042661-lazq8",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-985m",
        "traineeId": "trainee-1787352042661-5wiuu",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-9s5r",
        "traineeId": "trainee-1787352042660-83zkl",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-lciy",
        "traineeId": "trainee-1787352042660-3jdfj",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-s8uv",
        "traineeId": "trainee-1787352042660-rc13v",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-se6g",
        "traineeId": "trainee-1787352042660-3pzc7",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-5rl3",
        "traineeId": "trainee-1787352042660-oq0mk",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-4zwj",
        "traineeId": "trainee-1787352042660-fg0l2",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-xc39",
        "traineeId": "trainee-1787352042660-tm3jn",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-fon5",
        "traineeId": "trainee-1787352042660-55ejb",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-00pc",
        "traineeId": "trainee-1787352042660-fvl4h",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-0d04",
        "traineeId": "trainee-1787352042660-rhqwa",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-s81f",
        "traineeId": "trainee-1787352042660-9dlhd",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-s2ix",
        "traineeId": "trainee-1787352042659-ar42s",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-o6wx",
        "traineeId": "trainee-1787352042659-gqgsy",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-nz5m",
        "traineeId": "trainee-1787352042659-jh7kz",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-angs",
        "traineeId": "trainee-1787352042659-e04f9",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-9tib",
        "traineeId": "trainee-1787352042659-vjfom",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-yyio",
        "traineeId": "trainee-1787352042659-evsvu",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-47rb",
        "traineeId": "trainee-1787352042659-30u4t",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-zkpq",
        "traineeId": "trainee-1787352042659-6w8y1",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-ajmv",
        "traineeId": "trainee-1787352042659-iulgm",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-ux8q",
        "traineeId": "trainee-1787352042658-h207g",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-tndb",
        "traineeId": "trainee-1787352042658-ftf8i",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-9pqe",
        "traineeId": "trainee-1787352042658-sthr3",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-q0rl",
        "traineeId": "trainee-1787352042658-ch8fv",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-zt8u",
        "traineeId": "trainee-1787352042658-ghc76",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-89ri",
        "traineeId": "trainee-1787352042658-1n9q9",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-weog",
        "traineeId": "trainee-1787352042657-1a5h3",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-2e73",
        "traineeId": "trainee-1787352042657-2qd5a",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-4dp6",
        "traineeId": "trainee-1787352042657-8fcyh",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-hvnv",
        "traineeId": "trainee-1787352042657-q46jv",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-125j",
        "traineeId": "trainee-1787352042656-rv47j",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-bv2g",
        "traineeId": "trainee-1787352042656-jn14r",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-kag7",
        "traineeId": "trainee-1787352042656-gud54",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-i9tu",
        "traineeId": "trainee-1787352042656-l3txa",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-fs6o",
        "traineeId": "trainee-1787352042655-3lihh",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-1s9h",
        "traineeId": "trainee-1787352042655-o2znr",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-ft81",
        "traineeId": "trainee-1787352042655-bkzr9",
        "groupId": "",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-vzcx",
        "traineeId": "trainee-1787352042654-pluyz",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-ll3o",
        "traineeId": "trainee-1787352042654-aj70e",
        "groupId": "",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-1787356997938-4g1k",
        "traineeId": "trainee-1787347185722-0aw8",
        "groupId": "",
        "branchId": "branch-1",
        "points": 30,
        "reason": "سلوك راقٍ ومساعدة الزملاء",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-22T00:03:17.938Z"
    },
    {
        "id": "pt-reinf-1787356402355-8ix9",
        "traineeId": "trainee-1787347185722-0aw8",
        "groupId": "",
        "branchId": "branch-1",
        "points": 6,
        "reason": "[تعزيز وتحفيز مباشر]: تقدير وتميز للمتدرب (جهاز PC-71) 🌟 - إجابة متقنة وتطبيق عملي متميز خلال التمرين!",
        "addedByUserId": "trainer",
        "addedByUserName": "المدرب",
        "createdAt": "2026-08-21T23:53:22.355Z"
    },
    {
        "id": "pt-reinf-1787356276902-zudl",
        "traineeId": "trainee-1787347185722-0aw8",
        "groupId": "",
        "branchId": "branch-1",
        "points": 21,
        "reason": "[تعزيز وتحفيز مباشر]: إجابة نموذجية وإبداع برمجي! - طريقة تفكير وحل استثنائي يستحق الإشادة!",
        "addedByUserId": "trainer",
        "addedByUserName": "المدرب",
        "createdAt": "2026-08-21T23:51:16.902Z"
    },
    {
        "id": "pt-1787356160111-dw3h",
        "traineeId": "trainee-1787352042654-pluyz",
        "branchId": "branch-1",
        "points": 50,
        "reason": "تفوق واختبار متميز 🌟",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-21T23:49:20.111Z"
    },
    {
        "id": "pt-1787356156650-h18e",
        "traineeId": "trainee-1787352042654-aj70e",
        "groupId": "",
        "branchId": "branch-1",
        "points": 50,
        "reason": "تفوق واختبار متميز 🌟",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-21T23:49:16.650Z"
    },
    {
        "id": "pt-1787355883695-uifc",
        "traineeId": "trainee-1787347185722-0aw8",
        "groupId": "",
        "branchId": "branch-1",
        "points": 30,
        "reason": "إجابة نموذجية وسرعة بديهة",
        "addedByUserId": "user-admin",
        "addedByUserName": "مدير عام النظام",
        "createdAt": "2026-08-21T23:44:43.695Z"
    },
    {
        "id": "pt-1787352904987",
        "traineeId": "trainee-1787347185722-0aw8",
        "branchId": "branch-1",
        "points": 10,
        "reason": "حضور المحاضرة عبر جهاز المعمل (جهاز PC-71)",
        "ruleId": "rule-1",
        "addedByUserId": "system",
        "addedByUserName": "النظام الآلي للمعمل",
        "createdAt": "2026-08-21T22:55:04.987Z"
    },
    {
        "id": "pt-1787352484632-vnjm",
        "traineeId": "trainee-1787352042654-aj70e",
        "groupId": "",
        "branchId": "branch-1",
        "points": 15,
        "reason": "مشاركة ممتازة وتسليم المشروع العملي",
        "addedByUserId": "admin",
        "addedByUserName": "مسؤول النقاط",
        "createdAt": "2026-08-21T22:48:04.632Z"
    },
    {
        "id": "pt-1787352471508-uvf6",
        "traineeId": "trainee-1787352042654-aj70e",
        "groupId": "",
        "branchId": "branch-1",
        "points": 10,
        "reason": "مشاركة ممتازة وتسليم المشروع العملي",
        "addedByUserId": "admin",
        "addedByUserName": "مسؤول النقاط",
        "createdAt": "2026-08-21T22:47:51.508Z"
    },
    {
        "id": "pt-1787350954168-igdw",
        "traineeId": "trainee-1787347185722-0aw8",
        "branchId": "branch-1",
        "points": 10,
        "reason": "مشاركة ممتازة وتسليم المشروع العملي",
        "addedByUserId": "admin",
        "addedByUserName": "مسؤول النقاط",
        "createdAt": "2026-08-21T22:22:34.168Z"
    },
    {
        "id": "pt-1787349991130-8r97",
        "traineeId": "trainee-1787347185722-0aw8",
        "branchId": "branch-1",
        "points": 15,
        "reason": "مشاركة ممتازة وتسليم المشروع العملي",
        "addedByUserId": "admin",
        "addedByUserName": "مسؤول النقاط",
        "createdAt": "2026-08-21T22:06:31.130Z"
    },
    {
        "id": "pt-1787349976876-o45n",
        "traineeId": "trainee-1787347185722-0aw8",
        "branchId": "branch-1",
        "points": 10,
        "reason": "مشاركة ممتازة وتسليم المشروع العملي",
        "addedByUserId": "admin",
        "addedByUserName": "مسؤول النقاط",
        "createdAt": "2026-08-21T22:06:16.876Z"
    },
    {
        "id": "pt-1787446474044",
        "traineeId": "trainee-1787361330810-d1if",
        "groupId": "grp-1787358595611",
        "branchId": "branch-1",
        "points": 55,
        "reason": "تسليم واجب: واجب تطبيق الدرس العملي والمشروع الرئيسي (تقييم ذكي: 100%)",
        "ruleId": "rule-3",
        "addedByUserId": "ai-engine",
        "addedByUserName": "نظام تصحيح الذكاء الاصطناعي",
        "createdAt": "2026-08-23T00:54:34.044Z"
    },
    {
        "id": "pt-1787451229685-5xl3",
        "traineeId": "trainee-1787361410293-aeko",
        "groupId": "grp-1787431608023",
        "branchId": "branch-1",
        "points": 20,
        "reason": "⭐ مكافأة إتقان (واجب تطبيق الدرس - الكتاب المدرسي): درجة 90/100 (90%)",
        "addedByUserId": "ai-scanner",
        "addedByUserName": "مصحح الذكاء الاصطناعي",
        "createdAt": "2026-08-23T02:13:49.685Z"
    }
],
  exams: [
    {
        "id": "exam-1787446743699",
        "title": "امتحان مادة تكنولوجيا المعلومات والاتصالات - الصف الخامس الابتدائي - الفصل الدراسي الأول",
        "branchId": "branch-1",
        "courseId": "course-1787347401956",
        "examDate": "2026-08-23",
        "totalMarks": 100,
        "passingMarks": 50,
        "durationMinutes": 90,
        "status": "scheduled",
        "instructions": "اختبار شامل لمادة تكنولوجيا المعلومات والاتصالات للصف الخامس الابتدائي، يغطي المفاهيم الأساسية لشبكات الإنترنت والإنترانت، مكونات الحاسوب ووحدات القياس، حماية حقوق النشر، التمييز بين الحقائق والآراء، استخدام برامج Microsoft Office، ومفاهيم الأمان الرقمي والتوصيل."
    },
    {
        "id": "hw-scan-1787451229685",
        "title": "واجب تطبيق الدرس - الكتاب المدرسي",
        "courseId": "course-1787347401956",
        "groupId": "grp-1787431608023",
        "branchId": "branch-1",
        "examDate": "2026-08-23",
        "totalMarks": 100,
        "passingMarks": 60,
        "durationMinutes": 30,
        "status": "completed",
        "instructions": "تصحيح ورقي آلي عبر الماسح الذكي وكود المتدرب"
    },
    {
        "id": "exam-1787463526231",
        "title": "الاختبار القبلي للدورة",
        "branchId": "branch-1",
        "courseId": "course-1787347401956",
        "examDate": "2026-08-23",
        "totalMarks": 100,
        "durationMinutes": 60,
        "status": "scheduled",
        "instructions": "يرجى الإجابة عن جميع الأسئلة والالتزام بالوقت المحدد."
    }
],
  questions: [
    {
      "id": "q-pre-ict4-01",
      "examId": "exam-1787463526231",
      "questionType": "mcq",
      "questionText": "يستخدم علماء الآثار جهاز ............ للبحث عن المعادن والأجسام المعدنية المدفونة تحت الأرض.",
      "options": [
        "مقياس المغناطيسية (Magnetometer)",
        "نظام تحديد المواقع العالمي (GPS)",
        "الرادار المخترق للأرض (GPR)",
        "الطابعة ثلاثية الأبعاد"
      ],
      "correctAnswer": "مقياس المغناطيسية (Magnetometer)",
      "explanation": "مقياس المغناطيسية يقيس المجال المغناطيسي ويكشف عن المعادن المدفونة في الأرض.",
      "marks": 10
    },
    {
      "id": "q-pre-ict4-02",
      "examId": "exam-1787463526231",
      "questionType": "mcq",
      "questionText": "تعتبر ............ هي بمثابة العقل المتحكم في جهاز الكمبيوتر وتقوم بمعالجة كافة البيانات والتعليمات.",
      "options": [
        "وحدة المعالجة المركزية (CPU)",
        "لوحة المفاتيح (Keyboard)",
        "الشاشة (Monitor)",
        "السماعات (Speakers)"
      ],
      "correctAnswer": "وحدة المعالجة المركزية (CPU)",
      "explanation": "وحدة المعالجة المركزية CPU هي العقل المدبر للحاسوب لمعالجة البيانات والعمليات.",
      "marks": 10
    },
    {
      "id": "q-pre-ict4-03",
      "examId": "exam-1787463526231",
      "questionType": "mcq",
      "questionText": "نظام تحديد المواقع العالمي (GPS) يعتمد على الاتصال المباشر بـ ............ لتحديد الأماكن بدقة فائقة.",
      "options": [
        "الأقمار الصناعية (Satellites)",
        "جهاز الراوتر المنزلي",
        "أبراج الكهرباء",
        "الماسح الضوئي"
      ],
      "correctAnswer": "الأقمار الصناعية (Satellites)",
      "explanation": "يعتمد GPS على شبكة من الأقمار الصناعية حول الأرض لتحديد الإحداثيات.",
      "marks": 10
    },
    {
      "id": "q-pre-ict4-04",
      "examId": "exam-1787463526231",
      "questionType": "mcq",
      "questionText": "أي من البرامج التالية يُستخدم في إعداد وتقديم العروض التقديمية وتصميم الشرائح والمؤثرات البصرية؟",
      "options": [
        "Microsoft PowerPoint",
        "Microsoft Excel",
        "آلة حاسبة Calculator",
        "مفكرة النصوص Notepad"
      ],
      "correctAnswer": "Microsoft PowerPoint",
      "explanation": "برنامج الباوربوينت مخصص لإعداد العروض التقديمية والشرائح التفاعلية.",
      "marks": 10
    },
    {
      "id": "q-pre-ict4-05",
      "examId": "exam-1787463526231",
      "questionType": "mcq",
      "questionText": "أي من الأجهزة التالية يُعتبر من أجهزة الإخراج (Output Unit) في الكمبيوتر؟",
      "options": [
        "مكبرات الصوت (Speakers)",
        "الفأرة (Mouse)",
        "لوحة المفاتيح (Keyboard)",
        "الماسح الضوئي (Scanner)"
      ],
      "correctAnswer": "مكبرات الصوت (Speakers)",
      "explanation": "السماعات تخرج الصوت للمستخدم بينما الفأرة والميكروفون أجهزة إدخال.",
      "marks": 10
    },
    {
      "id": "q-pre-ict4-06",
      "examId": "exam-1787463526231",
      "questionType": "true_false",
      "questionText": "تتكون كلمة المرور القوية والآمنة من 8 خانات على الأقل وتجمع بين حروف وأرقام ورموز خاصة.",
      "options": [
        "صح",
        "خطأ"
      ],
      "correctAnswer": "صح",
      "explanation": "كلمات المرور المعقدة تحمي الحسابات من الاختراق وسرقة البيانات الشخصية.",
      "marks": 10
    },
    {
      "id": "q-pre-ict4-07",
      "examId": "exam-1787463526231",
      "questionType": "true_false",
      "questionText": "التنمر عبر الإنترنت (Cyberbullying) ونشر الشائعات سلوك مقبول ومسموح به في شبكات التواصل.",
      "options": [
        "صح",
        "خطأ"
      ],
      "correctAnswer": "خطأ",
      "explanation": "التنمر الإلكتروني سلوك ضار وغير قانوني يجب الإبلاغ عنه وتجنبه تماماً.",
      "marks": 10
    },
    {
      "id": "q-pre-ict4-08",
      "examId": "exam-1787463526231",
      "questionType": "true_false",
      "questionText": "عند مواجهة تجمد الشاشة أو عدم استجابة أحد البرامج، يمكن استخدام اختصار (Ctrl + Alt + Delete).",
      "options": [
        "صح",
        "خطأ"
      ],
      "correctAnswer": "صح",
      "explanation": "يفتح هذا الاختصار مدير المهام Task Manager لإنهاء البرامج العالقة وإعادة التنشيط.",
      "marks": 10
    },
    {
      "id": "q-pre-ict4-09",
      "examId": "exam-1787463526231",
      "questionType": "mcq",
      "questionText": "للبحث بدقة عن جملة محددة بالنص في محركات البحث مثل Google، نضع الجملة بين: ............ ",
      "options": [
        "علامتي تنصيص \" \"",
        "أقواس مربعة [ ]",
        "علامة النجمة * *",
        "إشارة الجمع +"
      ],
      "correctAnswer": "علامتي تنصيص \" \"",
      "explanation": "علامتا التنصيص تحصر محرك البحث في إيجاد التطابق التام للجملة المكتوبة.",
      "marks": 10
    },
    {
      "id": "q-pre-ict4-10",
      "examId": "exam-1787463526231",
      "questionType": "true_false",
      "questionText": "يجب استئذان صاحب المنشور أو الصورة وتوثيق المصدر قبل استخدامها تقديراً لحقوق الملكية الفكرية.",
      "options": [
        "صح",
        "خطأ"
      ],
      "correctAnswer": "صح",
      "explanation": "احترام حقوق الملكية الفكرية وقوانين النشر واجب أخلاقي وقانوني في العالم الرقمي.",
      "marks": 10
    },
    {
        "id": "q-1787446743699-0-m40",
        "examId": "exam-1787446743699",
        "questionType": "mcq",
        "questionText": "يتم استخدام حرف ........ داخل دائرة وهو الرمز الدولي لحماية حقوق النشر.",
        "options": [
            "A",
            "B",
            "C",
            "D"
        ],
        "correctAnswer": "C",
        "marks": 5
    },
    {
        "id": "q-1787446743699-1-0ij",
        "examId": "exam-1787446743699",
        "questionType": "mcq",
        "questionText": "..... هي بوابة تستخدم لتوصيل جهاز الكمبيوتر بالإنترنت.",
        "options": [
            "word",
            "الراوتر",
            "بنك المعرفة المصري",
            "لوحة المفاتيح"
        ],
        "correctAnswer": "الراوتر",
        "marks": 5
    },
    {
        "id": "q-1787446743699-2-rg3",
        "examId": "exam-1787446743699",
        "questionType": "mcq",
        "questionText": "........ وحدة قياس لعدد الدورات التي تنفذها وحدة المعالجة المركزية في الثانية.",
        "options": [
            "ميجابايت في الثانية",
            "جيجا هرتز",
            "بايت",
            "كيلوبايت"
        ],
        "correctAnswer": "جيجا هرتز",
        "marks": 5
    },
    {
        "id": "q-1787446743699-3-van",
        "examId": "exam-1787446743699",
        "questionType": "mcq",
        "questionText": "لحل مشكلة بطء التحميل.............",
        "options": [
            "أعد تشغيل الكمبيوتر والراوتر",
            "حذف برنامج word",
            "تحديث النظام",
            "إيقاف تشغيل الشاشة"
        ],
        "correctAnswer": "أعد تشغيل الكمبيوتر والراوتر",
        "marks": 5
    },
    {
        "id": "q-1787446743699-4-v64",
        "examId": "exam-1787446743699",
        "questionType": "mcq",
        "questionText": "يستخدم ............. لمشاركة المعلومات عبر شبكة مغلقة، وهو أكثر أماناً.",
        "options": [
            "الإنترنت",
            "الإنترانت",
            "الويب",
            "وسائل التواصل الاجتماعي"
        ],
        "correctAnswer": "الإنترانت",
        "marks": 5
    },
    {
        "id": "q-1787446743699-5-ppk",
        "examId": "exam-1787446743699",
        "questionType": "true_false",
        "questionText": "WWW هو اختصار لـ world wide web.",
        "options": [
            "صح",
            "خطأ"
        ],
        "correctAnswer": "صح",
        "marks": 5
    },
    {
        "id": "q-1787446743699-6-pyf",
        "examId": "exam-1787446743699",
        "questionType": "true_false",
        "questionText": "مواقع التسوق المزيفة ترسل لك العناصر الصحيحة التي قمت بشرائها.",
        "options": [
            "صح",
            "خطأ"
        ],
        "correctAnswer": "خطأ",
        "marks": 5
    },
    {
        "id": "q-1787446743699-7-22x",
        "examId": "exam-1787446743699",
        "questionType": "true_false",
        "questionText": "واحدة من المشكلات الشائعة التي تواجهها عند استخدام الكمبيوتر والإنترنت هي بطء التحميل.",
        "options": [
            "صح",
            "خطأ"
        ],
        "correctAnswer": "صح",
        "marks": 5
    },
    {
        "id": "q-1787446743699-8-xpd",
        "examId": "exam-1787446743699",
        "questionType": "true_false",
        "questionText": "يمكننا ترتيب المعلومات أبجدياً في برنامج Excel باستخدام خاصية Sort.",
        "options": [
            "صح",
            "خطأ"
        ],
        "correctAnswer": "صح",
        "marks": 5
    },
    {
        "id": "q-1787446743699-9-n8l",
        "examId": "exam-1787446743699",
        "questionType": "true_false",
        "questionText": "مواقع الجوائز والمكافآت تقدم عروضاً مالية كبيرة وجوائز غير حقيقية.",
        "options": [
            "صح",
            "خطأ"
        ],
        "correctAnswer": "صح",
        "marks": 5
    },
    {
        "id": "q-1787446743699-10-7gz",
        "examId": "exam-1787446743699",
        "questionType": "short_answer",
        "questionText": "البايت هو وحدة قياس مساحة ............ بجهاز الكمبيوتر.",
        "options": [],
        "correctAnswer": "التخزين",
        "marks": 5
    },
    {
        "id": "q-1787446743699-11-8lm",
        "examId": "exam-1787446743699",
        "questionType": "short_answer",
        "questionText": "يستخدم برنامج ................ لكتابة التقارير.",
        "options": [],
        "correctAnswer": "Word",
        "marks": 5
    },
    {
        "id": "q-1787446743699-12-9c7",
        "examId": "exam-1787446743699",
        "questionType": "short_answer",
        "questionText": "يستخدم ................ الإنترنت لاقتحام أنظمة الكمبيوتر وسرقة المعلومات.",
        "options": [],
        "correctAnswer": "المخترقون",
        "marks": 5
    },
    {
        "id": "q-1787446743699-13-khg",
        "examId": "exam-1787446743699",
        "questionType": "short_answer",
        "questionText": "تستند الآراء إلى وجهة ............ الشخص وخبراته.",
        "options": [],
        "correctAnswer": "نظر",
        "marks": 5
    },
    {
        "id": "q-1787446743699-14-jvs",
        "examId": "exam-1787446743699",
        "questionType": "short_answer",
        "questionText": "يستخدم برنامج ................ لعمل الجداول الحسابية.",
        "options": [],
        "correctAnswer": "Excel",
        "marks": 5
    },
    {
        "id": "q-1787446743699-15-k02",
        "examId": "exam-1787446743699",
        "questionType": "mcq",
        "questionText": "1 جيجابايت تساوي:",
        "options": [
            "1024 ميجابايت",
            "1000 بايت",
            "1024 كيلوبايت",
            "8 بت"
        ],
        "correctAnswer": "1024 ميجابايت",
        "marks": 5
    },
    {
        "id": "q-1787446743699-16-2lq",
        "examId": "exam-1787446743699",
        "questionType": "mcq",
        "questionText": "سلك إيثرنت (Ethernet):",
        "options": [
            "هو سلك يربط جهاز الكمبيوتر بجهاز التوجيه (الراوتر)",
            "هي خدمة الإنترنت التي تقدمها الشركات المصرية",
            "تساعد المكفوفين على القراءة",
            "إدخال الصور والرسوم للكمبيوتر"
        ],
        "correctAnswer": "هو سلك يربط جهاز الكمبيوتر بجهاز التوجيه (الراوتر)",
        "marks": 5
    },
    {
        "id": "q-1787446743699-17-1qr",
        "examId": "exam-1787446743699",
        "questionType": "mcq",
        "questionText": "مزود خدمة الإنترنت (ISP):",
        "options": [
            "هي خدمة الإنترنت التي تقدمها الشركات للمستخدمين",
            "إدخال الصور والرسوم للكمبيوتر",
            "تساعد المكفوفين على القراءة",
            "وحدة قياس سرعة المعالج"
        ],
        "correctAnswer": "هي خدمة الإنترنت التي تقدمها الشركات للمستخدمين",
        "marks": 5
    },
    {
        "id": "q-1787446743699-18-blv",
        "examId": "exam-1787446743699",
        "questionType": "mcq",
        "questionText": "طريقة برايل (Braille):",
        "options": [
            "تساعد المكفوفين على القراءة",
            "إدخال الصور والرسوم للكمبيوتر",
            "سلك لربط الأجهزة",
            "برنامج للجداول الحسابية"
        ],
        "correctAnswer": "تساعد المكفوفين على القراءة",
        "marks": 5
    },
    {
        "id": "q-1787446743699-19-e3v",
        "examId": "exam-1787446743699",
        "questionType": "mcq",
        "questionText": "الماسح الضوئي (Scanner):",
        "options": [
            "إدخال الصور والرسوم للكمبيوتر",
            "تساعد المكفوفين على القراءة",
            "خدمة تزويد الإنترنت",
            "وحدة تخزين للبيانات"
        ],
        "correctAnswer": "إدخال الصور والرسوم للكمبيوتر",
        "marks": 5
    }
],
  examResults: [
    {
        "id": "res-1787451229685-hea2",
        "examId": "hw-scan-1787451229685",
        "traineeId": "trainee-1787361410293-aeko",
        "traineeName": "رفيف محمد رمضان بخيت",
        "score": 90,
        "totalMarks": 100,
        "percentage": 90,
        "status": "passed",
        "rating": "ممتاز",
        "notes": "أداء رائع ومتميز جداً! تم فحص وتصحيح الصفحة وإضافة الدرجات والنقاط التشجيعية إلى الملف بنجاح.",
        "submittedAt": "2026-08-23T02:13:49.685Z"
    }
],
  interactiveSessions: [
    {
        "id": "is-1787362644609",
        "title": "مسابقة التحدي التفاعلي - بايثون وتطوير الويب",
        "platform": "Kahoot",
        "url": "https://kahoot.ithttps://kahoot.it/challenge/04274914?challenge-id=6f2f94ac-6722-4128-b6c1-72224d86b6ff_1787362624408",
        "groupId": "",
        "branchId": "branch-1",
        "sessionDate": "2026-08-22",
        "notes": "",
        "questions": [
            {
                "id": "q-1787362688971",
                "text": "ما هي الدالة المسؤولة عن تشغيل كود عند تحميل المكون في React؟",
                "options": [
                    "useState()",
                    "useEffect()",
                    "useRef()",
                    "useMemo()"
                ],
                "correctOptionIndex": 1,
                "points": 15,
                "timeLimitSeconds": 30
            }
        ],
        "currentQuestionIndex": 0
    },
    {
        "id": "is-1787362394743",
        "title": "مسابقة التحدي التفاعلي - بايثون وتطوير الويب",
        "platform": "Kahoot",
        "url": "https://kahoot.it",
        "groupId": "",
        "branchId": "branch-1",
        "sessionDate": "2026-08-22",
        "notes": ""
    },
    {
        "id": "is-1787362337448",
        "title": "مسابقة التحدي التفاعلي - بايثون وتطوير الويب",
        "platform": "Kahoot",
        "url": "https://kahoot.it",
        "groupId": "",
        "branchId": "branch-1",
        "sessionDate": "2026-08-22",
        "notes": "",
        "questions": [
            {
                "id": "q-1787362348311",
                "text": "ما هي الدالة المسؤولة عن تشغيل كود عند تحميل المكون في React؟",
                "options": [
                    "useState()",
                    "useEffect()",
                    "useRef()",
                    "useMemo()"
                ],
                "correctOptionIndex": 1,
                "points": 15,
                "timeLimitSeconds": 30
            },
            {
                "id": "q-1787362373107",
                "text": "ما هي الدالة المسؤولة عن تشغيل كود عند تحميل المكون في React؟",
                "options": [
                    "useState()",
                    "useEffect()",
                    "useRef()",
                    "useMemo()"
                ],
                "correctOptionIndex": 1,
                "points": 15,
                "timeLimitSeconds": 30
            }
        ],
        "currentQuestionIndex": 1
    }
],
  deviceCommands: [
    {
        "id": "cmd-1787353097554-p0hu",
        "deviceId": "PC-71",
        "commandType": "lock",
        "payload": "{}",
        "status": "delivered",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-21T22:58:17.554Z"
    },
    {
        "id": "cmd-1787353106454-soht",
        "deviceId": "PC-71",
        "commandType": "unlock",
        "payload": "{}",
        "status": "delivered",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-21T22:58:26.454Z"
    },
    {
        "id": "cmd-1787354001394-29ga",
        "deviceId": "PC-71",
        "commandType": "shutdown",
        "payload": "{}",
        "status": "delivered",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-21T23:13:21.394Z"
    },
    {
        "id": "cmd-1787354006700-aj23",
        "deviceId": "PC-71",
        "commandType": "lock",
        "payload": "{}",
        "status": "delivered",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-21T23:13:26.700Z"
    },
    {
        "id": "cmd-1787354015351-86zr",
        "deviceId": "PC-71",
        "commandType": "lock",
        "payload": "{}",
        "status": "delivered",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-21T23:13:35.351Z"
    },
    {
        "id": "cmd-1787354026862-rr6k",
        "deviceId": "PC-71",
        "commandType": "reboot",
        "payload": "{}",
        "status": "delivered",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-21T23:13:46.862Z"
    },
    {
        "id": "cmd-1787354029696-im13",
        "deviceId": "PC-71",
        "commandType": "shutdown",
        "payload": "{}",
        "status": "delivered",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-21T23:13:49.696Z"
    },
    {
        "id": "cmd-1787354031215-0bch",
        "deviceId": "PC-71",
        "commandType": "lock",
        "payload": "{}",
        "status": "delivered",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-21T23:13:51.215Z"
    },
    {
        "id": "cmd-1787354032145-aecj",
        "deviceId": "PC-71",
        "commandType": "lock",
        "payload": "{}",
        "status": "delivered",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-21T23:13:52.145Z"
    },
    {
        "id": "cmd-1787354032335-4ijw",
        "deviceId": "PC-71",
        "commandType": "lock",
        "payload": "{}",
        "status": "delivered",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-21T23:13:52.335Z"
    },
    {
        "id": "cmd-1787354041352-4hy8",
        "deviceId": "PC-71",
        "commandType": "unlock",
        "payload": "{}",
        "status": "delivered",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-21T23:14:01.352Z"
    },
    {
        "id": "cmd-1787354064072-vh8f",
        "deviceId": "PC-71",
        "commandType": "message",
        "payload": "يرجى الانتباه للشرح على شاشة العرض الرئيسية الآن",
        "status": "delivered",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-21T23:14:24.072Z"
    },
    {
        "id": "cmd-reinf-1787356276902-vhwg",
        "deviceId": "PC-71",
        "commandType": "message",
        "payload": "{\"action\":\"reinforcement\",\"title\":\"إجابة نموذجية وإبداع برمجي!\",\"message\":\"طريقة تفكير وحل استثنائي يستحق الإشادة!\",\"stars\":2,\"points\":21,\"icon\":\"💡\",\"trainerName\":\"المدرب\",\"badgeText\":\"إجابة ذكية 💡\",\"reinforcementType\":\"star_award\",\"traineeStats\":{\"id\":\"trainee-1787347185722-0aw8\",\"fullName\":\"مرام محمد رمضان بخيت\",\"code\":\"م001\",\"points\":86,\"totalPoints\":86,\"starsCount\":8,\"overallRank\":1,\"totalTrainees\":93,\"groupRank\":1,\"groupTotal\":1,\"tierName\":\"متقدم ذهبي 🏆\",\"badgeColor\":\"bg-yellow-500/20 text-yellow-300 border-yellow-500/40\",\"rankBadge\":\"🥇\",\"courseName\":\"ICT-P1\",\"groupName\":\"المجموعة التدريبية\"},\"timestamp\":1787356276902}",
        "status": "delivered",
        "issuedByUserId": "trainer",
        "createdAt": "2026-08-21T23:51:16.902Z"
    },
    {
        "id": "cmd-1787356296742-0kh6",
        "deviceId": "PC-71",
        "commandType": "message",
        "payload": "{\"action\":\"clean_reset\"}",
        "status": "delivered",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-21T23:51:36.742Z"
    },
    {
        "id": "cmd-reinf-1787356402355-v7bl",
        "deviceId": "PC-71",
        "commandType": "message",
        "payload": "{\"action\":\"reinforcement\",\"title\":\"تقدير وتميز للمتدرب (جهاز PC-71) 🌟\",\"message\":\"إجابة متقنة وتطبيق عملي متميز خلال التمرين!\",\"stars\":1,\"points\":6,\"icon\":\"⭐\",\"trainerName\":\"المدرب\",\"badgeText\":\"نجم الحصة 🌟\",\"reinforcementType\":\"star_award\",\"traineeStats\":{\"id\":\"trainee-1787347185722-0aw8\",\"fullName\":\"مرام محمد رمضان بخيت\",\"code\":\"م001\",\"points\":92,\"totalPoints\":92,\"starsCount\":9,\"overallRank\":1,\"totalTrainees\":93,\"groupRank\":1,\"groupTotal\":1,\"tierName\":\"متقدم ذهبي 🏆\",\"badgeColor\":\"bg-yellow-500/20 text-yellow-300 border-yellow-500/40\",\"rankBadge\":\"🥇\",\"courseName\":\"ICT-P1\",\"groupName\":\"المجموعة التدريبية\"},\"timestamp\":1787356402355}",
        "status": "delivered",
        "issuedByUserId": "trainer",
        "createdAt": "2026-08-21T23:53:22.355Z"
    },
    {
        "id": "cmd-1787356411197-0s5l",
        "deviceId": "PC-71",
        "commandType": "lock",
        "payload": "{}",
        "status": "delivered",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-21T23:53:31.197Z"
    },
    {
        "id": "cmd-1787356414736-jjr2",
        "deviceId": "PC-71",
        "commandType": "unlock",
        "payload": "{}",
        "status": "delivered",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-21T23:53:34.736Z"
    },
    {
        "id": "cmd-1787359735524-d1qd",
        "deviceId": "PC-71",
        "commandType": "lock",
        "payload": "{}",
        "status": "delivered",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-22T00:48:55.524Z"
    },
    {
        "id": "cmd-1787359750791-8wfc",
        "deviceId": "PC-71",
        "commandType": "unlock",
        "payload": "{}",
        "status": "delivered",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-22T00:49:10.791Z"
    },
    {
        "id": "cmd-1787359794426-l3ti",
        "deviceId": "PC-71",
        "commandType": "message",
        "payload": "{\"action\":\"start_broadcast\",\"trainerName\":\"مدرب المعمل\"}",
        "status": "delivered",
        "issuedByUserId": "trainer",
        "createdAt": "2026-08-22T00:49:54.426Z"
    },
    {
        "id": "cmd-1787359844994-ulcx",
        "deviceId": "PC-71",
        "commandType": "unlock",
        "payload": "{}",
        "status": "delivered",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-22T00:50:44.994Z"
    },
    {
        "id": "cmd-1787359857348-su60",
        "deviceId": "PC-71",
        "commandType": "message",
        "payload": "{\"action\":\"clean_reset\"}",
        "status": "delivered",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-22T00:50:57.348Z"
    },
    {
        "id": "cmd-1787359891812-c3rp",
        "deviceId": "PC-71",
        "commandType": "lock",
        "payload": "{}",
        "status": "delivered",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-22T00:51:31.812Z"
    },
    {
        "id": "cmd-1787359897685-4kor",
        "deviceId": "PC-71",
        "commandType": "unlock",
        "payload": "{}",
        "status": "delivered",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-22T00:51:37.685Z"
    },
    {
        "id": "cmd-1787361823607-h42c",
        "deviceId": "PC-71",
        "commandType": "message",
        "payload": "{\"action\":\"start_broadcast\",\"trainerName\":\"مدرب المعمل\"}",
        "status": "delivered",
        "issuedByUserId": "trainer",
        "createdAt": "2026-08-22T01:23:43.607Z"
    },
    {
        "id": "cmd-1787361853660-46fb",
        "deviceId": "PC-71",
        "commandType": "message",
        "payload": "{\"action\":\"open_url\",\"url\":\"https://ekb.eg\"}",
        "status": "delivered",
        "issuedByUserId": "trainer",
        "createdAt": "2026-08-22T01:24:13.660Z"
    },
    {
        "id": "cmd-1787361946709-9afo",
        "deviceId": "PC-71",
        "commandType": "lock",
        "payload": "{}",
        "status": "delivered",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-22T01:25:46.709Z"
    },
    {
        "id": "cmd-1787361949497-kdv9",
        "deviceId": "PC-71",
        "commandType": "unlock",
        "payload": "{}",
        "status": "delivered",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-22T01:25:49.497Z"
    },
    {
        "id": "cmd-1787361966040-apct",
        "deviceId": "PC-71",
        "commandType": "message",
        "payload": "{\"action\":\"open_url\",\"url\":\"https://ekb.eg\"}",
        "status": "delivered",
        "issuedByUserId": "trainer",
        "createdAt": "2026-08-22T01:26:06.040Z"
    },
    {
        "id": "cmd-reinf-1787362006056-hcvq",
        "deviceId": "PC-71",
        "commandType": "message",
        "payload": "{\"action\":\"reinforcement\",\"title\":\"تحية وتشجيع لجميع متدربي القاعة! 🚀\",\"message\":\"تفاعل ممتاز وجهد جماعي رائع في هذا التمرين التدريبي!\",\"stars\":5,\"points\":51,\"icon\":\"🌟\",\"trainerName\":\"المدرب\",\"badgeText\":\"أبطال المعمل 🏆\",\"reinforcementType\":\"star_award\",\"traineeStats\":{\"id\":\"trainee-1787361330810-d1if\",\"fullName\":\"مرام محمد رمضان بخيت\",\"code\":\"A001\",\"points\":91,\"totalPoints\":91,\"starsCount\":9,\"overallRank\":1,\"totalTrainees\":2,\"groupRank\":1,\"groupTotal\":1,\"tierName\":\"متقدم ذهبي 🏆\",\"badgeColor\":\"bg-yellow-500/20 text-yellow-300 border-yellow-500/40\",\"rankBadge\":\"🥇\",\"courseName\":\"ICT-P1\",\"groupName\":\"ICT - p1 - 2\"},\"timestamp\":1787362006056}",
        "status": "delivered",
        "issuedByUserId": "trainer",
        "createdAt": "2026-08-22T01:26:46.056Z"
    },
    {
        "id": "cmd-1787362019251-7w0k",
        "deviceId": "PC-71",
        "commandType": "message",
        "payload": "{\"action\":\"start_broadcast\",\"trainerName\":\"مدرب المعمل\"}",
        "status": "delivered",
        "issuedByUserId": "trainer",
        "createdAt": "2026-08-22T01:26:59.251Z"
    },
    {
        "id": "cmd-1787362097808-gd69",
        "deviceId": "PC-71",
        "commandType": "message",
        "payload": "{\"action\":\"clean_reset\"}",
        "status": "delivered",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-22T01:28:17.808Z"
    },
    {
        "id": "cmd-1787362348513-a1gq",
        "deviceId": "PC-71",
        "commandType": "message",
        "payload": "{\"action\":\"interactive_question\",\"question\":{\"id\":\"q-1787362348311\",\"text\":\"ما هي الدالة المسؤولة عن تشغيل كود عند تحميل المكون في React؟\",\"options\":[\"useState()\",\"useEffect()\",\"useRef()\",\"useMemo()\"],\"correctOptionIndex\":1,\"points\":15,\"timeLimitSeconds\":30},\"sessionId\":\"is-1787362337448\"}",
        "status": "delivered",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-22T01:32:28.513Z"
    },
    {
        "id": "cmd-1787362373263-ez7g",
        "deviceId": "PC-71",
        "commandType": "message",
        "payload": "{\"action\":\"interactive_question\",\"question\":{\"id\":\"q-1787362373107\",\"text\":\"ما هي الدالة المسؤولة عن تشغيل كود عند تحميل المكون في React؟\",\"options\":[\"useState()\",\"useEffect()\",\"useRef()\",\"useMemo()\"],\"correctOptionIndex\":1,\"points\":15,\"timeLimitSeconds\":30},\"sessionId\":\"is-1787362337448\"}",
        "status": "delivered",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-22T01:32:53.263Z"
    },
    {
        "id": "cmd-1787362689677-yjfn",
        "deviceId": "PC-74",
        "commandType": "message",
        "payload": "{\"action\":\"interactive_question\",\"question\":{\"id\":\"q-1787362688971\",\"text\":\"ما هي الدالة المسؤولة عن تشغيل كود عند تحميل المكون في React؟\",\"options\":[\"useState()\",\"useEffect()\",\"useRef()\",\"useMemo()\"],\"correctOptionIndex\":1,\"points\":15,\"timeLimitSeconds\":30},\"sessionId\":\"is-1787362644609\"}",
        "status": "delivered",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-22T01:38:09.677Z"
    },
    {
        "id": "cmd-1787362689678-ea43",
        "deviceId": "PC-71",
        "commandType": "message",
        "payload": "{\"action\":\"interactive_question\",\"question\":{\"id\":\"q-1787362688971\",\"text\":\"ما هي الدالة المسؤولة عن تشغيل كود عند تحميل المكون في React؟\",\"options\":[\"useState()\",\"useEffect()\",\"useRef()\",\"useMemo()\"],\"correctOptionIndex\":1,\"points\":15,\"timeLimitSeconds\":30},\"sessionId\":\"is-1787362644609\"}",
        "status": "delivered",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-22T01:38:09.678Z"
    },
    {
        "id": "cmd-reinf-1787362796188-fq1i",
        "deviceId": "PC-71",
        "commandType": "message",
        "payload": "{\"action\":\"reinforcement\",\"title\":\"تحية وتشجيع لجميع متدربي القاعة! 🚀\",\"message\":\"تفاعل ممتاز وجهد جماعي رائع في هذا التمرين التدريبي!\",\"stars\":5,\"points\":51,\"icon\":\"🌟\",\"trainerName\":\"المدرب\",\"badgeText\":\"أبطال المعمل 🏆\",\"reinforcementType\":\"star_award\",\"traineeStats\":{\"id\":\"trainee-1787361410293-aeko\",\"fullName\":\"رفيف محمد رمضان بخيت\",\"code\":\"A002\",\"points\":80,\"totalPoints\":80,\"starsCount\":8,\"overallRank\":2,\"totalTrainees\":2,\"groupRank\":1,\"groupTotal\":1,\"tierName\":\"متقدم ذهبي 🏆\",\"badgeColor\":\"bg-yellow-500/20 text-yellow-300 border-yellow-500/40\",\"rankBadge\":\"🥈\",\"courseName\":\"ICT5\",\"groupName\":\"ICT - p1 - 1\"},\"timestamp\":1787362796188}",
        "status": "delivered",
        "issuedByUserId": "trainer",
        "createdAt": "2026-08-22T01:39:56.188Z"
    },
    {
        "id": "cmd-reinf-1787362796188-vx8o",
        "deviceId": "PC-74",
        "commandType": "message",
        "payload": "{\"action\":\"reinforcement\",\"title\":\"تحية وتشجيع لجميع متدربي القاعة! 🚀\",\"message\":\"تفاعل ممتاز وجهد جماعي رائع في هذا التمرين التدريبي!\",\"stars\":5,\"points\":51,\"icon\":\"🌟\",\"trainerName\":\"المدرب\",\"badgeText\":\"أبطال المعمل 🏆\",\"reinforcementType\":\"star_award\",\"traineeStats\":{\"id\":\"trainee-1787361330810-d1if\",\"fullName\":\"مرام محمد رمضان بخيت\",\"code\":\"A001\",\"points\":142,\"totalPoints\":142,\"starsCount\":14,\"overallRank\":1,\"totalTrainees\":2,\"groupRank\":1,\"groupTotal\":1,\"tierName\":\"متقدم ذهبي 🏆\",\"badgeColor\":\"bg-yellow-500/20 text-yellow-300 border-yellow-500/40\",\"rankBadge\":\"🥇\",\"courseName\":\"ICT-P1\",\"groupName\":\"ICT - p1 - 2\"},\"timestamp\":1787362796188}",
        "status": "delivered",
        "issuedByUserId": "trainer",
        "createdAt": "2026-08-22T01:39:56.188Z"
    },
    {
        "id": "cmd-1787465198118-7q91",
        "deviceId": "PC-71",
        "commandType": "unlock",
        "payload": "{}",
        "status": "pending",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-23T06:06:38.118Z"
    },
    {
        "id": "cmd-1787465198120-pvb9",
        "deviceId": "PC-74",
        "commandType": "unlock",
        "payload": "{}",
        "status": "pending",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-23T06:06:38.120Z"
    },
    {
        "id": "cmd-1787465198123-ij0i",
        "deviceId": "PC-83",
        "commandType": "unlock",
        "payload": "{}",
        "status": "delivered",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-23T06:06:38.123Z"
    },
    {
        "id": "cmd-1787465201407-6aig",
        "deviceId": "PC-71",
        "commandType": "lock",
        "payload": "{}",
        "status": "pending",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-23T06:06:41.407Z"
    },
    {
        "id": "cmd-1787465201413-919a",
        "deviceId": "PC-74",
        "commandType": "lock",
        "payload": "{}",
        "status": "pending",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-23T06:06:41.413Z"
    },
    {
        "id": "cmd-1787465201417-a9n3",
        "deviceId": "PC-83",
        "commandType": "lock",
        "payload": "{}",
        "status": "delivered",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-23T06:06:41.417Z"
    },
    {
        "id": "cmd-1787465219889-1xrf",
        "deviceId": "PC-71",
        "commandType": "unlock",
        "payload": "{}",
        "status": "pending",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-23T06:06:59.889Z"
    },
    {
        "id": "cmd-1787465219898-dti6",
        "deviceId": "PC-74",
        "commandType": "unlock",
        "payload": "{}",
        "status": "pending",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-23T06:06:59.898Z"
    },
    {
        "id": "cmd-1787465219906-aue4",
        "deviceId": "PC-83",
        "commandType": "unlock",
        "payload": "{}",
        "status": "delivered",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-23T06:06:59.906Z"
    },
    {
        "id": "cmd-1787465249309-e2bi",
        "deviceId": "PC-71",
        "commandType": "lock",
        "payload": "{}",
        "status": "pending",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-23T06:07:29.309Z"
    },
    {
        "id": "cmd-1787465249333-45kp",
        "deviceId": "PC-71",
        "commandType": "lock",
        "payload": "{}",
        "status": "pending",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-23T06:07:29.333Z"
    },
    {
        "id": "cmd-1787465249341-is12",
        "deviceId": "PC-71",
        "commandType": "unlock",
        "payload": "{}",
        "status": "pending",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-23T06:07:29.341Z"
    },
    {
        "id": "cmd-1787465251082-86ej",
        "deviceId": "PC-71",
        "commandType": "lock",
        "payload": "{}",
        "status": "pending",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-23T06:07:31.082Z"
    },
    {
        "id": "cmd-1787465255242-lpet",
        "deviceId": "PC-71",
        "commandType": "unlock",
        "payload": "{}",
        "status": "pending",
        "issuedByUserId": "admin",
        "createdAt": "2026-08-23T06:07:35.242Z"
    },
    {
        "id": "cmd-reinf-1787465508933-i05s",
        "deviceId": "PC-71",
        "commandType": "message",
        "payload": "{\"action\":\"reinforcement\",\"title\":\"مشاركة وتعاون متميز!\",\"message\":\"دعم ومساعدة الزملاء في حل التحديات البرمجية!\",\"stars\":2,\"points\":16,\"icon\":\"🤝\",\"trainerName\":\"المدرب\",\"badgeText\":\"تعاون مثالي 🤝\",\"reinforcementType\":\"star_award\",\"traineeStats\":{\"id\":\"trainee-1787361410293-aeko\",\"fullName\":\"رفيف محمد رمضان بخيت\",\"code\":\"A002\",\"points\":200,\"totalPoints\":200,\"starsCount\":20,\"overallRank\":2,\"totalTrainees\":3,\"groupRank\":1,\"groupTotal\":1,\"tierName\":\"متألق أسطوري 🌟\",\"badgeColor\":\"bg-amber-500/20 text-amber-300 border-amber-500/40\",\"rankBadge\":\"🥈\",\"courseName\":\"ICT5\",\"groupName\":\"ICT5 - 1\"},\"timestamp\":1787465508933}",
        "status": "pending",
        "issuedByUserId": "trainer",
        "createdAt": "2026-08-23T06:11:48.933Z"
    },
    {
        "id": "cmd-reinf-1787465508933-sin1",
        "deviceId": "PC-74",
        "commandType": "message",
        "payload": "{\"action\":\"reinforcement\",\"title\":\"مشاركة وتعاون متميز!\",\"message\":\"دعم ومساعدة الزملاء في حل التحديات البرمجية!\",\"stars\":2,\"points\":16,\"icon\":\"🤝\",\"trainerName\":\"المدرب\",\"badgeText\":\"تعاون مثالي 🤝\",\"reinforcementType\":\"star_award\",\"traineeStats\":{\"id\":\"trainee-1787361330810-d1if\",\"fullName\":\"مرام محمد رمضان بخيت\",\"code\":\"A001\",\"points\":383,\"totalPoints\":383,\"starsCount\":38,\"overallRank\":1,\"totalTrainees\":3,\"groupRank\":1,\"groupTotal\":1,\"tierName\":\"متألق أسطوري 🌟\",\"badgeColor\":\"bg-amber-500/20 text-amber-300 border-amber-500/40\",\"rankBadge\":\"🥇\",\"courseName\":\"ICT-P1\",\"groupName\":\"ICT - p1 - 2\"},\"timestamp\":1787465508933}",
        "status": "pending",
        "issuedByUserId": "trainer",
        "createdAt": "2026-08-23T06:11:48.933Z"
    },
    {
        "id": "cmd-reinf-1787465508933-1vz5",
        "deviceId": "PC-83",
        "commandType": "message",
        "payload": "{\"action\":\"reinforcement\",\"title\":\"مشاركة وتعاون متميز!\",\"message\":\"دعم ومساعدة الزملاء في حل التحديات البرمجية!\",\"stars\":2,\"points\":16,\"icon\":\"🤝\",\"trainerName\":\"المدرب\",\"badgeText\":\"تعاون مثالي 🤝\",\"reinforcementType\":\"star_award\",\"traineeStats\":{\"id\":\"trainee-1787361330810-d1if\",\"fullName\":\"مرام محمد رمضان بخيت\",\"code\":\"A001\",\"points\":383,\"totalPoints\":383,\"starsCount\":38,\"overallRank\":1,\"totalTrainees\":3,\"groupRank\":1,\"groupTotal\":1,\"tierName\":\"متألق أسطوري 🌟\",\"badgeColor\":\"bg-amber-500/20 text-amber-300 border-amber-500/40\",\"rankBadge\":\"🥇\",\"courseName\":\"ICT-P1\",\"groupName\":\"ICT - p1 - 2\"},\"timestamp\":1787465508933}",
        "status": "delivered",
        "issuedByUserId": "trainer",
        "createdAt": "2026-08-23T06:11:48.933Z"
    },
    {
        "id": "cmd-1787465546210-zzpk",
        "deviceId": "dev-1787352892067",
        "commandType": "message",
        "payload": "{\"action\":\"interactive_question\",\"question\":{\"id\":\"q-1787465545797\",\"text\":\"يتم استخدام حرف ........ داخل دائرة وهو الرمز الدولي لحماية حقوق النشر.\",\"options\":[\"A\",\"B\",\"C\",\"D\"],\"correctOptionIndex\":0,\"points\":5,\"timeLimitSeconds\":30},\"sessionId\":\"is-1787362644609\"}",
        "issuedByUserId": "trainer-live",
        "createdAt": "2026-08-23T06:12:26.210Z",
        "issuedAt": "2026-08-23T06:12:26.211Z",
        "status": "pending"
    },
    {
        "id": "cmd-1787465546211-41zl",
        "deviceId": "dev-1787362571450",
        "commandType": "message",
        "payload": "{\"action\":\"interactive_question\",\"question\":{\"id\":\"q-1787465545797\",\"text\":\"يتم استخدام حرف ........ داخل دائرة وهو الرمز الدولي لحماية حقوق النشر.\",\"options\":[\"A\",\"B\",\"C\",\"D\"],\"correctOptionIndex\":0,\"points\":5,\"timeLimitSeconds\":30},\"sessionId\":\"is-1787362644609\"}",
        "issuedByUserId": "trainer-live",
        "createdAt": "2026-08-23T06:12:26.211Z",
        "issuedAt": "2026-08-23T06:12:26.211Z",
        "status": "pending"
    },
    {
        "id": "cmd-1787465546211-4no7",
        "deviceId": "dev-1787464212308",
        "commandType": "message",
        "payload": "{\"action\":\"interactive_question\",\"question\":{\"id\":\"q-1787465545797\",\"text\":\"يتم استخدام حرف ........ داخل دائرة وهو الرمز الدولي لحماية حقوق النشر.\",\"options\":[\"A\",\"B\",\"C\",\"D\"],\"correctOptionIndex\":0,\"points\":5,\"timeLimitSeconds\":30},\"sessionId\":\"is-1787362644609\"}",
        "issuedByUserId": "trainer-live",
        "createdAt": "2026-08-23T06:12:26.211Z",
        "issuedAt": "2026-08-23T06:12:26.211Z",
        "status": "pending"
    },
    {
        "id": "cmd-1787465607959-4kac",
        "deviceId": "dev-1787352892067",
        "commandType": "message",
        "payload": "{\"action\":\"interactive_question\",\"question\":{\"id\":\"q-1787465607546\",\"text\":\"..... هي بوابة تستخدم لتوصيل جهاز الكمبيوتر بالإنترنت.\",\"options\":[\"word\",\"الراوتر\",\"بنك المعرفة المصري\",\"لوحة المفاتيح\"],\"correctOptionIndex\":0,\"points\":5,\"timeLimitSeconds\":30},\"sessionId\":\"is-1787362644609\"}",
        "issuedByUserId": "trainer-live",
        "createdAt": "2026-08-23T06:13:27.959Z",
        "issuedAt": "2026-08-23T06:13:27.959Z",
        "status": "pending"
    },
    {
        "id": "cmd-1787465607959-1z3r",
        "deviceId": "dev-1787362571450",
        "commandType": "message",
        "payload": "{\"action\":\"interactive_question\",\"question\":{\"id\":\"q-1787465607546\",\"text\":\"..... هي بوابة تستخدم لتوصيل جهاز الكمبيوتر بالإنترنت.\",\"options\":[\"word\",\"الراوتر\",\"بنك المعرفة المصري\",\"لوحة المفاتيح\"],\"correctOptionIndex\":0,\"points\":5,\"timeLimitSeconds\":30},\"sessionId\":\"is-1787362644609\"}",
        "issuedByUserId": "trainer-live",
        "createdAt": "2026-08-23T06:13:27.959Z",
        "issuedAt": "2026-08-23T06:13:27.959Z",
        "status": "pending"
    },
    {
        "id": "cmd-1787465607959-f87n",
        "deviceId": "dev-1787464212308",
        "commandType": "message",
        "payload": "{\"action\":\"interactive_question\",\"question\":{\"id\":\"q-1787465607546\",\"text\":\"..... هي بوابة تستخدم لتوصيل جهاز الكمبيوتر بالإنترنت.\",\"options\":[\"word\",\"الراوتر\",\"بنك المعرفة المصري\",\"لوحة المفاتيح\"],\"correctOptionIndex\":0,\"points\":5,\"timeLimitSeconds\":30},\"sessionId\":\"is-1787362644609\"}",
        "issuedByUserId": "trainer-live",
        "createdAt": "2026-08-23T06:13:27.959Z",
        "issuedAt": "2026-08-23T06:13:27.959Z",
        "status": "pending"
    }
],
  certificates: [
    {
        "id": "cert-1787450838230",
        "certificateNumber": "CERT-2026-38230",
        "serialNumber": "CERT-2026-38230",
        "traineeId": "trainee-1787361410293-aeko",
        "traineeName": "رفيف محمد رمضان بخيت",
        "courseId": "course-1787347401956",
        "courseName": "ICT4",
        "branchId": "branch-1",
        "issueDate": "2026-08-23",
        "grade": "امتياز مع مرتبة الشرف (A+)",
        "durationText": "30 ساعة تدريبية معتمدة",
        "qrPayload": "{\"certificateNumber\":\"CERT-2026-38230\",\"traineeName\":\"رفيف محمد رمضان بخيت\",\"courseName\":\"ICT4\",\"issueDate\":\"2026-08-23\",\"center\":\"مركز النجاح للتدريب والاستشارات\"}",
        "trainerName": "المدرب المعتمد",
        "managerName": "د. محمد رمضان بخيت",
        "templateId": "template-1787450798128"
    },
    {
        "id": "cert-1787347853394",
        "certificateNumber": "CERT-2026-53394",
        "serialNumber": "CERT-2026-53394",
        "traineeId": "trainee-1787347185722-0aw8",
        "traineeName": "مرام محمد رمضان بخيت",
        "courseId": "course-1787347401956",
        "courseName": "ICT4",
        "branchId": "branch-1",
        "issueDate": "2026-08-21",
        "grade": "ممتاز مع مرتبة الشرف",
        "durationText": "64 ساعة تدريبية",
        "qrPayload": "{\"certificateNumber\":\"CERT-2026-53394\",\"traineeName\":\"مرام محمد رمضان بخيت\",\"courseName\":\"ICT4\",\"issueDate\":\"2026-08-21\",\"center\":\"مركز النجاح للتدريب والاستشارات\"}",
        "trainerName": "المدرب المعتمد",
        "managerName": "مدير عام المركز"
    }
],
  certificateTemplates: [
    {
      id: 'template-nagah-official-ar',
      name: 'الشهادة المعتمدة الرسمية - عربي (مجلس الاعتماد)',
      theme: 'classic_gold',
      primaryColor: '#c59b27',
      accentColor: '#96741b',
      titleArabic: 'شــهــادة',
      titleEnglish: 'CERTIFICATE',
      subTitleArabic: 'تشهد أكاديمية النجاح للتدريب والاستشارات',
      bodyTemplate: 'أن المشارك قد اجتاز البرنامج التدريبي بنجاح وشارك بتميز وفاعلية مع التمنيات بدوام التوفيق',
      sealText: 'NGAH T&CN - معتمد',
      managerTitle: 'يعتمد: مدير الأكاديمية',
      managerName: 'د. محمد رمضان بخيت',
      trainerTitle: 'المدرب',
      showQrCode: true,
      borderStyle: 'double',
      isDefault: true
    },
    {
      id: 'template-nagah-official-en',
      name: 'Accredited Official Certificate - English (Accreditation Board)',
      theme: 'classic_gold',
      primaryColor: '#c59b27',
      accentColor: '#96741b',
      titleArabic: 'شــهــادة معتمدة بالإنجليزية',
      titleEnglish: 'CERTIFICATE OF COMPLETION',
      subTitleArabic: 'THIS CERTIFICATE IS PROUDLY PRESENTED TO',
      bodyTemplate: 'Successfully Completed Training Program with Distinction & High Performance',
      sealText: 'NGAH ACCREDITED',
      managerTitle: 'Academy Director',
      managerName: 'Dr. Mohamed Bkeet',
      trainerTitle: 'Trainer',
      showQrCode: true,
      borderStyle: 'double',
      isDefault: false
    },
    {
      id: 'template-tech',
      name: 'النموذج المودرن التكنولوجي (Modern Tech)',
      theme: 'modern_tech',
      primaryColor: '#2563eb',
      accentColor: '#1d4ed8',
      titleArabic: 'أكاديمية النجاح لعلوم الحاسب والتكنولوجيا',
      titleEnglish: 'NGAH TECH & CONSULTING ACADEMY',
      subTitleArabic: 'شهادة كفاءة واجتياز تدريبي تخصصي',
      bodyTemplate: 'نقر بأن المتدرب قد أتم جميع المشاريع والتطبيقات العملية والمهام البرمجية بنجاح وحصل على درجة الكفاءة العالية.',
      sealText: 'مصدق إلكترونياً',
      managerTitle: 'مدير البرامج التقنية',
      managerName: 'إدارة مركز النجاح',
      trainerTitle: 'كبير المدربين والمطورين',
      showQrCode: true,
      borderStyle: 'modern',
      isDefault: false
    },
    {
      id: 'template-emerald',
      name: 'النموذج الأكاديمي الزمردي (Academic Emerald)',
      theme: 'royal_emerald',
      primaryColor: '#059669',
      accentColor: '#047857',
      titleArabic: 'مركز النجاح للتأهيل والتطوير المهني',
      titleEnglish: 'NGAH PROFESSIONAL DEVELOPMENT CENTER',
      subTitleArabic: 'شهادة تفوق وتقدير مهني معتمد',
      bodyTemplate: 'تقديراً للأداء الاستثنائي والمواظبة والانضباط تم منح هذه الشهادة الرسمية بعد اجتياز الاختبارات النظرية والعملية.',
      sealText: 'معتمد رسمياً',
      managerTitle: 'المدير التنفيذي',
      managerName: 'د. محمد رمضان بخيت',
      trainerTitle: 'المحاضر المعتمد',
      showQrCode: true,
      borderStyle: 'ornate',
      isDefault: false
    }
  ],
  auditLogs: [
    {
      id: 'log-init',
      userId: 'user-admin',
      userName: 'مدير عام النظام',
      action: 'تهيئة النظام',
      entity: 'النظام',
      details: 'تم بدء تشغيل نظام مركز النجاح V7 وتهيئة قاعدة البيانات بنجاح',
      timestamp: new Date().toISOString()
    }
  ],
  settings: {
    centerName: 'مركز النجاح للتدريب والاستشارات',
    centerSubtitle: 'Nagah M-S',
    logoUrl: '/logo.png',
    defaultCurrency: 'جنيه مصري',
    traineeCodePrefix: 'A',
    autoCodeLength: 3,
    academicYear: '2026/2027',
    gradePrefixes: {
      'الصف الرابع': 'A',
      'الصف الخامس': 'B',
      'الصف السادس': 'C',
      'الصف الأول الإعدادي': 'D',
      'الصف الثاني الإعدادي': 'E',
      'الصف الثالث الإعدادي': 'F',
      'ICT4': 'A',
      'ICT5': 'B',
      'ICT6': 'C',
      'ICT-P1': 'D',
      'ICT-P2': 'E',
      'ICT-P3': 'F'
    },
    defaultTrainerCommission: 50,
    defaultCenterCommission: 50,
    serverIp: '127.0.0.1',
    primaryPhone: '01001500686',
    phone: '01001500686',
    vodafoneCash: '01001500686',
    instapay: 'm_bkeet@instapay',
    email: 'info@success-center.eg',
    address: 'جمهورية مصر العربية',
    pointRules: defaultPointRules,
    rolePermissions: [
      {
        id: 'super_admin',
        title: 'مدير عام المركز (كامل الصلاحيات)',
        description: 'صلاحيات كاملة وغير مقيدة على جميع الفروع والنظام',
        isSystem: true,
        permissions: ['dashboard', 'trainees', 'trainers', 'courses', 'programs', 'groups', 'attendance', 'finance', 'expenses', 'points', 'exams', 'interactive', 'devices', 'messages', 'reports', 'certificates', 'branches', 'audit', 'settings']
      },
      {
        id: 'branch_manager',
        title: 'مدير الفرع',
        description: 'إدارة شؤون الفرع والطلاب والدورات والتقارير المالية والتشغيلية',
        isSystem: true,
        permissions: ['dashboard', 'trainees', 'trainers', 'courses', 'programs', 'groups', 'attendance', 'finance', 'expenses', 'points', 'exams', 'interactive', 'devices', 'messages', 'reports', 'certificates']
      },
      {
        id: 'accountant',
        title: 'المحاسب المالي',
        description: 'إدارة الخزينة والواردات والمصروفات والرواتب وكشف حساب المدربين',
        isSystem: true,
        permissions: ['dashboard', 'finance', 'expenses', 'reports']
      },
      {
        id: 'receptionist',
        title: 'مسؤول الاستقبال والقبول',
        description: 'تسجيل الطلاب والحضور والغياب والتواصل وطباعة كشوف المجموعات',
        isSystem: true,
        permissions: ['dashboard', 'trainees', 'courses', 'programs', 'groups', 'attendance', 'messages', 'certificates']
      },
      {
        id: 'trainer',
        title: 'المدرب والمحاضر',
        description: 'إدارة مجموعات التدريب ورصد الحضور والغياب ونقاط الطلاب والتحكم بالأجهزة',
        isSystem: true,
        permissions: ['trainees', 'courses', 'groups', 'attendance', 'points', 'exams', 'interactive', 'devices']
      }
    ]
  },
  notifications: [
    {
      id: 'notif-welcome',
      type: 'course_end',
      title: 'مرحباً بك في مركز النجاح V7',
      message: 'تم تجهيز النظام للعمل بكامل الميزات وتخصيص الفرعين (فرع النجاح وفرع بدر).',
      createdAt: new Date().toISOString(),
      read: false
    }
  ],
  secretFinancialArchives: [],
  deletedDeviceIds: [],
  labSchedules: [
    {
      id: 'sched-1',
      branchId: 'branch-1',
      groupName: 'مجموعة الأساسيات - A1',
      courseName: 'دبلومة الحاسب الآلي الشاملة',
      trainerName: 'محمد رمضان بخيت',
      roomName: 'قاعة المعمل الرئيسية (Hall A)',
      dayOfWeek: 'السبت',
      startTime: '16:00',
      endTime: '17:00',
      isAutoCreated: true
    },
    {
      id: 'sched-2',
      branchId: 'branch-1',
      groupName: 'مجموعة الأساسيات - A1',
      courseName: 'دبلومة الحاسب الآلي الشاملة',
      trainerName: 'محمد رمضان بخيت',
      roomName: 'قاعة المعمل الرئيسية (Hall A)',
      dayOfWeek: 'الثلاثاء',
      startTime: '16:00',
      endTime: '17:00',
      isAutoCreated: true
    }
  ],
  traineeBadges: [],
  traineeEvaluations: [],
  homeworkSubmissions: [],
  googleDriveSync: {
    autoSyncEnabled: true,
    lastSyncTime: new Date().toISOString(),
    syncStatus: 'success'
  },
  studentPosts: []
};

// Store passwords safely in memory/db mapping
const userPasswordMap: Record<string, string> = {
  'user-admin': hashPassword('1234'),
  'user-accountant': hashPassword('1234'),
  'user-reception': hashPassword('1234'),
  'user-trainer': hashPassword('1234'),
  'user-branch-1': hashPassword('1234'),
  'user-branch-2': hashPassword('1234')
};

export function calculateTraineeFeeAndFinancials(t: any, coursesList: any[] = []): {
  feeAmount: number;
  discountAmount: number;
  netAmount: number;
  paidAmount: number;
  remainingAmount: number;
  isExempt: boolean;
} {
  const isBadr = t.branchId === 'branch-2' || String(t.branchName || '').includes('بدر');
  const gradeStr = String(t.grade || '');
  const isSecondary = gradeStr.includes('الثانوي') || String(t.courseName || '').includes('ICT-S');
  
  // Base fee calculation:
  // فرع النجاح: ابتدائي وإعدادي 200 ج.م | ثانوي 250 ج.م
  // فرع بدر: ابتدائي وإعدادي 250 ج.م (+50) | ثانوي 300 ج.م (+50)
  const defaultFeeForBranch = isBadr ? (isSecondary ? 300 : 250) : (isSecondary ? 250 : 200);

  // Check matched course fee
  let baseFee = Number(t.feeAmount) || 0;
  const course = coursesList.find((c: any) => c.id === t.courseId || (gradeStr && (c.grade === gradeStr || c.name?.includes(gradeStr))));
  
  if (baseFee === 0 || (isBadr && baseFee === 200)) {
    if (course && Number(course.feeAmount) > 0) {
      baseFee = isBadr ? Number(course.feeAmount) + 50 : Number(course.feeAmount);
    } else {
      baseFee = defaultFeeForBranch;
    }
  }

  // Handle Exemptions & Discounts
  const isExempt = Boolean(t.isExempt || t.exempt);
  let discount = Number(t.discountAmount) || 0;
  if (isExempt) {
    discount = baseFee;
  }

  const net = Math.max(0, baseFee - discount);
  const paid = Number(t.paidAmount) || 0;
  const remaining = Math.max(0, net - paid);

  return {
    feeAmount: baseFee,
    discountAmount: discount,
    netAmount: net,
    paidAmount: paid,
    remainingAmount: remaining,
    isExempt
  };
}

class DatabaseManager {
  private data: DatabaseSchema;
  private saveTimeout: NodeJS.Timeout | null = null;
  private lastVaultWriteTime = 0;
  private lastVaultTraineesCount = -1;
  private hasLocalDbFile = false;
  private isFirestoreHydrated = false;
  private lastHydrationTime = 0;
  private lastHydrationAttemptTime = 0;
  private lastRemoteSyncMetaTime = 0;
  private lastLocalMutationTime = 0;
  private hasSyncedDeltasSinceBoot = false;
  private hydrationPromise: Promise<void> | null = null;

  public deduplicateTrainees(list: any[]): any[] {
    if (!Array.isArray(list) || list.length === 0) return [];
    
    const byId = new Map<string, any>();
    const byCode = new Map<string, any>();
    const result: any[] = [];

    const normName = (str: string) => {
      if (!str) return '';
      return String(str).trim().toLowerCase()
        .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
        .replace(/[أإآٱ]/g, 'ا')
        .replace(/ة/g, 'ه')
        .replace(/ى/g, 'ي')
        .replace(/[ؤئ]/g, 'ء')
        .replace(/عبد\s+/g, 'عبد')
        .replace(/ابو\s+/g, 'ابو')
        .replace(/[\s\-_.]+/g, ' ')
        .trim();
    };

    for (const t of list) {
      if (!t || typeof t !== 'object') continue;
      const id = t.id ? String(t.id).trim() : '';
      if (!id) continue;
      // Exclude synthetic automated verification ghost records so raw & UI counts always match identically
      if (/__VERIFY_TEST_/i.test(String(t.fullName || ''))) continue;

      const tNorm = normName(t.fullName);

      // Clean any accidental random suffixes from student codes (e.g. C042-CTQ -> C042)
      let cleanCode = t.code ? String(t.code).trim().toUpperCase() : '';
      if (cleanCode && /^[A-Z]\d{3}-[A-Z0-9]{3,4}$/i.test(cleanCode)) {
        cleanCode = cleanCode.split('-')[0].toUpperCase();
      }

      // Check if student already exists:
      // 1. By ID
      // 2. By clean Code
      // 3. By matching full name (at least 3 words matching)
      let existing: any = null;
      if (byId.has(id)) {
        existing = byId.get(id);
      } else if (cleanCode && byCode.has(cleanCode)) {
        const prevWithCode = byCode.get(cleanCode);
        const prevNorm = normName(prevWithCode.fullName);
        // If same or similar person, or sharing the exact institutional code, merge them!
        if (prevNorm === tNorm || !tNorm || prevNorm.includes(tNorm) || tNorm.includes(prevNorm)) {
          existing = prevWithCode;
        }
      }

      if (!existing && tNorm) {
        // Match ONLY on exact full normalized name when codes are missing or identical (never merge siblings by 3 tokens)
        for (const prev of result) {
          const prevNorm = normName(prev.fullName);
          if (prevNorm === tNorm) {
            const prevCode = prev.code ? String(prev.code).trim().toUpperCase() : '';
            if (!cleanCode || !prevCode || prevCode === cleanCode) {
              existing = prev;
              break;
            }
          }
        }
      }

      if (existing) {
        // Merge updates into the existing record safely while preserving the single real student
        const mergedTotalPoints = Math.max(
          Number(existing.totalPoints !== undefined ? existing.totalPoints : (existing.points || 0)),
          Number(t.totalPoints !== undefined ? t.totalPoints : (t.points || 0))
        );
        const mergedPaidAmount = Math.max(Number(existing.paidAmount || 0), Number(t.paidAmount || 0));
        
        // Prefer clean institutional code (3-digit without dash)
        let bestCode = existing.code || cleanCode;
        if (bestCode && bestCode.includes('-') && cleanCode && !cleanCode.includes('-')) {
          bestCode = cleanCode;
        }

        Object.assign(existing, {
          ...t,
          id: existing.id || t.id,
          code: bestCode,
          fullName: existing.fullName || t.fullName,
          phone: existing.phone || t.phone,
          parentPhone: existing.parentPhone || t.parentPhone,
          nationalId: existing.nationalId || t.nationalId,
          totalPoints: mergedTotalPoints,
          points: mergedTotalPoints,
          starsCount: Math.max(0, Math.floor(mergedTotalPoints / 10)),
          paidAmount: mergedPaidAmount,
          notes: existing.notes ? (t.notes && !existing.notes.includes(t.notes) ? `${existing.notes} | ${t.notes}` : existing.notes) : (t.notes || '')
        });
      } else {
        const pts = Number(t.totalPoints !== undefined ? t.totalPoints : (t.points || 0));
        const record = { ...t, code: cleanCode, totalPoints: pts, points: pts, starsCount: Math.max(0, Math.floor(pts / 10)) };
        // If code collided with a genuinely different student, allocate the next clean integer code
        if (cleanCode && byCode.has(cleanCode)) {
          const pfx = cleanCode.match(/^([A-Za-z]+)/)?.[1]?.toUpperCase() || 'A';
          let num = 1;
          while (byCode.has(`${pfx}${String(num).padStart(3, '0')}`)) {
            num++;
          }
          record.code = `${pfx}${String(num).padStart(3, '0')}`;
        }
        result.push(record);
        byId.set(id, record);
        if (record.code) byCode.set(String(record.code).trim().toUpperCase(), record);
      }
    }

    return result;
  }

  public deduplicateCertificates(list: any[], traineesList?: any[], groupsList?: any[]): any[] {
    if (!Array.isArray(list) || list.length === 0) return [];
    const norm = (str: any) => String(str || '').trim().toLowerCase().replace(/\s+/g, ' ');
    const traineesById = new Map((traineesList || []).map((t: any) => [t.id, t]));
    const groupsById = new Map((groupsList || []).map((g: any) => [g.id, g]));

    const isFullScore = (txt: any) => {
      const m = String(txt || '').match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/);
      return Boolean(m && Number(m[2]) > 0 && Number(m[1]) >= Number(m[2]));
    };
    const extractExamTitle = (txt: any) =>
      String(txt || '').replace(/\s*\(\d+(?:\.\d+)?\s*\/\s*\d+(?:\.\d+)?\)\s*$/, '').trim();

    const byKey = new Map<string, any>();

    for (const raw of list) {
      if (!raw || typeof raw !== 'object') continue;
      const serial = String(raw.serialNumber || raw.certificateNumber || '').trim();
      const hasName = String(raw.traineeName || raw.studentName || '').trim().length > 0;
      if (!serial && !hasName) continue;

      const c: any = { ...raw };
      if (!c.serialNumber && c.certificateNumber) c.serialNumber = c.certificateNumber;
      if (!c.certificateNumber && c.serialNumber) c.certificateNumber = c.serialNumber;

      const tr = traineesById.get(c.traineeId) || traineesById.get(c.studentId);
      const grp = groupsById.get(c.groupId || tr?.groupId);
      if (!c.traineeCode && tr?.code) c.traineeCode = tr.code;
      if (!c.groupId && tr?.groupId) c.groupId = tr.groupId;
      if (!c.groupName && (grp?.name || tr?.groupName)) c.groupName = grp?.name || tr?.groupName;

      const ctxText = c.durationText || c.lectureTitle || '';
      if (isFullScore(ctxText) && /المركز\s*#?[12]/.test(String(c.grade || c.awardTitle || ''))) {
        const examName = extractExamTitle(ctxText) || c.courseName || 'الاختبار';
        const fullGrade = `الدرجة النهائية والمركز الأول في ${examName} (100 نقطة)`;
        c.grade = fullGrade;
        c.awardTitle = fullGrade;
        if (!c.customPraise) {
          const scorePart = (ctxText.match(/\(([^)]+)\)/) || [])[1] || '100%';
          c.customPraise = `تقديراً له بمناسبة تفوقه وحصوله على الدرجة النهائية (${scorePart}) والمركز الأول في ${examName}، مع أطيب التمنيات بدوام النجاح والريادة.`;
          c.certificateText = c.customPraise;
        }
      }

      const serialKey = serial && serial.toUpperCase() !== 'NAGAH-CERT' ? `S:${serial.toUpperCase()}` : '';
      const traineeKey = norm(c.traineeId || c.traineeName || c.studentName);
      const courseKey = norm(c.courseId || c.courseName);
      const dateKey = norm(c.issueDate);
      const ctxKey = `C:${traineeKey}__${courseKey}__${dateKey}__${norm(ctxText)}`;

      const existing = (serialKey && byKey.get(serialKey)) || byKey.get(ctxKey);
      if (existing) {
        for (const [k, v] of Object.entries(c)) {
          if (v !== undefined && v !== null && v !== '' && (existing[k] === undefined || existing[k] === null || existing[k] === '')) {
            existing[k] = v;
          }
        }
        if (serialKey) byKey.set(serialKey, existing);
        byKey.set(ctxKey, existing);
      } else {
        if (serialKey) byKey.set(serialKey, c);
        byKey.set(ctxKey, c);
      }
    }

    return Array.from(new Set(byKey.values()));
  }

  constructor() {
    const isCfWorker = isCloudflareWorkerRuntime();
    if (isCfWorker) {
      // Cloudflare Workers disallow global-scope fetch()/setTimeout() and have no writable disk;
      // initialize lean in-memory state and hydrate lazily on the first incoming API request.
      this.hasLocalDbFile = false;
      this.isFirestoreHydrated = false;
      this.data = JSON.parse(JSON.stringify(initialData));
      return;
    }

    this.ensureDataDir();
    this.data = this.loadData();
    const savedSyncMeta = Number((this.data?.settings as any)?._lastRemoteSyncMetaTime || 0);
    if (savedSyncMeta > 0) {
      this.lastRemoteSyncMetaTime = savedSyncMeta;
    }
    const isServerlessRuntime = Boolean(
      process.env.VERCEL ||
      process.env.Cloud ||
      process.env.AWS_LAMBDA_FUNCTION_NAME ||
      process.env.VERCEL_ENV
    );
    if (this.hasLocalDbFile && !isServerlessRuntime) {
      // Local JSON on disk is immediately authoritative; perform one lightweight sync_meta check (1 read unit) on boot
      // so unchanged containers never waste hundreds of read units re-downloading full blobs.
      this.isFirestoreHydrated = true;
      setTimeout(() => {
        this.ensureHydrated(false).catch(() => {});
        try {
          this.compactDatabase({ pointDays: 14, pointMinKeep: 120, homeworkDays: 7, attendanceDays: 60, auditKeep: 200, onlyIfNeeded: true });
        } catch {}
      }, 400);
    } else if (this.hasLocalDbFile && isServerlessRuntime) {
      // Serverless WITH bundled data/database.json: check sync_meta first (force=false) instead of downloading all blobs on every cold start
      this.isFirestoreHydrated = false;
      this.hydrationPromise = this.ensureHydrated(false);
    } else {
      // Blank ephemeral container without bundled DB: hydrate full DB from Firestore once before serving requests
      this.hasLocalDbFile = false;
      this.isFirestoreHydrated = false;
      this.hydrationPromise = this.ensureHydrated(false);
    }
  }

  public pruneStaleDeviceCommands(commands: any[]): any[] {
    if (!Array.isArray(commands) || commands.length === 0) return [];
    const now = Date.now();
    const maxPendingAgeMs = 24 * 60 * 60 * 1000;
    const maxDeliveredAgeMs = 2 * 60 * 60 * 1000;
    const filtered = commands.filter((cmd: any) => {
      if (!cmd) return false;
      const ts = new Date(cmd.deliveredAt || cmd.createdAt || cmd.timestamp || 0).getTime();
      if (!ts || Number.isNaN(ts)) return false;
      const age = now - ts;
      if (cmd.status && cmd.status !== 'pending') {
        return age <= maxDeliveredAgeMs;
      }
      return age <= maxPendingAgeMs;
    });
    return filtered.slice(-50);
  }

  public getArchivedPointTransactions(predicate?: (item: any) => boolean): any[] {
    try {
      if (!fs.existsSync(POINTS_ARCHIVE_FILE)) return [];
      const raw = fs.readFileSync(POINTS_ARCHIVE_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      const list = Array.isArray(parsed) ? parsed : [];
      return predicate ? list.filter(predicate) : list;
    } catch {
      return [];
    }
  }

  public syncAllTraineeStarsCounts(): number {
    let updated = 0;
    if (!Array.isArray(this.data.trainees)) return 0;
    for (const t of this.data.trainees) {
      if (!t) continue;
      const pts = Number(t.totalPoints !== undefined ? t.totalPoints : (t.points || 0));
      const stars = Math.max(0, Math.floor(pts / 10));
      if (t.starsCount !== stars || t.totalPoints !== pts || t.points !== pts) {
        t.totalPoints = pts;
        t.points = pts;
        t.starsCount = stars;
        updated++;
      }
    }
    return updated;
  }

  public archiveOldPointTransactions(days = 14, minActiveKeep = 120): { archivedCount: number; activeRemaining: number; totalArchived: number } {
    this.syncAllTraineeStarsCounts();
    const active = Array.isArray(this.data.pointTransactions) ? this.data.pointTransactions : [];
    if (active.length <= minActiveKeep) {
      const existingArchive = this.getArchivedPointTransactions();
      return { archivedCount: 0, activeRemaining: active.length, totalArchived: existingArchive.length };
    }

    const cutoffMs = Date.now() - Math.max(3, days) * 24 * 60 * 60 * 1000;
    const sorted = [...active].sort(
      (a: any, b: any) => new Date(b?.createdAt || 0).getTime() - new Date(a?.createdAt || 0).getTime()
    );

    const keep: any[] = [];
    const toArchive: any[] = [];
    for (let i = 0; i < sorted.length; i++) {
      const item = sorted[i];
      const ts = new Date(item?.createdAt || 0).getTime();
      if (i < minActiveKeep || (!ts ? i < minActiveKeep : (ts >= cutoffMs && i < minActiveKeep * 2))) {
        keep.push(item);
      } else {
        toArchive.push(item);
      }
    }

    if (toArchive.length === 0) {
      const existingArchive = this.getArchivedPointTransactions();
      return { archivedCount: 0, activeRemaining: active.length, totalArchived: existingArchive.length };
    }

    try {
      this.ensureDataDir();
      const existingArchive = this.getArchivedPointTransactions();
      const archMap = new Map<string, any>();
      for (const a of existingArchive) {
        if (a && a.id) archMap.set(a.id, a);
      }
      for (const a of toArchive) {
        if (a && a.id) archMap.set(a.id, a);
      }
      const mergedArchive = Array.from(archMap.values());
      const tmpArch = `${POINTS_ARCHIVE_FILE}.${process.pid}.${Date.now()}.tmp`;
      fs.writeFileSync(tmpArch, JSON.stringify(mergedArchive), 'utf-8');
      fs.renameSync(tmpArch, POINTS_ARCHIVE_FILE);

      // Update active ledger ONLY; NEVER alter trainee.totalPoints, trainee.points, or trainee.starsCount!
      this.data.pointTransactions = keep;
      this.scheduleLocalSave(300);
      return {
        archivedCount: toArchive.length,
        activeRemaining: keep.length,
        totalArchived: mergedArchive.length
      };
    } catch (err) {
      console.warn('[DB] pointTransactions archiving skipped:', err);
      return { archivedCount: 0, activeRemaining: active.length, totalArchived: 0 };
    }
  }

  public pruneOldHomeworkSubmissions(days = 7): { prunedCount: number; remainingCount: number; notesCount: number } {
    const active = Array.isArray(this.data.homeworkSubmissions) ? this.data.homeworkSubmissions : [];
    if (!Array.isArray(this.data.homeworkArchiveNotes)) {
      this.data.homeworkArchiveNotes = [];
    }
    if (active.length === 0) {
      return { prunedCount: 0, remainingCount: 0, notesCount: this.data.homeworkArchiveNotes.length };
    }

    const cutoffMs = Date.now() - Math.max(1, days) * 24 * 60 * 60 * 1000;
    const keep: any[] = [];
    const prunedNotes: any[] = [];
    const nowIso = new Date().toISOString();

    let mediaPurgedCount = 0;
    const isDataMedia = (val: unknown): val is string =>
      typeof val === 'string' && (val.startsWith('data:image') || val.startsWith('data:audio'));

    for (const sub of active) {
      if (!sub) continue;
      if (sub.status === 'graded' || sub.status === 'reviewed') {
        let freed = 0;
        for (const k of ['imageBase64', 'fileData', 'mediaBase64', 'photoBase64', 'submissionImage', 'audioBase64']) {
          if (typeof sub[k] === 'string' && sub[k].length > 0) {
            freed += sub[k].length;
            delete sub[k];
          }
        }
        for (const k of ['attachmentUrl', 'mediaUrl', 'imageUrl']) {
          if (isDataMedia(sub[k])) {
            freed += sub[k].length;
            sub[k] = '';
          }
        }
        for (const ak of ['pagesUrls', 'images', 'pageImages', 'attachments']) {
          if (Array.isArray(sub[ak]) && sub[ak].length > 0) {
            sub[ak] = sub[ak].filter((item: any) => {
              if (isDataMedia(item)) {
                freed += item.length;
                return false;
              }
              if (item && typeof item === 'object') {
                const payload = item.url || item.data || item.base64;
                if (isDataMedia(payload)) {
                  freed += payload.length;
                  return false;
                }
              }
              return true;
            });
          }
        }
        if (freed > 0) {
          sub.isImageArchived = true;
          sub.imagePurgedAt = nowIso;
          sub.purgedMediaBytes = (Number(sub.purgedMediaBytes) || 0) + freed;
          mediaPurgedCount++;
        }
      }
      const rawDate = sub.submittedAt || sub.createdAt || '';
      const ts = new Date(rawDate).getTime();
      if (!ts || Number.isNaN(ts) || ts < cutoffMs) {
        const gradeVal = sub.grade !== undefined && sub.grade !== null ? Number(sub.grade) : undefined;
        const maxVal = Number(sub.maxGrade || 100);
        const pctVal = sub.percentage !== undefined ? Number(sub.percentage) : (gradeVal !== undefined ? Math.round((gradeVal / maxVal) * 100) : undefined);
        const dateLabel = rawDate ? String(rawDate).split('T')[0] : 'غير محدد';
        const scorePart = gradeVal !== undefined ? `الدرجة: ${gradeVal}/${maxVal}${pctVal !== undefined ? ` (${pctVal}%)` : ''}` : 'تم التسليم';
        const ratingPart = sub.rating ? ` — التقدير: ${sub.rating}` : '';
        prunedNotes.push({
          id: sub.id,
          traineeId: sub.traineeId || sub.studentId || '',
          traineeCode: sub.traineeCode || sub.studentCode || '',
          traineeName: sub.traineeName || sub.studentName || '',
          taskTitle: sub.taskTitle || sub.lessonName || 'واجب وتقييم',
          courseName: sub.courseName || '',
          grade: gradeVal,
          maxGrade: maxVal,
          percentage: pctVal,
          rating: sub.rating || '',
          stars: sub.stars || undefined,
          pointsAwarded: sub.pointsAwarded || undefined,
          submittedAt: rawDate || nowIso,
          archivedAt: nowIso,
          note: `تم تسليم الواجب (${sub.taskTitle || sub.lessonName || 'واجب'}) بتاريخ ${dateLabel} — ${scorePart}${ratingPart} (ملخص محفوظ تلقائياً بعد مرور أسبوع).`
        });
      } else {
        keep.push(sub);
      }
    }

    if (prunedNotes.length === 0) {
      if (mediaPurgedCount > 0) this.scheduleLocalSave(300);
      return { prunedCount: 0, remainingCount: active.length, notesCount: this.data.homeworkArchiveNotes.length };
    }

    const noteMap = new Map<string, any>();
    for (const existingNote of this.data.homeworkArchiveNotes) {
      if (existingNote && existingNote.id) noteMap.set(existingNote.id, existingNote);
    }
    for (const n of prunedNotes) {
      if (n && n.id) noteMap.set(n.id, n);
    }
    this.data.homeworkArchiveNotes = Array.from(noteMap.values())
      .sort((a, b) => new Date(b.submittedAt || 0).getTime() - new Date(a.submittedAt || 0).getTime())
      .slice(0, 300);
    this.data.homeworkSubmissions = keep;
    this.scheduleLocalSave(300);

    return {
      prunedCount: prunedNotes.length,
      remainingCount: keep.length,
      notesCount: this.data.homeworkArchiveNotes.length
    };
  }

  public archiveOldAttendanceRecords(days = 60): { archivedCount: number; activeRemaining: number } {
    const active = Array.isArray(this.data.attendance) ? this.data.attendance : [];
    if (active.length === 0) return { archivedCount: 0, activeRemaining: 0 };

    if (!this.data.attendanceArchiveSummary || typeof this.data.attendanceArchiveSummary !== 'object') {
      this.data.attendanceArchiveSummary = {};
    }

    const cutoffMs = Date.now() - Math.max(14, days) * 24 * 60 * 60 * 1000;
    const keep: any[] = [];
    const toArchive: any[] = [];

    for (const rec of active) {
      if (!rec) continue;
      const ts = new Date(rec.date || rec.createdAt || 0).getTime();
      if (ts && !Number.isNaN(ts) && ts < cutoffMs) {
        toArchive.push(rec);
      } else {
        keep.push(rec);
      }
    }

    if (toArchive.length === 0) {
      return { archivedCount: 0, activeRemaining: active.length };
    }

    try {
      this.ensureDataDir();
      let existingArch: any[] = [];
      if (fs.existsSync(ATTENDANCE_ARCHIVE_FILE)) {
        try {
          const parsed = JSON.parse(fs.readFileSync(ATTENDANCE_ARCHIVE_FILE, 'utf-8'));
          if (Array.isArray(parsed)) existingArch = parsed;
        } catch {}
      }
      const archMap = new Map<string, any>();
      for (const item of existingArch) {
        if (item && item.id) archMap.set(item.id, item);
      }
      const newlyArchived: any[] = [];
      for (const rec of toArchive) {
        const key = rec.id || `${rec.traineeId}_${rec.date}`;
        if (!archMap.has(key)) {
          archMap.set(key, rec);
          newlyArchived.push(rec);
        }
      }
      const merged = Array.from(archMap.values());
      const tmp = `${ATTENDANCE_ARCHIVE_FILE}.${process.pid}.${Date.now()}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(merged), 'utf-8');
      fs.renameSync(tmp, ATTENDANCE_ARCHIVE_FILE);

      // Update lightweight numeric attendance counters per trainee
      for (const rec of newlyArchived) {
        const tid = rec.traineeId || rec.studentId;
        if (!tid) continue;
        if (!this.data.attendanceArchiveSummary[tid]) {
          this.data.attendanceArchiveSummary[tid] = { present: 0, absent: 0, late: 0, excused: 0, total: 0 };
        }
        const summary = this.data.attendanceArchiveSummary[tid];
        const st = String(rec.status || '').toLowerCase();
        if (st === 'present' || st === 'حاضر') summary.present += 1;
        else if (st === 'absent' || st === 'غائب') summary.absent += 1;
        else if (st === 'late' || st === 'متأخر') summary.late += 1;
        else if (st === 'excused' || st === 'معتذر') summary.excused += 1;
        summary.total += 1;
        if (rec.date && (!summary.lastArchivedDate || rec.date > summary.lastArchivedDate)) {
          summary.lastArchivedDate = rec.date;
        }
      }

      if (Array.isArray(this.data.trainees)) {
        for (const tr of this.data.trainees) {
          if (tr && tr.id && this.data.attendanceArchiveSummary[tr.id]) {
            tr.attendanceSummary = { ...this.data.attendanceArchiveSummary[tr.id] };
          }
        }
      }

      this.data.attendance = keep;
      this.scheduleLocalSave(300);
      return { archivedCount: toArchive.length, activeRemaining: keep.length };
    } catch (err) {
      console.warn('[DB] Attendance archiving skipped:', err);
      return { archivedCount: 0, activeRemaining: active.length };
    }
  }

  public trimAuditLogs(maxKeep = 200): number {
    if (!Array.isArray(this.data.auditLogs)) return 0;
    const before = this.data.auditLogs.length;
    if (before > maxKeep) {
      this.data.auditLogs = this.data.auditLogs.slice(0, maxKeep);
      return before - maxKeep;
    }
    return 0;
  }

  public compactDatabase(options?: {
    pointDays?: number;
    pointMinKeep?: number;
    homeworkDays?: number;
    attendanceDays?: number;
    auditKeep?: number;
    onlyIfNeeded?: boolean;
  }) {
    const pointDays = options?.pointDays ?? 14;
    const pointMinKeep = options?.pointMinKeep ?? 120;
    const homeworkDays = options?.homeworkDays ?? 7;
    const attendanceDays = options?.attendanceDays ?? 60;
    const auditKeep = options?.auditKeep ?? 200;

    const beforeBytes = fs.existsSync(DB_FILE) ? fs.statSync(DB_FILE).size : Buffer.byteLength(JSON.stringify(this.data));

    const starsSynced = this.syncAllTraineeStarsCounts();
    const hwRes = this.pruneOldHomeworkSubmissions(homeworkDays);
    const ptRes = (!options?.onlyIfNeeded || (this.data.pointTransactions?.length || 0) > 180)
      ? this.archiveOldPointTransactions(pointDays, pointMinKeep)
      : { archivedCount: 0, activeRemaining: this.data.pointTransactions?.length || 0, totalArchived: this.getArchivedPointTransactions().length };
    const attRes = this.archiveOldAttendanceRecords(attendanceDays);
    const auditTrimmed = this.trimAuditLogs(auditKeep);

    // Trim oversized notifications > 80 and stale device commands
    if (Array.isArray(this.data.notifications) && this.data.notifications.length > 80) {
      this.data.notifications = this.data.notifications.slice(0, 80);
    }
    if (Array.isArray((this.data as any).deviceCommands)) {
      (this.data as any).deviceCommands = this.pruneStaleDeviceCommands((this.data as any).deviceCommands);
    }

    if (!options?.onlyIfNeeded || starsSynced > 0 || hwRes.prunedCount > 0 || ptRes.archivedCount > 0 || attRes.archivedCount > 0 || auditTrimmed > 0) {
      this.saveDataDirect(this.data, true, true).catch(() => {});
    }

    const afterBytes = fs.existsSync(DB_FILE) ? fs.statSync(DB_FILE).size : Buffer.byteLength(JSON.stringify(this.data));
    return {
      beforeKB: Math.round((beforeBytes / 1024) * 10) / 10,
      afterKB: Math.round((afterBytes / 1024) * 10) / 10,
      savedKB: Math.max(0, Math.round(((beforeBytes - afterBytes) / 1024) * 10) / 10),
      starsSynced,
      homeworkPruned: hwRes.prunedCount,
      homeworkArchiveNotesCount: hwRes.notesCount,
      pointsArchived: ptRes.archivedCount,
      pointsActiveRemaining: ptRes.activeRemaining,
      attendanceArchived: attRes.archivedCount,
      attendanceActiveRemaining: attRes.activeRemaining,
      auditLogsTrimmed: auditTrimmed
    };
  }

  private dirtyCollections = new Set<string>();
  private pendingWallSync = false;
  private dirtyFlushTimer: NodeJS.Timeout | null = null;
  private dirtyFlushRetryTimer: NodeJS.Timeout | null = null;
  private dirtyFlushRetryCount = 0;
  private dirtyFlushPromise: Promise<{ flushed: string[]; failed: string[]; totalWrites: number }> | null = null;
  private hasHydratedFromD1 = false;
  private lastD1SyncTime = 0;
  private lastD1CheckTime = 0;
  private d1CollectionTimestamps: Record<string, number> = {};

  public isHydrated(): boolean {
    return this.isFirestoreHydrated || this.hasHydratedFromD1;
  }

  public hasRealData(): boolean {
    if (this.hasHydratedFromD1 && !isMinimalSeedDataForD1(this.data)) return true;
    if (this.hasSyncedDeltasSinceBoot && !isMinimalSeedDataForD1(this.data)) return true;
    const traineesCount = Array.isArray(this.data?.trainees) ? this.data.trainees.length : 0;
    const examsCount = Array.isArray(this.data?.exams) ? this.data.exams.length : 0;
    const paymentsCount = Array.isArray(this.data?.payments) ? this.data.payments.length : 0;
    const wallCount = Array.isArray((this.data as any)?.wallPosts) ? (this.data as any).wallPosts.length : 0;
    return traineesCount > 3 || examsCount > 3 || paymentsCount > 2 || wallCount > 2;
  }

  public markHydratedFromRestore(): void {
    this.isFirestoreHydrated = true;
    this.hasSyncedDeltasSinceBoot = true;
    if (isCloudflareD1Available()) {
      this.hasHydratedFromD1 = true;
    }
  }

  public async persistToPrimaryD1(full = false, source = 'mutation', collections?: string[]): Promise<boolean> {
    if (!isCloudflareD1Available()) return false;
    const now = Date.now();
    if (this.data?.settings) {
      (this.data.settings as any)._lastDbUpdatedAt = now;
      if (source.includes('restore') || source.includes('migrate')) {
        (this.data.settings as any)._lastRestoredAt = new Date(now).toISOString();
      }
    }
    const res = full
      ? await saveFullDbToD1(this.data as any, now, source)
      : await saveCollectionsToD1(this.data as any, collections || [], now, source);
    if (res.ok && res.saved.length > 0) {
      this.lastD1SyncTime = Math.max(this.lastD1SyncTime, now);
      this.lastD1CheckTime = now;
      for (const col of res.saved) {
        this.d1CollectionTimestamps[col] = now;
      }
      if (!isMinimalSeedDataForD1(this.data)) {
        this.hasHydratedFromD1 = true;
        this.isFirestoreHydrated = true;
        this.hasSyncedDeltasSinceBoot = true;
      }
    }
    return res.ok;
  }

  public getDirtyCollections(): string[] {
    return Array.from(this.dirtyCollections);
  }

  public markWallSyncPending() {
    this.pendingWallSync = true;
    this.scheduleDirtyFlushRetry();
  }

  private scheduleDirtyFlushRetry() {
    if (this.dirtyFlushRetryTimer) {
      clearTimeout(this.dirtyFlushRetryTimer);
      this.dirtyFlushRetryTimer = null;
    }
    if (this.dirtyCollections.size === 0) {
      this.dirtyFlushRetryCount = 0;
      return;
    }
    if (this.dirtyFlushRetryCount >= 12 || isFirestoreWriteBlocked()) {
      return;
    }
    const isServerlessRuntime = Boolean(process.env.Cloud || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.VERCEL_ENV);
    if (isServerlessRuntime) return;
    const delayMs = Math.min(60000, Math.round(12000 * Math.pow(1.5, Math.min(this.dirtyFlushRetryCount, 4))));
    this.dirtyFlushRetryTimer = setTimeout(() => {
      this.dirtyFlushRetryTimer = null;
      this.flushDirtyCollectionsToCloud().catch(() => {});
    }, delayMs);
  }

  public async flushCollectionsNow(collections: string[]): Promise<{ ok: boolean; flushed: string[]; failed: string[] }> {
    const valid = (collections || []).filter(c => c && CORE_COLLECTION_SET.has(c));
    if (valid.length === 0) return { ok: true, flushed: [], failed: [] };
    for (const c of valid) {
      this.dirtyCollections.add(c);
    }
    this.dirtyFlushRetryCount = 0;
    if (this.dirtyFlushTimer) {
      clearTimeout(this.dirtyFlushTimer);
      this.dirtyFlushTimer = null;
    }
    const res = await this.flushDirtyCollectionsToCloud();
    return { ok: res.failed.length === 0, flushed: res.flushed, failed: res.failed };
  }

  public async markCollectionsDirty(collections: string[], immediate = false): Promise<boolean> {
    const valid = (collections || []).filter(c =>
      c && (
        CORE_COLLECTION_SET.has(c) ||
        c === 'notifications' ||
        c === 'wallPosts' ||
        c === 'deletedCourseIds' ||
        c === 'deletedGroupIds' ||
        c === 'deletedProgramIds' ||
        c === 'deletedTraineeIds' ||
        c === 'examBroadcastReports'
      )
    );
    if (valid.length === 0) return true;

    // PRIMARY ON CLOUDFLARE WORKERS: persist changed collections directly to Cloudflare D1 immediately!
    // Firebase Firestore stays strictly as a lightweight hot failover backup for critical records (exams, parents, trainees, finance).
    if (isCloudflareD1Available()) {
      const CRITICAL_FAILOVER_SET = new Set([
        'trainees', 'groups', 'courses', 'programs', 'exams', 'questions', 'examResults',
        'sessionGrades', 'attendance', 'assignments', 'homeworkSubmissions',
        'payments', 'expenses', 'trainerSettlements', 'ownerWithdrawals',
        'certificates', 'notifications', 'settings', 'users', 'trainers', 'branches',
        'deletedCourseIds', 'deletedGroupIds', 'deletedProgramIds', 'examBroadcastReports'
      ]);
      const colsWithSettings = valid.includes('settings') ? valid : [...valid, 'settings'];
      const d1Ok = await this.persistToPrimaryD1(false, immediate ? 'mutation_immediate' : 'mutation', colsWithSettings).catch(() => false);
      if (!isFirestoreWriteBlocked()) {
        // On D1 outage, fail over ALL changed core collections immediately (synchronously).
        // On D1 healthy, mirror ONLY critical records asynchronously to preserve Firestore quota.
        const colsToMirror = !d1Ok
          ? valid.filter((c) => CORE_COLLECTION_SET.has(c))
          : valid.filter((c) => CORE_COLLECTION_SET.has(c) && CRITICAL_FAILOVER_SET.has(c));
        for (const c of colsToMirror) {
          this.dirtyCollections.add(c);
        }
        if (this.dirtyCollections.size > 0) {
          if (!d1Ok) {
            console.warn('[DB] Cloudflare D1 write failed — failing over immediately to Firebase Firestore backup');
            this.recordSmartStorageAlert(
              'd1_failover_to_firestore',
              'تحويل تلقائي احتياطي إلى Firebase Firestore',
              'تعذّرت الكتابة مؤقتاً على Cloudflare D1، فتم التحويل التلقائي الفوري إلى Firebase لحماية البيانات والاختبارات.',
              'system'
            );
            await this.flushDirtyCollectionsToCloud().catch(() => ({ flushed: [], failed: [], totalWrites: 0 }));
          } else {
            if ((this as any)._inD1FailoverState) {
              (this as any)._inD1FailoverState = false;
              this.recordSmartStorageAlert(
                'd1_recovered',
                'عودة Cloudflare D1 للعمل كقاعدة أساسية',
                'استعادت قاعدة Cloudflare D1 (nagah) الاتصال بنجاح وعادت لاستقبال التحديثات الأساسية.',
                'system'
              );
            }
            scheduleCloudflareBackgroundTask(this.flushDirtyCollectionsToCloud().catch(() => ({ flushed: [], failed: [], totalWrites: 0 })));
          }
        }
      } else if (!d1Ok) {
        this.recordSmartStorageAlert(
          'dual_cloud_pressure',
          'ضغط على السحابة — العمل عبر الذاكرة/النسخة المحلية',
          'تعذّر الوصول لـ Cloudflare D1 مع بلوغ حد Firebase اليومي؛ البيانات محفوظة مؤقتاً محلياً وستتم مزامنتها تلقائياً عند التعافي.',
          'system'
        );
      }
      return d1Ok;
    }

    for (const c of valid) {
      if (CORE_COLLECTION_SET.has(c)) this.dirtyCollections.add(c);
    }
    this.dirtyFlushRetryCount = 0;

    // Ephemeral serverless functions (Cloud / AWS Lambda) AND immediate financial mutations
    // flush synchronously right away so finances are persisted both locally and on Cloud Firestore immediately.
    const isEphemeralServerless = Boolean(
      process.env.Cloud ||
      process.env.AWS_LAMBDA_FUNCTION_NAME ||
      process.env.VERCEL_ENV
    );
    const FINANCE_IMMEDIATE_SET = new Set(['payments', 'expenses', 'trainerSettlements', 'ownerWithdrawals']);
    const hasImmediateFinance = immediate && valid.some(c => FINANCE_IMMEDIATE_SET.has(c));

    if (isEphemeralServerless || hasImmediateFinance) {
      if (this.dirtyFlushTimer) {
        clearTimeout(this.dirtyFlushTimer);
        this.dirtyFlushTimer = null;
      }
      const res = await this.flushDirtyCollectionsToCloud();
      return res.failed.length === 0;
    }

    // Quota-smart coalesced batching on Cloud Run and local desktop dev (2.5s for urgent, 12s for normal)
    const coalesceMs = immediate ? 2500 : 12000;
    if (this.dirtyFlushTimer) {
      clearTimeout(this.dirtyFlushTimer);
    }
    this.dirtyFlushTimer = setTimeout(() => {
      this.dirtyFlushTimer = null;
      this.flushDirtyCollectionsToCloud().catch(() => {});
    }, coalesceMs);
    return true;
  }

  public async flushDirtyCollectionsToCloud(): Promise<{ flushed: string[]; failed: string[]; totalWrites: number }> {
    if (this.dirtyFlushTimer) {
      clearTimeout(this.dirtyFlushTimer);
      this.dirtyFlushTimer = null;
    }
    if (this.dirtyFlushRetryTimer) {
      clearTimeout(this.dirtyFlushRetryTimer);
      this.dirtyFlushRetryTimer = null;
    }
    if (this.dirtyCollections.size === 0 && !this.pendingWallSync) {
      this.dirtyFlushRetryCount = 0;
      return { flushed: [], failed: [], totalWrites: 0 };
    }
    if (this.dirtyFlushPromise) {
      await this.dirtyFlushPromise.catch(() => {});
      if (this.dirtyCollections.size === 0 && !this.pendingWallSync) {
        return { flushed: [], failed: [], totalWrites: 0 };
      }
    }

    const toFlush = Array.from(this.dirtyCollections);
    this.dirtyCollections.clear();
    const shouldFlushWall = this.pendingWallSync;

    this.dirtyFlushPromise = (async () => {
      const flushed: string[] = [];
      const failed: string[] = [];
      const memData = this.data as any;

      for (const col of toFlush) {
        if (memData[col] === undefined) continue;
        try {
          // Enforce domain quota partition budgets (bypassQuotaPartition = false)
          const ok = await saveCollectionToFirestore(col, memData[col], false, true, false);
          if (ok) {
            flushed.push(col);
          } else {
            failed.push(col);
            this.dirtyCollections.add(col);
          }
        } catch {
          failed.push(col);
          this.dirtyCollections.add(col);
        }
      }

      if (shouldFlushWall) {
        try {
          const wallOk = await syncWallPostsBatchToFirestore({
            posts: Array.isArray(memData.wallPosts) ? memData.wallPosts : [],
            deletedPostIds: Array.isArray(memData.deletedWallPostIds) ? memData.deletedWallPostIds : [],
            wallSettings: memData.settings?.wallProfile
          });
          if (wallOk) {
            this.pendingWallSync = false;
            flushed.push('wall_live_delta');
          } else {
            failed.push('wall_live_delta');
          }
        } catch {
          failed.push('wall_live_delta');
        }
      }

      if (flushed.length > 0) {
        await updateSyncMetaHeartbeat(flushed, flushed[flushed.length - 1]).catch(() => {});
        const now = Date.now();
        this.lastRemoteSyncMetaTime = Math.max(this.lastRemoteSyncMetaTime, now);
        if (this.data?.settings) {
          (this.data.settings as any)._lastRemoteSyncMetaTime = this.lastRemoteSyncMetaTime;
        }
      }
      localFirstSyncEngine.markCollectionsSynced(flushed, failed, 'dirty_flush');

      if (failed.length > 0 || this.dirtyCollections.size > 0 || this.pendingWallSync) {
        this.dirtyFlushRetryCount++;
        this.scheduleDirtyFlushRetry();
      } else {
        this.dirtyFlushRetryCount = 0;
      }

      return { flushed, failed, totalWrites: flushed.length + (flushed.length > 0 ? 1 : 0) };
    })();

    try {
      return await this.dirtyFlushPromise;
    } finally {
      this.dirtyFlushPromise = null;
    }
  }

  public async ensureHydrated(force = false): Promise<void> {
    const now = Date.now();
    const isServerlessRuntime = Boolean(
      isCloudflareWorkerRuntime() ||
      process.env.VERCEL ||
      process.env.Cloud ||
      process.env.AWS_LAMBDA_FUNCTION_NAME ||
      process.env.VERCEL_ENV
    );

    // =========================================================================
    // CLOUDFLARE D1 PRIMARY HYDRATION (Zero Firestore 35-doc cold-boot storms!)
    // =========================================================================
    if (isCloudflareD1Available()) {
      // Warm isolate incremental sync: check tiny timestamp map every 10s (or on force)
      if (this.hasHydratedFromD1 && !isMinimalSeedDataForD1(this.data)) {
        const D1_REFRESH_MS = force ? 1500 : 10000;
        if (now - this.lastD1CheckTime < D1_REFRESH_MS) {
          return;
        }
        this.lastD1CheckTime = now;
        try {
          const tsMap = await loadD1CollectionTimestamps();
          if (tsMap) {
            const changed = Object.entries(tsMap)
              .filter(([name, ts]) => ts > (this.d1CollectionTimestamps[name] || 0))
              .map(([name]) => name);
            if (changed.length > 0) {
              const updatedCols = await loadSelectedCollectionsFromD1(changed);
              if (updatedCols) {
                for (const [colName, entry] of Object.entries(updatedCols)) {
                  if (colName === 'trainees' && Array.isArray(entry.value) && entry.value.length <= 5 && Array.isArray(this.data.trainees) && this.data.trainees.length > 5) {
                    continue;
                  }
                  (this.data as any)[colName] = entry.value;
                  this.d1CollectionTimestamps[colName] = entry.updatedAt;
                  if (entry.updatedAt > this.lastD1SyncTime) this.lastD1SyncTime = entry.updatedAt;
                }
                if (Array.isArray(this.data.users)) {
                  for (const u of this.data.users as any[]) {
                    if (u && u.id && typeof u.passwordHash === 'string' && u.passwordHash) {
                      userPasswordMap[u.id] = u.passwordHash;
                    }
                  }
                }
              }
            }
          }
        } catch {}
        return;
      }

      // Cold isolate boot: load entire authoritative database from Cloudflare D1 in 1 fast SQL query
      // and verify against local disk/vault + 1-read Firestore sync_meta so the newest real dataset always wins.
      const D1_COLD_COOLDOWN_MS = force ? 2000 : 5000;
      if (!this.hasHydratedFromD1 && this.lastD1CheckTime > 0 && now - this.lastD1CheckTime < D1_COLD_COOLDOWN_MS) {
        return;
      }
      if (this.hydrationPromise) {
        return this.hydrationPromise;
      }

      this.lastD1CheckTime = now;
      this.hydrationPromise = (async () => {
        try {
          const preloadedLocalReal = !isMinimalSeedDataForD1(this.data);
          const preloadedLocalTs = Number((this.data?.settings as any)?._lastDbUpdatedAt || 0);
          const d1Res = await loadFullDbFromD1().catch(() => null);

          if (d1Res && d1Res.found && d1Res.hasRealData) {
            let chosenData: any = { ...initialData, ...d1Res.data };
            let chosenTs = d1Res.updatedAt || Date.now();
            let promotedFrom: string | null = null;

            // If running with writable disk/vault and local disk already has strictly newer real data, promote it to D1
            if (preloadedLocalReal && preloadedLocalTs > chosenTs + 5000) {
              chosenData = { ...initialData, ...this.data };
              chosenTs = preloadedLocalTs;
              promotedFrom = 'local_disk_newer';
            }
            // ZERO-READ POLICY: When Cloudflare D1 already has real data, NEVER read Firebase Firestore on cold boot.
            // Firestore acts strictly as a write-only hot backup mirror + outage failover when D1 is empty or unreachable.

            if (Array.isArray(chosenData.users)) {
              for (const defaultUser of initialData.users) {
                if (!chosenData.users.some((u: any) => u && String(u.username || '').toLowerCase() === defaultUser.username.toLowerCase())) {
                  chosenData.users.push({ ...defaultUser });
                }
              }
              for (const u of chosenData.users) {
                if (u && u.id && typeof u.passwordHash === 'string' && u.passwordHash) {
                  userPasswordMap[u.id] = u.passwordHash;
                }
              }
            }
            reconcileTraineeIntegrity(chosenData);
            this.purgeObsoleteDemoRecords(chosenData);
            this.data = chosenData;
            if (promotedFrom) {
              await saveFullDbToD1(this.data as any, chosenTs, promotedFrom).catch(() => {});
            }
            this.hasHydratedFromD1 = true;
            this.isFirestoreHydrated = true;
            this.hasSyncedDeltasSinceBoot = true;
            this.lastD1SyncTime = chosenTs;
            this.d1CollectionTimestamps = d1Res.collectionTimestamps || {};
            return;
          }

          // D1 is brand-new / empty / minimal seed:
          // 1) Promote real local disk/vault data first if available (zero Firestore cost!)
          if (preloadedLocalReal) {
            const migrateLocalTs = preloadedLocalTs || Date.now();
            reconcileTraineeIntegrity(this.data);
            this.purgeObsoleteDemoRecords(this.data);
            await saveFullDbToD1(this.data as any, migrateLocalTs, 'local_disk_auto_migrate').catch(() => {});
            this.hasHydratedFromD1 = true;
            this.isFirestoreHydrated = true;
            this.hasSyncedDeltasSinceBoot = true;
            this.lastD1SyncTime = migrateLocalTs;
            return;
          }

          // 2) D1 is empty OR experiencing an outage: seamlessly fail over to Firebase Firestore (if read quota is open)
          if (!isFirestoreReadBlocked()) {
            const remoteData = await loadFullDbFromFirestore().catch(() => null);
            if (remoteData && Object.keys(remoteData).length > 0 && !isMinimalSeedDataForD1(remoteData)) {
              const mergedInit: any = { ...initialData, ...remoteData };
              reconcileTraineeIntegrity(mergedInit);
              this.purgeObsoleteDemoRecords(mergedInit);
              this.data = mergedInit;
              const migrateTs = Date.now();
              if (this.data?.settings) {
                (this.data.settings as any)._lastDbUpdatedAt = migrateTs;
                (this.data.settings as any)._lastRestoredAt = new Date(migrateTs).toISOString();
              }
              const d1SyncRes = await saveFullDbToD1(this.data as any, migrateTs, d1Res === null ? 'firestore_outage_failover' : 'firestore_auto_migrate').catch(() => ({ ok: false }));
              // Only mark D1 hydrated if D1 actually accepted the write; otherwise keep retrying D1 automatically while serving live Firestore data!
              this.hasHydratedFromD1 = Boolean(d1SyncRes?.ok);
              this.isFirestoreHydrated = true;
              this.hasSyncedDeltasSinceBoot = true;
              if (d1SyncRes?.ok) {
                this.lastD1SyncTime = migrateTs;
              } else {
                console.warn('[DB] Serving critical data via Firebase Firestore hot failover until Cloudflare D1 recovers.');
                this.recordSmartStorageAlert(
                  'd1_cold_boot_failover',
                  'تشغيل احتياطي تلقائي عبر Firebase Firestore',
                  'تم تحميل بيانات المنصة الكاملة من النسخة الاحتياطية Firebase Firestore لحين تعافي Cloudflare D1.',
                  'system'
                );
              }
            }
          } else if (d1Res === null && !preloadedLocalReal) {
            this.recordSmartStorageAlert(
              'd1_and_firestore_unavailable',
              'تنبيه: تعذّر الاتصال بـ D1 وبلغت كوتا قراءة Firebase الحد اليومي',
              'يُرجى التحقق من اتصال Cloudflare D1 أو الانتظار حتى تجدد كوتا قراءة Firebase أو استخدام نسخة Google Drive الاحتياطية.',
              'system'
            );
          }
        } catch (err) {
          console.warn('[DB] Cloudflare D1 hydration notice:', err);
        } finally {
          this.hydrationPromise = null;
        }
      })();
      return this.hydrationPromise;
    }

    if (isFirestoreReadBlocked()) {
      // Even when daily READ quota is exhausted, opportunistically flush pending zero-read writes if writes are open
      if ((this.dirtyCollections.size > 0 || this.pendingWallSync) && !isFirestoreWriteBlocked()) {
        this.flushDirtyCollectionsToCloud().catch(() => {});
      }
      // If we are still on the minimal 3-trainee fallback seed and running on a Node disk runtime,
      // periodically re-scan local database/backup files so a restored backup is picked up automatically without restart.
      if (!this.hasRealData() && !isCloudflareWorkerRuntime() && !isCloudflareD1Available()) {
        const lastScanMs = (this as any)._lastDiskFallbackScanMs || 0;
        if (now - lastScanMs > 10 * 1000) {
          (this as any)._lastDiskFallbackScanMs = now;
          try {
            const candidates: Array<{ filePath: string; label: string }> = [
              { filePath: DB_FILE, label: 'DB_FILE' },
              { filePath: BACKUP_FILE, label: 'BACKUP_FILE' },
              ...this.getLocalNagahBackupCandidates()
            ];
            if (fs.existsSync(BACKUPS_DIR)) {
              const backupFiles = fs
                .readdirSync(BACKUPS_DIR)
                .filter((f) => f.endsWith('.json'))
                .sort()
                .reverse()
                .slice(0, 5);
              for (const bf of backupFiles) {
                candidates.push({ filePath: path.join(BACKUPS_DIR, bf), label: `BACKUPS_DIR/${bf}` });
              }
            }
            const hasRicherOnDisk = candidates.some(({ filePath, label }) => {
              const parsed = this.tryParseDatabaseCandidate(filePath, label);
              return Boolean(parsed && !isMinimalSeedDataForD1(parsed));
            });
            if (hasRicherOnDisk) {
              const reloaded = this.loadData();
              if (!isMinimalSeedDataForD1(reloaded)) {
                this.data = reloaded;
                this.hasLocalDbFile = true;
                this.hasSyncedDeltasSinceBoot = true;
                console.log(
                  `[DB SafeGuard] Recovered real dataset from local disk while Firestore read-blocked (${Array.isArray(reloaded.trainees) ? reloaded.trainees.length : 0} trainees).`
                );
              }
            }
          } catch (scanErr) {
            console.warn('[DB SafeGuard] Local disk backup rescan notice:', scanErr);
          }
        }
      }
      // Do NOT mark initialData as hydrated when Firestore read is blocked on cold boot;
      // this allows automatic recovery the moment quota resets or a backup is restored.
      return;
    }
    // Protect recent local mutations against immediate stale reads from background replication
    if (!force && this.hasSyncedDeltasSinceBoot && now - this.lastLocalMutationTime < 3000) {
      return;
    }

    // Backoff after a failed cold-boot hydration attempt (prevents per-request Firestore storms while still allowing recovery)
    const COLD_RETRY_COOLDOWN_MS = force ? 8 * 1000 : 15 * 1000;
    if (!this.isFirestoreHydrated && this.lastHydrationAttemptTime > 0 && (now - this.lastHydrationAttemptTime < COLD_RETRY_COOLDOWN_MS)) {
      return;
    }

    // Cooldown for forced syncs (30s) when already hydrated so repeated clicks or ?fresh=true never storm Firestore
    const FORCE_COOLDOWN_MS = 30 * 1000;
    if (force && this.isFirestoreHydrated && this.hasSyncedDeltasSinceBoot && (now - this.lastHydrationTime < FORCE_COOLDOWN_MS)) {
      return;
    }

    // Lightweight 1-doc sync_meta heartbeat (60 min on Desktop/LAN with local DB, 15 min on containers, 10 min on serverless) to preserve 50K daily read-unit cap
    const CACHE_TTL_MS =
      !isServerlessRuntime && this.hasLocalDbFile && this.hasRealData()
        ? 60 * 60 * 1000
        : isServerlessRuntime
        ? 10 * 60 * 1000
        : 15 * 60 * 1000;
    if (!force && this.isFirestoreHydrated && this.hasSyncedDeltasSinceBoot && (now - this.lastHydrationTime < CACHE_TTL_MS)) {
      return;
    }
    if (this.hydrationPromise) {
      return this.hydrationPromise;
    }

    this.lastHydrationAttemptTime = now;
    this.hydrationPromise = (async () => {
      this.lastHydrationTime = Date.now();
      try {
        // Opportunistically push any pending failed dirty collections before pulling remote state
        if ((this.dirtyCollections.size > 0 || this.pendingWallSync) && !isFirestoreWriteBlocked()) {
          await this.flushDirtyCollectionsToCloud().catch(() => {});
        }

        // Fast sync: ALWAYS check 1-doc sync_meta heartbeat first
        const meta = await getSyncMeta();
        const remoteTime = meta?.updatedAt || 0;

        // If local DB file already matches or beats remote sync_meta timestamp, skip cold-boot read storm!
        if (this.hasLocalDbFile && !force && (!remoteTime || remoteTime <= this.lastRemoteSyncMetaTime)) {
          this.hasSyncedDeltasSinceBoot = true;
          this.isFirestoreHydrated = true;
          return;
        }

        // Even on force=true, if container is already hydrated and Firestore sync_meta has NOT advanced, stop at 1 read unit!
        if (this.isFirestoreHydrated && this.hasSyncedDeltasSinceBoot && remoteTime > 0 && remoteTime <= this.lastRemoteSyncMetaTime) {
          return;
        }

        // Fast delta-only hydration when local/bundled disk already has the DB or container is already hydrated
        if (this.hasLocalDbFile || this.isFirestoreHydrated) {
          let changedDocs: Set<string> | undefined;
          const traineesBaseVer = Number(meta?.colVersions?.trainees || 0);
          const effectiveSinceTime = Math.max(this.lastRemoteSyncMetaTime, 0);

          if (effectiveSinceTime > 0 && meta?.colVersions && Object.keys(meta.colVersions).length > 0) {
            // Strict diff-only reads (even when force=true) — only fetch delta docs newer than lastRemoteSyncMetaTime
            const deltaKeys = Object.keys(meta.colVersions).filter(k => k.endsWith('_delta') || k.startsWith('tpts_'));
            const syncDeltasVer = Number(meta.colVersions.sync_deltas || 0);
            changedDocs = new Set<string>();
            const freshTpts: Array<[string, number]> = [];
            for (const dk of deltaKeys) {
              const ver = Number(meta.colVersions[dk] || 0);
              if (dk.startsWith('tpts_')) {
                if (ver > Math.max(effectiveSinceTime, traineesBaseVer)) {
                  freshTpts.push([dk, ver]);
                }
              } else if (ver > effectiveSinceTime) {
                changedDocs.add(dk);
              }
            }
            // Cap direct per-student point docs to 25 newest to prevent read-unit spikes
            freshTpts.sort((a, b) => b[1] - a[1]);
            for (const [dk] of freshTpts.slice(0, 25)) {
              changedDocs.add(dk);
            }
            if (syncDeltasVer > effectiveSinceTime && !meta.colVersions.wall_live_delta) {
              changedDocs.add('wall_live_delta');
              changedDocs.add('certificates_live_delta');
            }
          } else if (meta?.colVersions && Object.keys(meta.colVersions).length > 0) {
            // Cold-boot when lastRemoteSyncMetaTime === 0: only fetch standard deltas + tpts_* NEWER than trainees base snapshot
            const freshTpts = Object.entries(meta.colVersions)
              .filter(([k, v]) => k.startsWith('tpts_') && Number(v || 0) > traineesBaseVer)
              .sort((a, b) => Number(b[1] || 0) - Number(a[1] || 0))
              .slice(0, 25)
              .map(([k]) => k);
            changedDocs = new Set<string>([
              'trainee_points_delta',
              'points_batch_delta',
              'pt_live_delta',
              'trainees_live_delta',
              'payments_live_delta',
              'attendance_live_delta',
              'grades_live_delta',
              'wall_live_delta',
              'certificates_live_delta',
              'profiles_live_delta',
              'notifications_live_delta',
              ...freshTpts
            ]);
          }
          const [deltas, remoteDeletedIds] = await Promise.all([
            loadLiveDeltasFromFirestore(changedDocs),
            (!this.hasSyncedDeltasSinceBoot || Number(meta?.colVersions?.deletedTraineeIds || 0) > this.lastRemoteSyncMetaTime)
              ? loadCollectionFromFirestore('deletedTraineeIds').catch(() => null)
              : Promise.resolve(null)
          ]);
          let deltaApplied = false;
          if (Array.isArray(remoteDeletedIds)) {
            const combinedDel = Array.from(new Set([
              ...(Array.isArray((this.data as any).deletedTraineeIds) ? (this.data as any).deletedTraineeIds : []),
              ...remoteDeletedIds
            ].filter(Boolean)));
            if (combinedDel.length !== ((this.data as any).deletedTraineeIds || []).length) {
              (this.data as any).deletedTraineeIds = combinedDel;
              deltaApplied = true;
            }
          }
          const deletedTraineeSet = new Set(Array.isArray((this.data as any).deletedTraineeIds) ? (this.data as any).deletedTraineeIds : []);
          if (deletedTraineeSet.size > 0 && Array.isArray(this.data.trainees)) {
            const beforeLen = this.data.trainees.length;
            this.data.trainees = this.data.trainees.filter((t: any) => t && !deletedTraineeSet.has(t.id));
            if (this.data.trainees.length !== beforeLen) deltaApplied = true;
          }
          if (Array.isArray(deltas.traineesDelta) && deltas.traineesDelta.length > 0 && Array.isArray(this.data.trainees)) {
            const tMap = new Map(this.data.trainees.map((t: any) => [t.id, t]));
            for (const dt of deltas.traineesDelta) {
              if (dt && dt.id && !deletedTraineeSet.has(dt.id)) {
                const prev = tMap.get(dt.id);
                const prevTime = new Date(prev?.updatedAt || prev?.createdAt || 0).getTime();
                const dtTime = new Date(dt.updatedAt || dt.createdAt || 0).getTime();
                if (!prev || dtTime >= prevTime) {
                  const higherPaid = Math.max(Number(prev?.paidAmount || 0), Number(dt.paidAmount || 0));
                  const locPts = Number(prev?.totalPoints !== undefined ? prev.totalPoints : (prev?.points || 0));
                  const dtPts = Number(dt.totalPoints !== undefined ? dt.totalPoints : (dt.points || 0));
                  // Do not let a stale trainee delta reduce points unless remote timestamp is strictly newer
                  const bestPts = dtTime > prevTime ? dtPts : Math.max(locPts, dtPts);
                  tMap.set(dt.id, prev ? { ...prev, ...dt, paidAmount: higherPaid, totalPoints: bestPts, points: bestPts } : dt);
                  deltaApplied = true;
                }
              }
            }
            this.data.trainees = this.deduplicateTrainees(Array.from(tMap.values()));
          }
          if (deltas.traineePointsOverrides && Object.keys(deltas.traineePointsOverrides).length > 0 && Array.isArray(this.data.trainees)) {
            this.data.trainees = this.data.trainees.map((t: any) => {
              const pDelta = deltas.traineePointsOverrides?.[t.id];
              if (!pDelta) return t;
              const remTime = new Date(pDelta.updatedAt || 0).getTime();
              const locTime = new Date(t.updatedAt || 0).getTime();
              const pPts = Number(pDelta.totalPoints !== undefined ? pDelta.totalPoints : (pDelta.points || 0));
              const locPts = Number(t.totalPoints !== undefined ? t.totalPoints : (t.points || 0));
              if (remTime > locTime || (!this.hasSyncedDeltasSinceBoot && remTime === locTime && pPts !== locPts) || (remTime === locTime && pPts > locPts)) {
                deltaApplied = true;
                return { ...t, totalPoints: pPts, points: pPts, updatedAt: pDelta.updatedAt || t.updatedAt };
              }
              return t;
            });
          }
          if (Array.isArray(deltas.ptDelta) && deltas.ptDelta.length > 0) {
            const existingIds = new Set((this.data.pointTransactions || []).map((p: any) => p.id));
            const freshPts = deltas.ptDelta.filter((p: any) => p && p.id && !existingIds.has(p.id));
            if (freshPts.length > 0) {
              this.data.pointTransactions = [...freshPts, ...(this.data.pointTransactions || [])];
              deltaApplied = true;
            }
          }
          if (deltas.paymentsDelta && (deltas.paymentsDelta.items.length > 0 || deltas.paymentsDelta.deletedIds.length > 0)) {
            const deletedSet = new Set(deltas.paymentsDelta.deletedIds || []);
            const nextPayments = (this.data.payments || []).filter((p: any) => !deletedSet.has(p.id));
            const pMap = new Map(nextPayments.map((p: any) => [p.id, p]));
            for (const dp of deltas.paymentsDelta.items) {
              if (dp && dp.id && !deletedSet.has(dp.id)) {
                pMap.set(dp.id, dp);
              }
            }
            this.data.payments = Array.from(pMap.values());
            deltaApplied = true;
          }
          if (deltas.attendanceDelta && (deltas.attendanceDelta.items.length > 0 || deltas.attendanceDelta.deletedIds.length > 0)) {
            const delAtt = new Set(deltas.attendanceDelta.deletedIds || []);
            const attMap = new Map<string, any>();
            for (const a of (this.data.attendance || [])) {
              if (a && a.id && !delAtt.has(a.id)) attMap.set(a.id, a);
            }
            for (const da of deltas.attendanceDelta.items) {
              if (da && da.id && !delAtt.has(da.id)) {
                for (const [k, v] of attMap.entries()) {
                  if (v && v.traineeId === da.traineeId && v.date === da.date) attMap.delete(k);
                }
                attMap.set(da.id, da);
              }
            }
            this.data.attendance = Array.from(attMap.values());
            deltaApplied = true;
          }
          if (deltas.gradesDelta) {
            const delSg = new Set(deltas.gradesDelta.deletedSessionGradeIds || []);
            if (deltas.gradesDelta.sessionGrades.length > 0 || delSg.size > 0) {
              const sgMap = new Map<string, any>();
              for (const g of ((this.data as any).sessionGrades || [])) {
                if (g && g.id && !delSg.has(g.id)) sgMap.set(g.id, g);
              }
              for (const dg of deltas.gradesDelta.sessionGrades) {
                if (dg && dg.id && !delSg.has(dg.id)) {
                  for (const [k, v] of sgMap.entries()) {
                    if (v && v.groupId === dg.groupId && v.date === dg.date && v.traineeId === dg.traineeId) sgMap.delete(k);
                  }
                  sgMap.set(dg.id, dg);
                }
              }
              (this.data as any).sessionGrades = Array.from(sgMap.values());
              deltaApplied = true;
            }
            const delEr = new Set(deltas.gradesDelta.deletedExamResultIds || []);
            if (deltas.gradesDelta.examResults.length > 0 || delEr.size > 0) {
              const erMap = new Map<string, any>();
              for (const r of (this.data.examResults || [])) {
                if (r && r.id && !delEr.has(r.id)) erMap.set(r.id, r);
              }
              for (const dr of deltas.gradesDelta.examResults) {
                if (dr && dr.id && !delEr.has(dr.id)) {
                  for (const [k, v] of erMap.entries()) {
                    if (v && v.examId === dr.examId && v.traineeId === dr.traineeId) erMap.delete(k);
                  }
                  erMap.set(dr.id, dr);
                }
              }
              this.data.examResults = Array.from(erMap.values());
              deltaApplied = true;
            }
          }
          if (deltas.wallDelta) {
            if (deltas.wallDelta.wallSettings) {
              if (!this.data.settings) (this.data as any).settings = {};
              (this.data.settings as any).wallProfile = {
                ...((this.data.settings as any).wallProfile || {}),
                ...deltas.wallDelta.wallSettings
              };
              deltaApplied = true;
            }
            const hasPosts = Array.isArray(deltas.wallDelta.posts) && deltas.wallDelta.posts.length > 0;
            const hasDeletes = Array.isArray(deltas.wallDelta.deletedPostIds) && deltas.wallDelta.deletedPostIds.length > 0;
            if (hasPosts || hasDeletes) {
              const delPosts = new Set<string>([
                ...((this.data as any).deletedWallPostIds || []),
                ...(deltas.wallDelta.deletedPostIds || [])
              ]);
              (this.data as any).deletedWallPostIds = Array.from(delPosts).slice(0, 250);
              const pMap = new Map<string, any>();
              for (const p of (Array.isArray((this.data as any).wallPosts) ? (this.data as any).wallPosts : [])) {
                if (p && p.id && !delPosts.has(p.id)) pMap.set(p.id, p);
              }
              for (const dp of (deltas.wallDelta.posts || [])) {
                if (dp && dp.id && !delPosts.has(dp.id)) {
                  const existing = pMap.get(dp.id);
                  pMap.set(dp.id, existing ? mergeWallPostSmart(existing, dp) : dp);
                }
              }
              (this.data as any).wallPosts = Array.from(pMap.values()).sort(
                (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
              );
              deltaApplied = true;
            }
          }
          if (deltas.certificatesDelta && (deltas.certificatesDelta.items.length > 0 || deltas.certificatesDelta.deletedIds.length > 0)) {
            const delCerts = new Set(deltas.certificatesDelta.deletedIds || []);
            const cMap = new Map<string, any>();
            for (const c of (Array.isArray(this.data.certificates) ? this.data.certificates : [])) {
              if (c && c.id && !delCerts.has(c.id)) cMap.set(c.id, c);
            }
            for (const dc of deltas.certificatesDelta.items) {
              if (dc && dc.id && !delCerts.has(dc.id)) cMap.set(dc.id, dc);
            }
            this.data.certificates = Array.from(cMap.values());
            deltaApplied = true;
          }
          if (deltas.profilesDelta) {
            if (Array.isArray(this.data.trainers) && deltas.profilesDelta.trainers) {
              this.data.trainers = this.data.trainers.map((t: any) => {
                const pd = deltas.profilesDelta?.trainers?.[t.id];
                if (!pd) return t;
                return {
                  ...t,
                  ...(pd.photoUrl !== undefined ? { photoUrl: pd.photoUrl } : {}),
                  ...(pd.coverImage !== undefined ? { coverImage: pd.coverImage } : {}),
                  ...(pd.coverTheme !== undefined ? { coverTheme: pd.coverTheme } : {}),
                  ...(pd.bio !== undefined ? { bio: pd.bio } : {})
                };
              });
              deltaApplied = true;
            }
            if (Array.isArray(this.data.trainees) && deltas.profilesDelta.trainees) {
              this.data.trainees = this.data.trainees.map((t: any) => {
                const pd = deltas.profilesDelta?.trainees?.[t.id] || (t.code ? deltas.profilesDelta?.trainees?.[String(t.code).toUpperCase()] : undefined);
                if (!pd) return t;
                return {
                  ...t,
                  ...(pd.photoUrl !== undefined ? { photoUrl: pd.photoUrl } : {}),
                  ...(pd.coverImage !== undefined ? { coverImage: pd.coverImage } : {}),
                  ...(pd.coverTheme !== undefined ? { coverTheme: pd.coverTheme } : {}),
                  ...(pd.bio !== undefined ? { bio: pd.bio } : {})
                };
              });
              deltaApplied = true;
            }
          }
          if (deltas.notificationsDelta) {
            const readIds = new Set(deltas.notificationsDelta.readIds || []);
            const delNotifs = new Set(deltas.notificationsDelta.deletedIds || []);
            const cutoff = deltas.notificationsDelta.readAllBefore ? new Date(deltas.notificationsDelta.readAllBefore).getTime() : 0;
            const clearCutoff = deltas.notificationsDelta.clearAllBefore ? new Date(deltas.notificationsDelta.clearAllBefore).getTime() : 0;
            const nMap = new Map<string, any>();
            for (const n of (Array.isArray(this.data.notifications) ? this.data.notifications : [])) {
              if (n && n.id && !delNotifs.has(n.id) && (!clearCutoff || new Date(n.createdAt || 0).getTime() > clearCutoff)) {
                nMap.set(n.id, n);
              }
            }
            for (const dn of (deltas.notificationsDelta.items || [])) {
              if (dn && dn.id && !delNotifs.has(dn.id) && (!clearCutoff || new Date(dn.createdAt || 0).getTime() > clearCutoff)) {
                nMap.set(dn.id, dn);
              }
            }
            this.data.notifications = Array.from(nMap.values())
              .map(n => {
                const isAlreadyRead = Boolean(n.read === true || n.isRead === true || readIds.has(n.id) || (cutoff > 0 && new Date(n.createdAt || 0).getTime() <= cutoff));
                return {
                  ...n,
                  read: isAlreadyRead,
                  isRead: isAlreadyRead
                };
              })
              .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
              .slice(0, 80);
            deltaApplied = true;
          }
          // Also fetch ONLY the exact core collections that changed on another device (1 read per changed collection!)
          const changedCoreCols = new Set<string>();
          if (meta?.colVersions && typeof meta.colVersions === 'object') {
            for (const [col, ver] of Object.entries(meta.colVersions)) {
              if (CORE_COLLECTION_SET.has(col) && Number(ver || 0) > this.lastRemoteSyncMetaTime) {
                changedCoreCols.add(col);
              }
            }
          }
          if (meta?.lastCollection && CORE_COLLECTION_SET.has(meta.lastCollection) && remoteTime > this.lastRemoteSyncMetaTime) {
            changedCoreCols.add(meta.lastCollection);
          }
          // On a fresh cold boot (Cloud / freshly started container) OR forced sync when colVersions is empty,
          // only sync lightweight config/academic collections — heavy collections (examResults, homeworkSubmissions, certificates)
          // are served from bundled local DB + lightweight gzipped *_delta docs to prevent 49K-read cold-start storms!
          const hasIncompleteVersions = !meta?.colVersions || Object.keys(meta.colVersions).length === 0;
          if (!this.hasSyncedDeltasSinceBoot || (force && hasIncompleteVersions)) {
            const lightweightBootCols = [
              'exams',
              'questions',
              'groups',
              'courses',
              'trainers',
              'assignments',
              'interactiveSessions',
              'settings'
            ];
            for (const col of lightweightBootCols) {
              const remoteColVer = Number(meta?.colVersions?.[col] || 0);
              if (remoteColVer > this.lastRemoteSyncMetaTime || (!remoteColVer && !this.hasLocalDbFile)) {
                changedCoreCols.add(col);
              }
            }
          }
          // Skip heavy base blobs on serverless cold starts when local DB is bundled (deltas already carry all live changes)
          if (isServerlessRuntime && this.hasLocalDbFile && !force) {
            for (const heavyCol of ['examResults', 'homeworkSubmissions', 'attendance', 'trainees', 'certificates', 'payments']) {
              changedCoreCols.delete(heavyCol);
            }
          }
          // Ensure changed core collections are synced without burning read quota
          const targetedCols = Array.from(changedCoreCols);
          if (targetedCols.length > 0) {
            const loadedPairs = await Promise.all(
              targetedCols.map(async (col) => ({
                col,
                remoteVal: await loadCollectionFromFirestore(col).catch(() => null)
              }))
            );
            for (const { col, remoteVal } of loadedPairs) {
              if (remoteVal === null || remoteVal === undefined) continue;
              if (col === 'trainees' && Array.isArray(remoteVal) && remoteVal.length > 0) {
                const delSet = new Set(Array.isArray((this.data as any).deletedTraineeIds) ? (this.data as any).deletedTraineeIds : []);
                // Preserve any newer local or delta trainee fields without letting stale remote base snapshots drop points/payments
                const localMap = new Map((this.data.trainees || []).map((lt: any) => [lt.id, lt]));
                const mergedMap = new Map<string, any>();
                for (const rt of remoteVal) {
                  if (!rt || !rt.id || delSet.has(rt.id)) continue;
                  const lt = localMap.get(rt.id);
                  if (!lt) {
                    mergedMap.set(rt.id, rt);
                  } else {
                    const rtTime = new Date(rt.updatedAt || rt.createdAt || 0).getTime();
                    const ltTime = new Date(lt.updatedAt || lt.createdAt || 0).getTime();
                    const base = ltTime >= rtTime ? lt : rt;
                    const higherPaid = Math.max(Number(lt.paidAmount || 0), Number(rt.paidAmount || 0));
                    const higherPts = Math.max(Number(lt.totalPoints ?? lt.points ?? 0), Number(rt.totalPoints ?? rt.points ?? 0));
                    mergedMap.set(rt.id, { ...base, paidAmount: higherPaid, totalPoints: higherPts, points: higherPts });
                  }
                }
                for (const lt of (this.data.trainees || [])) {
                  if (lt && lt.id && !delSet.has(lt.id) && !mergedMap.has(lt.id)) {
                    mergedMap.set(lt.id, lt);
                  }
                }
                for (const dt of (deltas.traineesDelta || [])) {
                  if (dt && dt.id && !delSet.has(dt.id)) {
                    const prev = mergedMap.get(dt.id);
                    const prevT = new Date(prev?.updatedAt || prev?.createdAt || 0).getTime();
                    const dtT = new Date(dt.updatedAt || dt.createdAt || 0).getTime();
                    if (!prev || dtT >= prevT) {
                      const higherPaid = Math.max(Number(prev?.paidAmount || 0), Number(dt.paidAmount || 0));
                      mergedMap.set(dt.id, prev ? { ...prev, ...dt, paidAmount: higherPaid } : dt);
                    }
                  }
                }
                const tpOverrides = deltas.traineePointsOverrides || {};
                const withPoints = Array.from(mergedMap.values()).map((t: any) => {
                  const ov = t?.id ? tpOverrides[t.id] : undefined;
                  if (!ov) return t;
                  const ovT = new Date(ov.updatedAt || 0).getTime();
                  const curT = new Date(t.updatedAt || 0).getTime();
                  const ovPts = Number(ov.totalPoints ?? ov.points ?? 0);
                  const curPts = Number(t.totalPoints ?? t.points ?? 0);
                  if (ovT > curT || (ovT === curT && ovPts > curPts)) {
                    return { ...t, totalPoints: ovPts, points: ovPts, updatedAt: ov.updatedAt || t.updatedAt };
                  }
                  return t;
                });
                this.data.trainees = this.deduplicateTrainees(withPoints);
                deltaApplied = true;
              } else if (col === 'settings' && typeof remoteVal === 'object' && !Array.isArray(remoteVal)) {
                this.data.settings = { ...(this.data.settings || {}), ...remoteVal };
                deltaApplied = true;
              } else if (col === 'examResults' && Array.isArray(remoteVal)) {
                const delEr = new Set(deltas.gradesDelta?.deletedExamResultIds || []);
                const erMap = new Map<string, any>();
                const getErTime = (r: any) => new Date(r?.lastModifiedAt || r?.updatedAt || r?.submittedAt || 0).getTime();
                const mergeEr = (candidate: any) => {
                  if (!candidate || !candidate.id || delEr.has(candidate.id)) return;
                  const codeKey = candidate.traineeCode ? String(candidate.traineeCode).trim().toUpperCase() : '';
                  const studentKey = `${candidate.examId || ''}::${candidate.traineeId || codeKey || candidate.id}`;
                  const prev = erMap.get(studentKey);
                  if (!prev) {
                    erMap.set(studentKey, candidate);
                    return;
                  }
                  const prevTime = getErTime(prev);
                  const candTime = getErTime(candidate);
                  const candTrainer = Boolean(candidate.updatedByTrainer);
                  const prevTrainer = Boolean(prev.updatedByTrainer);
                  if (candTime > prevTime || (candTime === prevTime && candTrainer && !prevTrainer)) {
                    erMap.set(studentKey, candidate);
                  }
                };
                for (const rr of remoteVal) mergeEr(rr);
                for (const lr of (this.data.examResults || [])) mergeEr(lr);
                for (const dr of (deltas.gradesDelta?.examResults || [])) mergeEr(dr);
                this.data.examResults = Array.from(erMap.values());
                deltaApplied = true;
              } else if (Array.isArray(remoteVal)) {
                const mergeProtectCols = new Set([
                  'payments', 'expenses', 'trainerSettlements', 'ownerWithdrawals',
                  'secretFinancialArchives', 'certificates', 'homeworkSubmissions',
                  'traineeBadges', 'badges', 'exams', 'questions'
                ]);
                if (mergeProtectCols.has(col) && Array.isArray((this.data as any)[col]) && (this.data as any)[col].length > 0) {
                  const localList = (this.data as any)[col] as any[];
                  const mergedMap = new Map<string, any>();
                  const getItemTs = (it: any) => new Date(it?.lastModifiedAt || it?.updatedAt || it?.createdAt || it?.submittedAt || 0).getTime();
                  for (const ri of remoteVal) {
                    if (ri && ri.id) mergedMap.set(ri.id, ri);
                  }
                  for (const li of localList) {
                    if (!li || !li.id) continue;
                    const existing = mergedMap.get(li.id);
                    if (!existing || getItemTs(li) >= getItemTs(existing)) {
                      mergedMap.set(li.id, li);
                    }
                  }
                  (this.data as any)[col] = Array.from(mergedMap.values());
                } else {
                  (this.data as any)[col] = remoteVal;
                }
                deltaApplied = true;
              }
            }
          }

          if (meta !== null) {
            this.hasSyncedDeltasSinceBoot = true;
            this.isFirestoreHydrated = true;
          } else if (this.hasLocalDbFile || this.hasRealData()) {
            this.isFirestoreHydrated = true;
          }
          if (remoteTime > 0) {
            this.lastRemoteSyncMetaTime = remoteTime;
            if (this.data.settings) {
              (this.data.settings as any)._lastRemoteSyncMetaTime = remoteTime;
            }
          }
          if (deltaApplied) {
            this.purgeObsoleteDemoRecords(this.data);
            await this.saveLocalOnly().catch(() => {});
          } else {
            this.purgeObsoleteDemoRecords(this.data);
          }
          return;
        }

        const remoteData = await loadFullDbFromFirestore();
        if (remoteData && Object.keys(remoteData).length > 0) {
          console.log('[DB] Hydrated from Firestore! Collections loaded:', Object.keys(remoteData).length);
          // Authoritative remote merge: Cloud Firestore is the shared source of truth
          const current = this.data || {} as any;
          const merged: any = { ...current };

          for (const [key, val] of Object.entries(remoteData)) {
            if (Array.isArray(val)) {
              if (['payments', 'expenses', 'trainerSettlements', 'ownerWithdrawals', 'secretFinancialArchives'].includes(key)) {
                // FINANCIAL COLLECTIONS ARE STRICTLY ADDITIVE: new entries from any client/device are merged, never dropped by stale snapshots
                const remoteList = Array.isArray(val) ? val : [];
                const localList = Array.isArray(merged[key]) ? merged[key] : [];
                const byId = new Map<string, any>();
                const getFinTs = (item: any) =>
                  new Date(item?.updatedAt || item?.lastModifiedAt || item?.createdAt || item?.date || 0).getTime() || 0;

                for (const locItem of localList) {
                  if (locItem && locItem.id) {
                    byId.set(String(locItem.id), locItem);
                  }
                }
                for (const remItem of remoteList) {
                  if (!remItem || !remItem.id) continue;
                  const id = String(remItem.id);
                  const existing = byId.get(id);
                  if (!existing || getFinTs(remItem) > getFinTs(existing)) {
                    byId.set(id, remItem);
                  }
                }
                merged[key] = Array.from(byId.values());
              } else if (key === 'trainees') {
                const remoteList = Array.isArray(val) ? val : [];
                const localList = Array.isArray(merged[key]) ? merged[key] : [];
                const localMap = new Map(localList.map((t: any) => [t.id, t]));

                // Merge smartly: preserve higher paid amounts and points from local sessions
                const mergedTrainees = remoteList.map((rem: any) => {
                  const loc = localMap.get(rem.id);
                  if (!loc) return rem;
                  const remUpdated = new Date(rem.updatedAt || rem.createdAt || 0).getTime();
                  const locUpdated = new Date(loc.updatedAt || loc.createdAt || 0).getTime();
                  const higherPaid = Math.max(Number(loc.paidAmount) || 0, Number(rem.paidAmount) || 0);
                  const higherPoints = Math.max(
                    Number(loc.totalPoints) || 0,
                    Number(loc.points) || 0,
                    Number(rem.totalPoints) || 0,
                    Number(rem.points) || 0
                  );
                  const base = locUpdated >= remUpdated ? loc : rem;
                  const locMonths = Array.isArray(loc.paidMonths) ? loc.paidMonths.filter(Boolean) : [];
                  const remMonths = Array.isArray(rem.paidMonths) ? rem.paidMonths.filter(Boolean) : [];
                  const mergedMonths = Array.from(new Set([...locMonths, ...remMonths]));
                  return {
                    ...base,
                    paidAmount: higherPaid,
                    totalPoints: higherPoints,
                    points: higherPoints,
                    starsCount: Math.max(
                      Number(loc.starsCount) || 0,
                      Number(rem.starsCount) || 0,
                      Math.floor(higherPoints / 10)
                    ),
                    paidMonths: mergedMonths,
                    lastReceiptNumber: loc.lastReceiptNumber || rem.lastReceiptNumber,
                    nextPaymentDueDate: loc.nextPaymentDueDate || rem.nextPaymentDueDate,
                    lastPaymentDate: loc.lastPaymentDate || rem.lastPaymentDate
                  };
                });

                const deletedIdsSet = new Set(Array.isArray(merged.deletedTraineeIds) ? merged.deletedTraineeIds : []);
                const remoteIdSet = new Set(remoteList.map((t: any) => t.id).filter(Boolean));
                const localOnly = localList.filter((t: any) => t && t.id && !remoteIdSet.has(t.id));

                // Always merge in any trainees from the permanent vault on disk
                let diskVaultList: any[] = [];
                try {
                  if (fs.existsSync(VAULT_FILE)) {
                    const raw = JSON.parse(fs.readFileSync(VAULT_FILE, 'utf-8'));
                    if (Array.isArray(raw)) diskVaultList = raw;
                  }
                } catch {}
                const vaultOnly = diskVaultList.filter((t: any) => t && t.id && !remoteIdSet.has(t.id));

                const combinedTrainees = [...mergedTrainees, ...localOnly, ...vaultOnly].filter((t: any) => t && t.id && !deletedIdsSet.has(t.id));
                merged[key] = this.deduplicateTrainees(combinedTrainees);
              } else if (Array.isArray(merged[key]) && merged[key].length > 0) {
                // Collections that must preserve locally submitted items while still picking up newer remote updates:
                const isAppendOnlyCollection = [
                  'homeworkSubmissions', 'examResults', 'pointTransactions', 'traineeBadges',
                  'badges', 'traineeEvaluations', 'portalMessages', 'ownerWithdrawals', 'secretFinancialArchives'
                ].includes(key);
                const combined = [...merged[key]];
                const localMap = new Map(combined.map((item: any) => [item && item.id, item]));

                for (const remItem of (val as any[])) {
                  if (!remItem || !remItem.id) continue;
                  if (!localMap.has(remItem.id)) {
                    combined.push(remItem);
                    localMap.set(remItem.id, remItem);
                  } else if (!isAppendOnlyCollection) {
                    const localIdx = combined.findIndex(l => l && l.id === remItem.id);
                    if (localIdx >= 0) {
                      const localItem = combined[localIdx];
                      const remTime = new Date(remItem.updatedAt || remItem.createdAt || remItem.submittedAt || 0).getTime();
                      const locTime = new Date(localItem.updatedAt || localItem.createdAt || localItem.submittedAt || 0).getTime();
                      if (remTime > locTime) {
                        combined[localIdx] = remItem;
                      }
                    }
                  }
                }
                merged[key] = combined;
              } else {
                merged[key] = val;
              }
            } else {
              merged[key] = val;
            }
          }

          if (remoteData.settings) {
            merged.settings = { ...(current.settings || {}), ...remoteData.settings };
          }

          // Guarantee fee integrity and strict deduplication across all trainees after remote hydration
          if (Array.isArray(merged.trainees)) {
            const coursesList = Array.isArray(merged.courses) ? merged.courses : [];
            const deduplicated = this.deduplicateTrainees(merged.trainees);

            // Cross-reference with approved payments: student's paidAmount must strictly reflect actual payment vouchers!
            const paymentsList = Array.isArray(merged.payments) ? merged.payments : [];
            const validPayments = paymentsList.filter((p: any) => p && (p.status === 'approved' || (!p.status && !p.proofImageUrl)));
            const paymentsByTrainee = new Map<string, number>();
            validPayments.forEach((p: any) => {
              const amt = Number(p.amount) || 0;
              if (p.traineeId) paymentsByTrainee.set(p.traineeId, (paymentsByTrainee.get(p.traineeId) || 0) + amt);
              if (p.traineeCode) paymentsByTrainee.set(String(p.traineeCode).trim().toUpperCase(), (paymentsByTrainee.get(String(p.traineeCode).trim().toUpperCase()) || 0) + amt);
            });

            merged.trainees = deduplicated.map((t: any) => {
              const baseCalc = calculateTraineeFeeAndFinancials(t, coursesList);
              const payById = paymentsByTrainee.get(t.id) || 0;
              const payByCode = t.code ? (paymentsByTrainee.get(String(t.code).trim().toUpperCase()) || 0) : 0;
              const totalVouchers = Math.max(payById, payByCode);
              const effectivePaid = Math.max(Number(t.paidAmount) || 0, totalVouchers);
              const currentNet = baseCalc.netAmount;
              const remaining = t.isExempt ? 0 : Math.max(0, currentNet - effectivePaid);

              const preservedMonths = Array.from(new Set(
                (Array.isArray(t.paidMonths) ? t.paidMonths : []).filter((m: any) => typeof m === 'string' && m.trim().length > 0)
              ));
              if (preservedMonths.length === 0 && effectivePaid > 0) {
                preservedMonths.push('سبتمبر 2026');
              }

              return {
                ...t,
                ...baseCalc,
                paidAmount: effectivePaid,
                remainingAmount: remaining,
                paidMonths: preservedMonths,
                startBillingMonth: (() => {
                  const subRef = String(t.subscriptionStartDate || t.registrationDate || '').slice(0, 7);
                  const monthLabels: Record<string, string> = {
                    '2026-09': 'سبتمبر 2026', '2026-10': 'أكتوبر 2026', '2026-11': 'نوفمبر 2026', '2026-12': 'ديسمبر 2026',
                    '2027-01': 'يناير 2027', '2027-02': 'فبراير 2027', '2027-03': 'مارس 2027', '2027-04': 'أبريل 2027', '2027-05': 'مايو 2027'
                  };
                  if (t.startBillingMonth) {
                    const m = String(t.startBillingMonth);
                    if (subRef >= '2026-10' && m.includes('سبتمبر')) return monthLabels[subRef] || 'أكتوبر 2026';
                    return t.startBillingMonth;
                  }
                  return monthLabels[subRef] || (subRef >= '2026-10' ? 'أكتوبر 2026' : 'سبتمبر 2026');
                })()
              };
            });

            // Trainee Count Reduction Safeguard: If local had more students than remote, never drop them
            if (Array.isArray(current.trainees) && Array.isArray(merged.trainees)) {
              if (current.trainees.length > merged.trainees.length) {
                console.warn(`[DB SafeGuard] Preserving all local trainees: local=${current.trainees.length}, remote=${merged.trainees.length}`);
                const localMap = new Map(current.trainees.map((t: any) => [t.id, t]));
                for (const t of merged.trainees) {
                  localMap.set(t.id, t);
                }
                merged.trainees = this.deduplicateTrainees(Array.from(localMap.values()));
              }
            }

            // Immediately persist merged trainees to permanent local vault
            try {
              if (Array.isArray(merged.trainees) && merged.trainees.length > 0) {
                const tempVault = `${VAULT_FILE}.${process.pid}.${Date.now()}.tmp`;
                fs.writeFileSync(tempVault, JSON.stringify(merged.trainees), 'utf-8');
                fs.renameSync(tempVault, VAULT_FILE);
              }
            } catch (vErr) {
              console.warn('[DB] Non-critical vault write notice in ensureHydrated:', vErr);
            }
          }

          if (Array.isArray(merged.certificates)) {
            merged.certificates = this.deduplicateCertificates(
              merged.certificates,
              merged.trainees,
              merged.groups
            );
          }

          reconcileTraineeIntegrity(merged);
          this.purgeObsoleteDemoRecords(merged);
          this.data = merged;
          this.isFirestoreHydrated = true;
          this.hasSyncedDeltasSinceBoot = true;
          this.lastRemoteSyncMetaTime = remoteTime || Date.now();

          // Persist hydrated data to local disk file so disk stays 100% in sync with Firestore
          try {
            this.ensureDataDir();
            const jsonStr = JSON.stringify(this.data);
            const tempFile = `${DB_FILE}.${process.pid}.${Date.now()}.tmp`;
            fs.writeFileSync(tempFile, jsonStr, 'utf-8');
            fs.renameSync(tempFile, DB_FILE);
            this.hasLocalDbFile = true;
          } catch (diskErr) {
            console.warn('[DB] Non-critical disk sync notice after hydration:', diskErr);
          }
        }
      } catch (err) {
        console.warn('[DB] Firestore hydration notice:', err);
      } finally {
        if (this.hasLocalDbFile) {
          this.isFirestoreHydrated = true;
        }
        this.hydrationPromise = null;
      }
    })();

    return this.hydrationPromise;
  }

  private purgeObsoleteDemoRecords(data: any): void {
    if (!data || typeof data !== 'object') return;
    const purgedTrainerIds = new Set(['tr-1']);
    const purgedGroupIds = new Set([
      'grp-1',
      'grp-1787502480417-ltuf',
      'grp-1787502489945-o2sh',
      'grp-1787502587826-wvu7'
    ]);
    const purgedCourseIds = new Set([
      'crs-1',
      'crs-1787502480417-0ggk',
      'crs-1787502489944-bf2a',
      'crs-1787502587826-q429'
    ]);
    const purgedTraineeIds = new Set(['st-1', 'tr-perm-1', 'trainee-1787347401956-karm']);

    // Respect permanent admin deletion tombstones for courses, groups, and programs
    const deletedCourseSet = new Set<string>(
      (Array.isArray(data.deletedCourseIds) ? data.deletedCourseIds : []).map((x: any) => String(x || '').trim()).filter(Boolean)
    );
    const deletedGroupSet = new Set<string>(
      (Array.isArray(data.deletedGroupIds) ? data.deletedGroupIds : []).map((x: any) => String(x || '').trim()).filter(Boolean)
    );
    const deletedProgramSet = new Set<string>(
      (Array.isArray(data.deletedProgramIds) ? data.deletedProgramIds : []).map((x: any) => String(x || '').trim()).filter(Boolean)
    );

    // Safety guard: never drop a duplicate Prep course/group if any active trainee/exam references it
    const activeTrainees = Array.isArray(data.trainees) ? data.trainees : [];
    const activeExams = Array.isArray(data.exams) ? data.exams : [];
    const safeCoursePurge = new Set<string>();
    purgedCourseIds.forEach((cid) => {
      const hasRef = activeTrainees.some((t: any) => t && (t.courseId === cid || (Array.isArray(t.courseIds) && t.courseIds.includes(cid)))) ||
        activeExams.some((e: any) => e && e.courseId === cid);
      if (!hasRef) safeCoursePurge.add(cid);
    });
    const safeGroupPurge = new Set<string>();
    purgedGroupIds.forEach((gid) => {
      const hasRef = activeTrainees.some((t: any) => t && (t.groupId === gid || (Array.isArray(t.groupIds) && t.groupIds.includes(gid)))) ||
        activeExams.some((e: any) => e && e.groupId === gid);
      if (!hasRef) safeGroupPurge.add(gid);
    });

    safeCoursePurge.forEach((id) => deletedCourseSet.add(id));
    safeGroupPurge.forEach((id) => deletedGroupSet.add(id));

    if (Array.isArray(data.trainers)) {
      data.trainers = data.trainers.filter((t: any) => t && !purgedTrainerIds.has(String(t.id || '').trim()));
    }
    if (Array.isArray(data.groups)) {
      data.groups = data.groups.filter((g: any) =>
        g &&
        !deletedGroupSet.has(String(g.id || '').trim()) &&
        !safeCoursePurge.has(String(g.courseId || '').trim()) &&
        !deletedCourseSet.has(String(g.courseId || '').trim())
      );
    }
    if (Array.isArray(data.courses)) {
      data.courses = data.courses.filter((c: any) =>
        c &&
        !deletedCourseSet.has(String(c.id || '').trim()) &&
        !/^python basics$/i.test(String(c.name || '').trim())
      );
    }
    if (Array.isArray(data.programs)) {
      data.programs = data.programs.filter((p: any) => p && !deletedProgramSet.has(String(p.id || '').trim()));
    }
    if (Array.isArray(data.trainees)) {
      data.trainees = data.trainees.filter((t: any) => t && !purgedTraineeIds.has(String(t.id || '').trim()));
    }
    const existingDeleted = Array.isArray(data.deletedTraineeIds) ? data.deletedTraineeIds : [];
    const mergedDeleted = new Set<string>(existingDeleted.map((x: any) => String(x || '').trim()).filter(Boolean));
    purgedTraineeIds.forEach((id) => mergedDeleted.add(id));
    data.deletedTraineeIds = Array.from(mergedDeleted);
    data.deletedCourseIds = Array.from(deletedCourseSet);
    data.deletedGroupIds = Array.from(deletedGroupSet);
    data.deletedProgramIds = Array.from(deletedProgramSet);
    if (!Array.isArray(data.examBroadcastReports)) {
      data.examBroadcastReports = [];
    }
  }

  private ensureDataDir() {
    try {
      if (!fs.existsSync(ACTUAL_DATA_DIR)) {
        fs.mkdirSync(ACTUAL_DATA_DIR, { recursive: true });
      }
      if (!fs.existsSync(BACKUPS_DIR)) {
        fs.mkdirSync(BACKUPS_DIR, { recursive: true });
      }
    } catch (e) {
      console.warn('[DB] Non-critical ensureDataDir notice:', e);
    }
  }

  private tryParseDatabaseCandidate(filePath: string, label: string): any | null {
    try {
      if (!filePath || !fs.existsSync(filePath)) return null;
      const raw = fs.readFileSync(filePath, 'utf-8');
      if (!raw) return null;
      const cleaned = raw.replace(/^\uFEFF/, '').trim();
      if (cleaned.length <= 10) return null;
      let obj = JSON.parse(cleaned);
      if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;

      // Unwrap laptop/disk-bridge/OPFS backup envelopes ({ savedAt, data }, { backupData }, { snapshotData })
      if (obj.backupData && typeof obj.backupData === 'object' && !Array.isArray(obj.backupData)) {
        obj = obj.backupData;
      } else if (obj.snapshotData && typeof obj.snapshotData === 'object' && !Array.isArray(obj.snapshotData)) {
        obj = obj.snapshotData;
      } else if (
        obj.data &&
        typeof obj.data === 'object' &&
        !Array.isArray(obj.data) &&
        (Array.isArray(obj.data.trainees) ||
          Array.isArray(obj.data.users) ||
          Array.isArray(obj.data.courses) ||
          Array.isArray(obj.data.branches) ||
          (obj.data.settings && typeof obj.data.settings === 'object'))
      ) {
        obj = obj.data;
      }

      const hasValidRoot =
        Array.isArray(obj.users) ||
        Array.isArray(obj.trainees) ||
        Array.isArray(obj.courses) ||
        Array.isArray(obj.branches) ||
        Array.isArray(obj.groups) ||
        Boolean(obj.settings && typeof obj.settings === 'object');
      if (!hasValidRoot) {
        console.warn(`[DB] Candidate (${label}) lacked valid root schema keys:`, filePath);
        return null;
      }
      return obj;
    } catch (e: any) {
      console.warn(`[DB] Skipping unreadable/corrupt database candidate (${label}) at ${filePath}:`, e?.message || e);
      return null;
    }
  }

  private getLocalNagahBackupCandidates(): Array<{ filePath: string; label: string }> {
    if (isServerless || process.env.K_SERVICE) return [];
    const list: Array<{ filePath: string; label: string }> = [];
    const seen = new Set<string>();
    const addFile = (p: string, label: string) => {
      if (!p) return;
      const resolved = path.resolve(p);
      const key = process.platform === 'win32' ? resolved.toLowerCase() : resolved;
      if (seen.has(key)) return;
      seen.add(key);
      list.push({ filePath: resolved, label });
    };
    const addDailyDir = (dirPath: string, label: string) => {
      try {
        if (!dirPath || !fs.existsSync(dirPath)) return;
        const files = fs
          .readdirSync(dirPath)
          .filter((f) => f.toLowerCase().endsWith('.json'))
          .sort()
          .reverse();
        for (const f of files.slice(0, 5)) {
          addFile(path.join(dirPath, f), label);
        }
      } catch {}
    };

    const home = os.homedir();
    const envBackupDir = (process.env.NAGAH_BACKUP_DIR || '').trim();
    if (envBackupDir) {
      addFile(path.join(envBackupDir, 'Nagah_MS_Fixed_Backup.json'), 'NAGAH_BACKUP_DIR');
      addFile(path.join(envBackupDir, 'database.json'), 'NAGAH_BACKUP_DIR');
      addFile(path.join(envBackupDir, 'database.backup.json'), 'NAGAH_BACKUP_DIR');
      addDailyDir(path.join(envBackupDir, 'Daily'), 'NAGAH_BACKUP_DIR/Daily');
    }

    const appDataDir = (process.env.APPDATA || path.join(home, 'AppData', 'Roaming')).trim();
    const localAppDataDir = (process.env.LOCALAPPDATA || path.join(home, 'AppData', 'Local')).trim();

    const roots = [
      ...(process.platform === 'win32'
        ? [
            'H:\\منصة\\NAGAH',
            'H:\\NAGAH',
            'H:\\نجاح',
            'C:\\Nagah_Local_Storage',
            'D:\\NAGAH',
            'D:\\نجاح',
            'E:\\NAGAH',
            'E:\\نجاح',
            'F:\\NAGAH',
            'F:\\نجاح',
            path.join(appDataDir, 'Nagah', 'nagah-data'),
            path.join(appDataDir, 'nagah-desktop', 'nagah-data'),
            path.join(appDataDir, 'nagah-management-system', 'nagah-data'),
            path.join(localAppDataDir, 'NagahLab', 'data')
          ]
        : []),
      path.join(home, 'Nagah_Local_Storage'),
      path.join(home, 'Documents', 'Nagah-Data'),
      path.join(home, 'Documents', 'NAGAH'),
      path.join(home, 'Documents', 'نجاح'),
      path.join(home, 'NAGAH'),
      path.join(home, 'نجاح')
    ];

    for (const root of roots) {
      addFile(path.join(root, 'Nagah_MS_Fixed_Backup.json'), `LocalNAGAH(${root})`);
      addFile(path.join(root, 'database.json'), `LocalNAGAH(${root}/db)`);
      addFile(path.join(root, 'database.backup.json'), `LocalNAGAH(${root}/db-bak)`);
      addDailyDir(path.join(root, 'Daily'), `LocalNAGAH(${root}/Daily)`);
      addDailyDir(path.join(root, 'backups'), `LocalNAGAH(${root}/backups)`);
      addDailyDir(path.join(root, 'الإدارة', 'النسخ_الاحتياطية'), `LocalNAGAH(${root}/admin-backups)`);
    }
    return list;
  }

  private resolvePrimaryLocalNagahMirrorFile(): string | null {
    if (isServerless || process.env.K_SERVICE) return null;
    const envDir = (process.env.NAGAH_BACKUP_DIR || '').trim();
    if (envDir) {
      try {
        if (fs.existsSync(envDir)) {
          return path.join(path.resolve(envDir), 'Nagah_MS_Fixed_Backup.json');
        }
      } catch {}
    }
    if (process.platform === 'win32') {
      const preferredDir = 'H:\\منصة\\NAGAH';
      try {
        if (fs.existsSync(preferredDir)) {
          return path.join(preferredDir, 'Nagah_MS_Fixed_Backup.json');
        }
      } catch {}
    }
    return null;
  }

  private scoreDatabaseCandidate(obj: any, filePath?: string): {
    isMinimal: boolean;
    richness: number;
    updatedAtMs: number;
  } {
    const isMinimal = isMinimalSeedDataForD1(obj);
    const trainees = Array.isArray(obj?.trainees) ? obj.trainees.length : 0;
    const payments = Array.isArray(obj?.payments) ? obj.payments.length : 0;
    const examResults = Array.isArray(obj?.examResults) ? obj.examResults.length : 0;
    const exams = Array.isArray(obj?.exams) ? obj.exams.length : 0;
    const questions = Array.isArray(obj?.questions) ? obj.questions.length : 0;
    const attendance = Array.isArray(obj?.attendance) ? obj.attendance.length : 0;
    const groups = Array.isArray(obj?.groups) ? obj.groups.length : 0;
    const courses = Array.isArray(obj?.courses) ? obj.courses.length : 0;
    const certificates = Array.isArray(obj?.certificates) ? obj.certificates.length : 0;

    const richness =
      trainees * 20 +
      payments * 10 +
      examResults * 8 +
      exams * 6 +
      questions * 2 +
      attendance * 2 +
      groups * 4 +
      courses * 4 +
      certificates * 5;

    let updatedAtMs = 0;
    const bump = (v: any) => {
      if (!v) return;
      if (typeof v === 'number' && Number.isFinite(v)) {
        if (v > updatedAtMs) updatedAtMs = v;
        return;
      }
      const t = Date.parse(String(v));
      if (Number.isFinite(t) && t > updatedAtMs) updatedAtMs = t;
    };
    bump(obj?.settings?._lastDbUpdatedAt);
    bump(obj?.settings?._lastRestoredAt);
    bump(obj?.updatedAt);
    bump(obj?.savedAt);
    bump(obj?.exportedAt);
    if (filePath) {
      try {
        if (fs.existsSync(filePath)) {
          bump(fs.statSync(filePath).mtimeMs);
        }
      } catch {}
    }
    return { isMinimal, richness, updatedAtMs };
  }

  private loadData(): DatabaseSchema {
    try {
      const candidateSources: Array<{ filePath: string; label: string }> = [
        { filePath: DB_FILE, label: 'DB_FILE' }
      ];

      const primaryMirror = this.resolvePrimaryLocalNagahMirrorFile();
      if (primaryMirror) {
        candidateSources.push({ filePath: primaryMirror, label: `PrimaryNAGAH(${primaryMirror})` });
      }

      candidateSources.push({ filePath: BACKUP_FILE, label: 'BACKUP_FILE' });

      if (fs.existsSync(BACKUPS_DIR)) {
        try {
          const backupFiles = fs
            .readdirSync(BACKUPS_DIR)
            .filter((f) => f.endsWith('.json'))
            .sort()
            .reverse()
            .slice(0, 10);
          for (const bf of backupFiles) {
            candidateSources.push({ filePath: path.join(BACKUPS_DIR, bf), label: `BACKUPS_DIR/${bf}` });
          }
        } catch (e) {
          console.warn('[DB] Error scanning rotating backups:', e);
        }
      }

      for (const cand of this.getLocalNagahBackupCandidates()) {
        candidateSources.push(cand);
      }

      for (const p of BUNDLED_DB_PATHS) {
        candidateSources.push({ filePath: p, label: `BUNDLED:${p}` });
      }

      // Inspect candidates WITHOUT letting a minimal 3-trainee DB_FILE shadow richer local backups/vaults
      const seenPaths = new Set<string>();
      let bestCandidate: {
        data: any;
        label: string;
        filePath: string;
        score: { isMinimal: boolean; richness: number; updatedAtMs: number };
      } | null = null;

      for (const cand of candidateSources) {
        if (!cand.filePath) continue;
        const resolved = path.resolve(cand.filePath);
        const key = process.platform === 'win32' ? resolved.toLowerCase() : resolved;
        if (seenPaths.has(key)) continue;
        seenPaths.add(key);

        const parsedCand = this.tryParseDatabaseCandidate(resolved, cand.label);
        if (!parsedCand) continue;
        const candScore = this.scoreDatabaseCandidate(parsedCand, resolved);

        if (!bestCandidate) {
          bestCandidate = { data: parsedCand, label: cand.label, filePath: resolved, score: candScore };
          continue;
        }

        // Real data ALWAYS beats minimal 3-trainee seed!
        if (bestCandidate.score.isMinimal && !candScore.isMinimal) {
          bestCandidate = { data: parsedCand, label: cand.label, filePath: resolved, score: candScore };
          continue;
        }
        if (!bestCandidate.score.isMinimal && candScore.isMinimal) {
          continue;
        }

        // Both real (or both minimal): prefer newer timestamp when richness is within 10%, else prefer richer
        const maxRich = Math.max(bestCandidate.score.richness, candScore.richness, 1);
        const diffRatio = Math.abs(bestCandidate.score.richness - candScore.richness) / maxRich;
        const beatsByFreshness =
          diffRatio <= 0.1 && candScore.updatedAtMs > bestCandidate.score.updatedAtMs + 2000;
        const beatsByRichness = candScore.richness > bestCandidate.score.richness;

        if (beatsByFreshness || (beatsByRichness && !(diffRatio <= 0.1 && bestCandidate.score.updatedAtMs > candScore.updatedAtMs + 2000))) {
          bestCandidate = { data: parsedCand, label: cand.label, filePath: resolved, score: candScore };
        }
      }

      let parsed: any = bestCandidate?.data || null;
      let loadedSourceLabel = bestCandidate?.label || '';

      // If no richer DB was found yet (or DB was minimal), check permanent trainees_vault.json across current/sibling Windows paths
      if (!parsed || isMinimalSeedDataForD1(parsed)) {
        const home = os.homedir();
        const appDataDir = (process.env.APPDATA || path.join(home, 'AppData', 'Roaming')).trim();
        const vaultPaths = [
          VAULT_FILE,
          ...(process.platform === 'win32'
            ? [
                path.join(appDataDir, 'Nagah', 'nagah-data', 'trainees_vault.json'),
                path.join(appDataDir, 'nagah-desktop', 'nagah-data', 'trainees_vault.json'),
                path.join(home, 'Documents', 'Nagah-Data', 'trainees_vault.json'),
                'C:\\Nagah_Local_Storage\\trainees_vault.json'
              ]
            : [])
        ];
        for (const vp of vaultPaths) {
          try {
            if (!fs.existsSync(vp)) continue;
            const rawVault = JSON.parse(fs.readFileSync(vp, 'utf-8'));
            if (Array.isArray(rawVault) && rawVault.length > 5) {
              parsed = parsed ? { ...parsed, trainees: rawVault } : { ...JSON.parse(JSON.stringify(initialData)), trainees: rawVault };
              loadedSourceLabel = `VAULT_RECOVERY(${vp})`;
              console.log(`[DB] Recovered ${rawVault.length} trainees from protected vault:`, vp);
              break;
            }
          } catch {}
        }
      }

      if (parsed) {
        if (loadedSourceLabel && loadedSourceLabel !== 'DB_FILE') {
          console.log(`[DB] Selected best local dataset from ${loadedSourceLabel}`);
        }

        // Merge users safely without crashing on malformed entries or overwriting custom names/passwordHashes
        const existingUsers: User[] = Array.isArray(parsed.users)
          ? parsed.users.filter((u: any) => u && typeof u.username === 'string' && u.username.trim().length > 0)
          : [];
        for (const defaultUser of initialData.users) {
          const match = existingUsers.find(
            (u: User) => typeof u.username === 'string' && u.username.toLowerCase() === defaultUser.username.toLowerCase()
          );
          if (!match) {
            existingUsers.push({ ...defaultUser });
          } else {
            if (!match.email) match.email = defaultUser.email;
            if (!match.fullName) match.fullName = defaultUser.fullName;
            if ((match as any).passwordHash && typeof (match as any).passwordHash === 'string') {
              userPasswordMap[match.id] = (match as any).passwordHash;
            }
          }
        }
        for (const u of existingUsers) {
          if (u && u.id && typeof (u as any).passwordHash === 'string' && (u as any).passwordHash) {
            userPasswordMap[u.id] = (u as any).passwordHash;
          }
        }

        // Preserve full original database data & guarantee fee integrity
        const rawTrainees = Array.isArray(parsed.trainees) ? parsed.trainees : [];
        
        // Permanent Vault Integration: load protected vault records that can never be lost
        let vaultTrainees: any[] = [];
        try {
          if (fs.existsSync(VAULT_FILE)) {
            const rawVault = JSON.parse(fs.readFileSync(VAULT_FILE, 'utf-8'));
            if (Array.isArray(rawVault)) vaultTrainees = rawVault;
          }
        } catch (e) {
          console.warn('[DB] Non-critical vault read notice:', e);
        }

        const deletedIdsSet = new Set<string>(Array.isArray(parsed.deletedTraineeIds) ? parsed.deletedTraineeIds : []);
        const combinedTraineesList = rawTrainees.filter((t: any) => t && t.id && !deletedIdsSet.has(t.id));
        const localIdSet = new Set(combinedTraineesList.map((t: any) => t.id));
        for (const vt of vaultTrainees) {
          if (vt && vt.id && !deletedIdsSet.has(vt.id) && !localIdSet.has(vt.id)) {
            combinedTraineesList.push(vt);
            localIdSet.add(vt.id);
          }
        }

        const coursesList = Array.isArray(parsed.courses) && parsed.courses.length > 0 ? parsed.courses : initialData.courses;

        // Auto-heal trainees missing feeAmount or with branch/exemption discrepancies + numeric starsCount
        const normalizedTrainees = combinedTraineesList.map((t: any) => {
          const fin = calculateTraineeFeeAndFinancials(t, coursesList);
          const pts = Number(t.totalPoints !== undefined ? t.totalPoints : (t.points || 0));
          return {
            ...t,
            ...fin,
            totalPoints: pts,
            points: pts,
            starsCount: Math.max(0, Math.floor(pts / 10))
          };
        });

        // Merge with defaults in case of missing or empty keys
        const loadedDb: DatabaseSchema = {
          ...initialData,
          ...parsed,
          branches: (parsed.branches && parsed.branches.length > 0) ? parsed.branches : initialData.branches,
          trainees: this.deduplicateTrainees(normalizedTrainees.length > 0 ? normalizedTrainees : initialData.trainees),
          trainers: (parsed.trainers && parsed.trainers.length > 0) ? parsed.trainers : initialData.trainers,
          courses: (parsed.courses && parsed.courses.length > 0) ? parsed.courses : initialData.courses,
          groups: (parsed.groups && parsed.groups.length > 0) ? parsed.groups : initialData.groups,
          attendance: (parsed.attendance && parsed.attendance.length > 0) ? parsed.attendance : (initialData.attendance || []),
          attendanceArchiveSummary: (parsed.attendanceArchiveSummary && typeof parsed.attendanceArchiveSummary === 'object') ? parsed.attendanceArchiveSummary : {},
          certificateTemplates: (parsed.certificateTemplates && parsed.certificateTemplates.length > 0) ? parsed.certificateTemplates : initialData.certificateTemplates,
          exams: (parsed.exams && parsed.exams.length > 0) ? parsed.exams : initialData.exams,
          questions: (parsed.questions && parsed.questions.length > 0) ? parsed.questions : initialData.questions,
          pointTransactions: (parsed.pointTransactions && parsed.pointTransactions.length > 0) ? parsed.pointTransactions : initialData.pointTransactions,
          deviceCommands: this.pruneStaleDeviceCommands(Array.isArray(parsed.deviceCommands) ? parsed.deviceCommands : (initialData as any).deviceCommands || []),
          certificates: this.deduplicateCertificates(
            (parsed.certificates && parsed.certificates.length > 0) ? parsed.certificates : initialData.certificates,
            normalizedTrainees,
            (parsed.groups && parsed.groups.length > 0) ? parsed.groups : initialData.groups
          ),
          trainerAttestations: parsed.trainerAttestations || [],
          portalMessages: Array.isArray(parsed.portalMessages) ? parsed.portalMessages : [],
          notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
          homeworkSubmissions: Array.isArray(parsed.homeworkSubmissions) ? parsed.homeworkSubmissions : [],
          homeworkArchiveNotes: Array.isArray(parsed.homeworkArchiveNotes) ? parsed.homeworkArchiveNotes : [],
          badges: Array.isArray(parsed.badges) ? parsed.badges : [],
          schedules: Array.isArray(parsed.schedules) ? parsed.schedules : [],
          session_attendance_records: Array.isArray(parsed.session_attendance_records) ? parsed.session_attendance_records : [],
          sessionGrades: Array.isArray(parsed.sessionGrades) ? parsed.sessionGrades : [],
          languageProfiles: (parsed.languageProfiles && typeof parsed.languageProfiles === 'object' && !Array.isArray(parsed.languageProfiles)) ? parsed.languageProfiles : {},
          languageActivities: Array.isArray(parsed.languageActivities) ? parsed.languageActivities : [],
          languageSubmissions: Array.isArray(parsed.languageSubmissions) ? parsed.languageSubmissions : [],
          secretTreasuryState: parsed.secretTreasuryState || undefined,
          users: existingUsers,
          settings: {
            ...initialData.settings,
            ...(parsed.settings || {}),
            email: parsed.settings?.email !== undefined ? parsed.settings.email : 'info@success-center.eg',
            address: parsed.settings?.address !== undefined ? parsed.settings.address : 'جمهورية مصر العربية',
            vodafoneCash: (!parsed.settings?.vodafoneCash || parsed.settings.vodafoneCash === '01012345678') ? '01001500686' : parsed.settings.vodafoneCash,
            instapay: (!parsed.settings?.instapay || parsed.settings.instapay === 'nagah@instapay') ? 'm_bkeet@instapay' : parsed.settings.instapay,
            phone: (!parsed.settings?.phone || parsed.settings.phone === '01012345678') ? '01001500686' : parsed.settings.phone,
            primaryPhone: (!parsed.settings?.primaryPhone || parsed.settings.primaryPhone === '01012345678') ? '01001500686' : parsed.settings.primaryPhone,
            rolePermissions: parsed.settings?.rolePermissions?.length ? parsed.settings.rolePermissions : initialData.settings.rolePermissions
          },
          pointRules: parsed.pointRules?.length ? parsed.pointRules : defaultPointRules
        };

        const loadedIsMinimalSeed = isMinimalSeedDataForD1(loadedDb);
        // Critical: never treat a 3-trainee minimal seed file as a real local DB (otherwise ensureHydrated skips full cloud hydration)
        this.hasLocalDbFile = !loadedIsMinimalSeed;

        const integrityReport = reconcileTraineeIntegrity(loadedDb);
        const recoveredFromFallback = loadedSourceLabel !== '' && loadedSourceLabel !== 'DB_FILE';
        if (
          !loadedIsMinimalSeed &&
          (recoveredFromFallback || (integrityReport.fixedTrainees + integrityReport.fixedExamResults + integrityReport.fixedOther) > 0) &&
          !isServerless &&
          !process.env.K_SERVICE
        ) {
          try {
            this.ensureDataDir();
            const repairedJson = JSON.stringify(loadedDb);
            const tmpDb = `${DB_FILE}.${process.pid}.repair.tmp`;
            fs.writeFileSync(tmpDb, repairedJson, 'utf-8');
            fs.renameSync(tmpDb, DB_FILE);
            if (Array.isArray(loadedDb.trainees) && loadedDb.trainees.length > 0) {
              const tmpVault = `${VAULT_FILE}.${process.pid}.repair.tmp`;
              fs.writeFileSync(tmpVault, JSON.stringify(loadedDb.trainees), 'utf-8');
              fs.renameSync(tmpVault, VAULT_FILE);
            }
            if (recoveredFromFallback) {
              console.log(`[DB] Self-healed primary database.json from ${loadedSourceLabel}`);
            } else {
              console.log('[DB] Auto-repaired trainee code integrity on load:', integrityReport);
            }
          } catch {}
        }
        this.purgeObsoleteDemoRecords(loadedDb);
        return loadedDb;
      }
    } catch (err) {
      console.warn('[DB] Error loading database, falling back to initialData:', err);
    }
    
    // Note: Do NOT persist fallback initialData to disk or cloud to protect real data
    this.hasLocalDbFile = false;
    return JSON.parse(JSON.stringify(initialData));
  }

  public getData(): DatabaseSchema {
    return this.data;
  }

  public startTransaction(): DatabaseSchema {
    // Returns a deep copy of the database to perform isolated operations
    return JSON.parse(JSON.stringify(this.data));
  }

  public commitTransaction(txData: DatabaseSchema) {
    // Commit the changes by replacing the main database with the transaction state
    this.data = txData;
    this.saveDataDirect(this.data);
  }

  public scheduleLocalSave(delayMs = 350) {
    this.lastLocalMutationTime = Date.now();
    if (this.saveTimeout) {
      clearTimeout(this.saveTimeout);
    }
    this.saveTimeout = setTimeout(() => {
      this.saveTimeout = null;
      this.saveDataDirect(this.data, false, true).catch(() => {});
    }, delayMs);
  }

  public async flushLocalAndDeltaSync(options: {
    reason?: string;
    timeoutMs?: number;
    syncCloud?: boolean;
  } = {}): Promise<{
    localSaved: boolean;
    flushed: string[];
    failed: string[];
    timedOut: boolean;
  }> {
    const reason = options.reason || 'lifecycle_flush';
    const timeoutMs = Math.max(500, Math.min(8000, Number(options.timeoutMs) || 2800));
    let localSaved = false;
    try {
      await this.saveDataDirect(this.data, true, true);
      localFirstSyncEngine.recordLocalSaveTimestamp();
      localSaved = true;
    } catch {}

    if (options.syncCloud === false) {
      return { localSaved, flushed: [], failed: [], timedOut: false };
    }

    // Re-queue any pending collections from persistent syncOutbox so crash-recovered deltas flush too
    for (const col of localFirstSyncEngine.getPendingCollections()) {
      if (col === 'wallPosts') {
        this.pendingWallSync = true;
      } else if (CORE_COLLECTION_SET.has(col)) {
        this.dirtyCollections.add(col);
      }
    }

    if (this.dirtyCollections.size === 0 && !this.pendingWallSync) {
      return { localSaved, flushed: [], failed: [], timedOut: false };
    }

    let timedOut = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    try {
      const result = await Promise.race([
        this.flushDirtyCollectionsToCloud(),
        new Promise<{ flushed: string[]; failed: string[]; totalWrites: number }>((resolve) => {
          timer = setTimeout(() => {
            timedOut = true;
            resolve({ flushed: [], failed: [], totalWrites: 0 });
          }, timeoutMs);
        })
      ]);
      if (result.flushed.length > 0 || result.failed.length > 0) {
        localFirstSyncEngine.markCollectionsSynced(result.flushed, result.failed, reason);
      }
      return {
        localSaved,
        flushed: result.flushed,
        failed: result.failed,
        timedOut
      };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  public async save() {
    // Default save stays 100% local on disk/laptop to prevent background Firestore quota burn
    return await this.saveDataDirect(this.data, false, true);
  }

  public async saveImmediate() {
    // Immediate local disk/laptop save without triggering full-DB Firestore overwrite
    return await this.saveDataDirect(this.data, true, true);
  }

  public async saveLocalOnly() {
    return await this.saveDataDirect(this.data, true, true);
  }

  public async saveWithCloudSync() {
    return await this.saveDataDirect(this.data, true, false);
  }

  private async saveDataDirect(data: DatabaseSchema, immediate = false, skipCloudSync = false, allowMinimalSeedWrite = false) {
    this.lastLocalMutationTime = Date.now();
    // Only advance lastRemoteSyncMetaTime when actually syncing to Cloud Firestore;
    // advancing it on saveLocalOnly() would blind this instance to newer cloud deltas saved by another instance!
    if (!skipCloudSync) {
      this.lastRemoteSyncMetaTime = Math.max(this.lastRemoteSyncMetaTime, this.lastLocalMutationTime);
      if (data?.settings) {
        (data.settings as any)._lastRemoteSyncMetaTime = this.lastRemoteSyncMetaTime;
      }
    }
    if (this.saveTimeout) {
      clearTimeout(this.saveTimeout);
      this.saveTimeout = null;
    }
    if (isCloudflareWorkerRuntime()) {
      // Cloudflare Workers have no writable disk: persist to Cloudflare D1 primary DB and keep Firestore as lightweight background backup.
      this.purgeObsoleteDemoRecords(data);
      if (Array.isArray((data as any).deviceCommands)) {
        (data as any).deviceCommands = this.pruneStaleDeviceCommands((data as any).deviceCommands);
      }
      if (data?.settings) {
        (data.settings as any)._lastDbUpdatedAt = this.lastLocalMutationTime;
      }
      let d1Saved = false;
      if (isCloudflareD1Available() && !isMinimalSeedDataForD1(data)) {
        if (this.dirtyCollections.size > 0) {
          const cols = Array.from(this.dirtyCollections);
          if (!cols.includes('settings')) cols.push('settings');
          d1Saved = await this.persistToPrimaryD1(false, 'save_dirty', cols).catch(() => false);
        } else if (immediate) {
          d1Saved = await this.persistToPrimaryD1(true, 'save_full').catch(() => false);
        }
      }
      if (!skipCloudSync && !isFirestoreWriteBlocked()) {
        if (isCloudflareD1Available() && !d1Saved && !isMinimalSeedDataForD1(data)) {
          // D1 failed on Worker: synchronously fail over critical snapshot to Firebase Firestore so nothing is lost
          await saveFullDbToFirestore(data).catch((e) => console.warn('[DB] Firestore failover backup notice:', e));
        } else {
          scheduleCloudflareBackgroundTask(
            saveFullDbToFirestore(data).catch((e) => console.warn('[DB] Secondary Firestore backup notice:', e))
          );
        }
      }
      return;
    }

    try {
      this.ensureDataDir();
      this.purgeObsoleteDemoRecords(data);
      if (Array.isArray((data as any).deviceCommands)) {
        (data as any).deviceCommands = this.pruneStaleDeviceCommands((data as any).deviceCommands);
      }
      // SafeGuard: NEVER crystallize the minimal 3-trainee seed onto disk (even when DB_FILE does not exist yet!)
      // unless explicitly triggered by an intentional admin resetData().
      if (isMinimalSeedDataForD1(data) && !allowMinimalSeedWrite) {
        const traineeCount = Array.isArray(data?.trainees) ? data.trainees.length : 0;
        console.warn(
          `[DB SafeGuard] Skipped writing minimal seed (${traineeCount} trainees) to disk so real vaults/cloud hydration are preserved.`
        );
        return;
      }
      // Automatically extract heavy embedded Base64 blobs (>4KB) to data/media/ so database.json stays lean & fast
      try {
        optimizeEmbeddedMediaInObject(data, 4096);
      } catch (mediaErr) {
        console.warn('[DB] Media extraction notice:', mediaErr);
      }
      // Compact JSON cuts file size & serialization/disk I/O overhead ~22% without losing any field
      const jsonStr = JSON.stringify(data);
      const uniqueSuffix = `${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 6)}.tmp`;
      const tempFile = `${DB_FILE}.${uniqueSuffix}`;

      // Write atomic temp file then replace main
      fs.writeFileSync(tempFile, jsonStr, 'utf-8');
      fs.renameSync(tempFile, DB_FILE);
      localFirstSyncEngine.recordLocalSaveTimestamp();
      if (!isMinimalSeedDataForD1(data)) {
        this.hasLocalDbFile = true;
      }

      // Save secondary backup cleanly (throttled every 30s unless immediate or missing to avoid doubling synchronous disk I/O)
      if (!isServerless) {
        try {
          const nowBackupMs = Date.now();
          const lastBackupMs = (this as any)._lastSecondaryBackupWriteMs || 0;
          if (immediate || !fs.existsSync(BACKUP_FILE) || nowBackupMs - lastBackupMs > 30000) {
            const tempBackup = `${BACKUP_FILE}.${uniqueSuffix}`;
            fs.writeFileSync(tempBackup, jsonStr, 'utf-8');
            fs.renameSync(tempBackup, BACKUP_FILE);
            (this as any)._lastSecondaryBackupWriteMs = nowBackupMs;
          }
        } catch (err) {
          console.warn('[DB] Non-critical BACKUP_FILE write notice:', err);
        }

        // Save permanent trainees vault ONLY for non-minimal datasets (or intentional resets)
        try {
          const nowMs = Date.now();
          const tLen = Array.isArray(data.trainees) ? data.trainees.length : 0;
          const canUpdateVault = !isMinimalSeedDataForD1(data) || allowMinimalSeedWrite;
          if (tLen > 0 && canUpdateVault && (immediate || tLen !== this.lastVaultTraineesCount || nowMs - this.lastVaultWriteTime > 5 * 60 * 1000 || !fs.existsSync(VAULT_FILE))) {
            const tempVault = `${VAULT_FILE}.${uniqueSuffix}`;
            fs.writeFileSync(tempVault, JSON.stringify(data.trainees), 'utf-8');
            fs.renameSync(tempVault, VAULT_FILE);
            this.lastVaultWriteTime = nowMs;
            this.lastVaultTraineesCount = tLen;
          }
        } catch (err) {
          console.warn('[DB] Non-critical VAULT_FILE write notice:', err);
        }

        // Write hourly rotating backup ONLY once per hour (prevents rewriting multi-MB snapshot on every click)
        try {
          const now = new Date();
          const dateStr = now.toISOString().slice(0, 13).replace('T', '_');
          const rotateFile = path.join(BACKUPS_DIR, `backup_${dateStr}.json`);
          if (!fs.existsSync(rotateFile)) {
            fs.writeFileSync(rotateFile, jsonStr, 'utf-8');
            const oldSnapshots = fs.readdirSync(BACKUPS_DIR)
              .filter(f => /^backup_.*\.json$/.test(f))
              .sort()
              .reverse();
            for (const stale of oldSnapshots.slice(3)) {
              try { fs.unlinkSync(path.join(BACKUPS_DIR, stale)); } catch {}
            }
          }
        } catch (err) {
          console.warn('[DB] Non-critical rotating backup write notice:', err);
        }

        // Mirror compact pruned dataset atomically to primary local NAGAH vault (e.g. H:\منصة\NAGAH\Nagah_MS_Fixed_Backup.json)
        // Guarded: never overwrite a populated NAGAH vault with a minimal seed dataset (<= 5 trainees & 0 payments)
        try {
          const mirrorFile = this.resolvePrimaryLocalNagahMirrorFile();
          const tCount = Array.isArray(data.trainees) ? data.trainees.length : 0;
          const pCount = Array.isArray(data.payments) ? data.payments.length : 0;
          const isRealDataset = tCount > 5 || pCount > 0;
          if (mirrorFile && isRealDataset) {
            const nowMirrorMs = Date.now();
            const lastMirrorMs = (this as any)._lastNagahVaultMirrorWriteMs || 0;
            if (immediate || !fs.existsSync(mirrorFile) || nowMirrorMs - lastMirrorMs > 30000) {
              const tempMirror = `${mirrorFile}.${uniqueSuffix}`;
              fs.writeFileSync(tempMirror, jsonStr, 'utf-8');
              fs.renameSync(tempMirror, mirrorFile);
              (this as any)._lastNagahVaultMirrorWriteMs = nowMirrorMs;
            }
          }
        } catch (err) {
          console.warn('[DB] Non-critical local NAGAH vault mirror notice:', err);
        }
      }
    } catch (err) {
      console.warn('[DB] Note: saveDataDirect could not persist to local disk (stateless/read-only environment):', err);
    }

    if (skipCloudSync) {
      return;
    }

    // Manual full sync to Cloud Firestore when explicitly requested via saveWithCloudSync
    try {
      await saveFullDbToFirestore(data, immediate, true);
    } catch (err) {
      console.warn('[DB] Firestore sync non-fatal warning:', err);
    }
  }

  public logAudit(log: Omit<AuditLog, 'id' | 'timestamp'>) {
    const newLog: AuditLog = {
      ...log,
      id: 'log-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
      timestamp: new Date().toISOString()
    };
    this.data.auditLogs.unshift(newLog);
    if (this.data.auditLogs.length > 200) {
      this.data.auditLogs = this.data.auditLogs.slice(0, 200);
    }
    this.scheduleLocalSave(500);
  }

  public recordSmartStorageAlert(
    alertKey: string,
    title: string,
    message: string,
    type: SystemNotification['type'] = 'system'
  ) {
    try {
      const now = Date.now();
      const map: Record<string, number> = ((this as any)._smartAlertCooldowns ||= {});
      if (map[alertKey] && now - map[alertKey] < 15 * 60 * 1000) {
        return;
      }
      map[alertKey] = now;
      if (alertKey.includes('failover') || alertKey.includes('pressure') || alertKey.includes('unavailable')) {
        (this as any)._inD1FailoverState = true;
      }
      const events: Array<{ key: string; title: string; message: string; at: string }> = ((this as any)._failoverEvents ||= []);
      events.unshift({ key: alertKey, title, message, at: new Date(now).toISOString() });
      if (events.length > 20) events.length = 20;
      this.addNotification({ title, message, type });
    } catch {}
  }

  public getSmartStorageHealthReport() {
    const d1Status = getD1RuntimeStatus();
    const readBlocked = isFirestoreReadBlocked();
    const writeBlocked = isFirestoreWriteBlocked();
    const hasD1Real = Boolean(d1Status.enabled && d1Status.schemaInitialized && d1Status.traineesCount > 5);
    const localReal = this.hasRealData();
    const driveMeta: any = (this.data as any)?.googleDriveSync || {};
    const driveConnected = Boolean(driveMeta?.enabled || driveMeta?.lastBackupAt || driveMeta?.lastSyncAt || driveMeta?.folderId);
    const notifs = Array.isArray(this.data?.notifications) ? this.data.notifications : [];
    const unreadCount = notifs.filter((n: any) => n && !n.read && n.isRead !== true).length;

    let activeTier: 'cloudflare_d1' | 'firebase_firestore' | 'local_disk' | 'seed_only' = 'seed_only';
    if (d1Status.enabled && !d1Status.lastError && hasD1Real) {
      activeTier = 'cloudflare_d1';
    } else if (!readBlocked && (this.isFirestoreHydrated || localReal)) {
      activeTier = 'firebase_firestore';
    } else if (localReal) {
      activeTier = 'local_disk';
    }

    const degradedSeedFallback = activeTier === 'seed_only';
    const degradedReasonAr = degradedSeedFallback
      ? !d1Status.enabled && readBlocked
        ? 'بيئة المعاينة الحالية غير متصلة بقاعدة Cloudflare D1، وملفات البيانات المحلية غير موجودة، وكوتا قراءة Firebase اليومية ممتلئة مؤقتاً — لذا تُعرض 3 بيانات تجريبية فقط. بياناتك الحقيقية محفوظة وآمنة بالكامل على المنصة الرئيسية.'
        : 'تعمل هذه النسخة مؤقتاً على البيانات التجريبية الافتراضية لعدم توفر اتصال بقاعدة البيانات الرئيسية في هذه البيئة.'
      : null;

    return {
      activeTier,
      degradedSeedFallback,
      degradedReasonAr,
      authoritativeProductionUrl: 'https://t.nagah.workers.dev',
      tiers: {
        tier1_cloudflareD1: {
          role: 'primary',
          ...d1Status,
          status: !d1Status.enabled
            ? 'not_bound'
            : d1Status.lastError
            ? 'error'
            : hasD1Real
            ? 'healthy'
            : 'empty_or_cold'
        },
        tier2_firebaseFirestore: {
          role: 'hot_failover',
          readBlocked,
          writeBlocked,
          status: readBlocked && writeBlocked
            ? 'quota_exhausted'
            : readBlocked
            ? 'write_only_standby'
            : (this as any)._inD1FailoverState
            ? 'active_failover'
            : 'standby_ready'
        },
        tier3_localStorageDisk: {
          role: 'local_fallback',
          available: !isCloudflareWorkerRuntime(),
          hasRealData: localReal,
          traineesCount: Array.isArray(this.data?.trainees) ? this.data.trainees.length : 0,
          examsCount: Array.isArray(this.data?.exams) ? this.data.exams.length : 0,
          status: localReal ? 'healthy' : 'seed_only'
        },
        tier4_googleDrive: {
          role: 'disaster_recovery_archive',
          connected: driveConnected,
          lastSyncAtIso: driveMeta?.lastBackupAt || driveMeta?.lastSyncAt || null,
          status: driveConnected ? 'linked' : 'not_linked'
        }
      },
      notificationsCenter: {
        total: notifs.length,
        unread: unreadCount,
        persistedInD1: Boolean(d1Status.enabled)
      },
      recentFailoverEvents: ((this as any)._failoverEvents || []).slice(0, 10),
      checkedAt: new Date().toISOString()
    };
  }

  public addNotification(notification: Omit<SystemNotification, 'id' | 'createdAt' | 'read'>) {
    if (!Array.isArray(this.data.notifications)) {
      this.data.notifications = [];
    }
    const newNotif: SystemNotification = {
      ...notification,
      id: 'notif-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
      createdAt: new Date().toISOString(),
      read: false
    };
    this.data.notifications.unshift(newNotif);
    if (this.data.notifications.length > 80) {
      this.data.notifications = this.data.notifications.slice(0, 80);
    }
    this.scheduleLocalSave(500);
    // On Cloudflare D1 / Workers, persist notifications immediately so the bell center survives cold starts
    if (isCloudflareD1Available()) {
      this.persistToPrimaryD1(false, 'notification', ['notifications']).catch(() => {});
    }
  }

  public getPrefixForGradeOrCourse(gradeOrCourse?: string): string {
    if (!gradeOrCourse) {
      return this.data.settings.traineeCodePrefix || 'A';
    }
    const clean = String(gradeOrCourse).trim();
    const prefixes = this.data.settings.gradePrefixes || {};
    
    // Exact match in settings
    if (prefixes[clean]) return prefixes[clean];

    // Normalized representation
    const norm = clean.toLowerCase()
      .replace(/[أإآ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/[\s_\-]/g, '');

    // 1. Preparatory Grades (المرحلة الإعدادية) - STRICT PRIORITY
    if (norm.includes('اعدادي') || norm.includes('prep') || norm.includes('ictp') || norm.includes('ict-p') || norm.includes('p1') || norm.includes('p2') || norm.includes('p3')) {
      if (norm.includes('اول') || norm.includes('1') || norm.includes('p1')) return 'D';
      if (norm.includes('ثاني') || norm.includes('تاني') || norm.includes('2') || norm.includes('p2')) return 'E';
      if (norm.includes('ثالث') || norm.includes('تالت') || norm.includes('3') || norm.includes('p3')) return 'F';
      return 'D';
    }

    // 2. Secondary Grades (المرحلة الثانوية) - STRICT PRIORITY
    if (norm.includes('ثانوي') || norm.includes('sec') || norm.includes('icts') || norm.includes('ict-s') || norm.includes('s1') || norm.includes('s2') || norm.includes('s3')) {
      if (norm.includes('اول') || norm.includes('1') || norm.includes('s1') || norm.includes('sec1')) return 'G';
      if (norm.includes('ثاني') || norm.includes('تاني') || norm.includes('2') || norm.includes('s2') || norm.includes('sec2')) return 'H';
      if (norm.includes('ثالث') || norm.includes('تالت') || norm.includes('3') || norm.includes('s3') || norm.includes('sec3')) return 'I';
      return 'G';
    }

    // 3. Primary Grades (المرحلة الابتدائية) - STRICT PRIORITY
    if (norm.includes('رابع') || norm.includes('رابعه') || norm.includes('4ابتدائي') || norm.includes('ابتدائي4') || norm.includes('ict4') || norm.includes('grade4') || norm.includes('primary4') || norm === '4' || norm === 'صف4' || norm.includes('الرابع')) return 'A';
    if (norm.includes('خامس') || norm.includes('خامسه') || norm.includes('5ابتدائي') || norm.includes('ابتدائي5') || norm.includes('ict5') || norm.includes('grade5') || norm.includes('primary5') || norm === '5' || norm === 'صف5' || norm.includes('الخامس')) return 'B';
    if (norm.includes('سادس') || norm.includes('سادسه') || norm.includes('ساته') || norm.includes('6ابتدائي') || norm.includes('ابتدائي6') || norm.includes('ict6') || norm.includes('grade6') || norm.includes('primary6') || norm === '6' || norm === 'صف6' || norm.includes('السادس')) return 'C';

    // Check if exact normalized match in settings prefixes keys
    for (const [k, v] of Object.entries(prefixes)) {
      const kNorm = k.toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[\s_\-]/g, '');
      if (kNorm === norm) {
        return v;
      }
    }

    return this.data.settings.traineeCodePrefix || 'A';
  }

  public getNextTraineeCode(prefixOrGrade?: string, groupId?: string): string {
    console.log('[DB] getNextTraineeCode: prefixOrGrade=', prefixOrGrade, 'groupId=', groupId);
    let p = 'A';
    if (prefixOrGrade && prefixOrGrade.length === 1 && /[A-Za-z0-9\u0600-\u06FF]/.test(prefixOrGrade)) {
      p = prefixOrGrade.toUpperCase();
    } else if (prefixOrGrade) {
      p = this.getPrefixForGradeOrCourse(prefixOrGrade);
    } else {
      p = this.data.settings.traineeCodePrefix || 'A';
    }
    const len = this.data.settings.autoCodeLength || 3;
    
    const usedCodes = new Set<string>();
    const usedNums = new Set<number>();
    const regex = new RegExp(`^${p}-?(\\d+)$`, 'i');

    for (const t of this.data.trainees || []) {
      if (t && t.code) {
        const c = String(t.code).trim().toUpperCase();
        usedCodes.add(c);
        const match = c.match(regex);
        if (match) {
          const num = parseInt(match[1], 10);
          if (!isNaN(num)) usedNums.add(num);
        }
      }
    }

    // 1. Check if there are any freed codes explicitly recorded for this group/class
    const freedList = this.data.freedTraineeCodes || [];
    if (groupId && Array.isArray(freedList)) {
      const groupFreed = freedList.find(f => 
        f && f.code && 
        f.groupId === groupId && 
        (f.prefix?.toUpperCase() === p || f.code.toUpperCase().startsWith(p)) &&
        !usedCodes.has(f.code.toUpperCase())
      );
      if (groupFreed) {
        console.log('[DB] getNextTraineeCode: Reusing group freed code=', groupFreed.code);
        return groupFreed.code.toUpperCase();
      }
    }

    // 2. Check if any freed code exists for this prefix
    if (Array.isArray(freedList)) {
      const prefixFreed = freedList.find(f => 
        f && f.code && 
        (f.prefix?.toUpperCase() === p || f.code.toUpperCase().startsWith(p)) &&
        !usedCodes.has(f.code.toUpperCase())
      );
      if (prefixFreed) {
        console.log('[DB] getNextTraineeCode: Reusing prefix freed code=', prefixFreed.code);
        return prefixFreed.code.toUpperCase();
      }
    }

    // 3. Gap detection: find the smallest positive integer n >= 1 not currently used in sequence
    let candidateNum = 1;
    while (usedNums.has(candidateNum)) {
      candidateNum++;
    }

    let candidate = `${p}${String(candidateNum).padStart(len, '0')}`;
    while (usedCodes.has(candidate.toUpperCase())) {
      candidateNum++;
      candidate = `${p}${String(candidateNum).padStart(len, '0')}`;
    }

    console.log('[DB] getNextTraineeCode: allocated candidate=', candidate);
    return candidate;
  }

  public recalculateTraineeRankings() {
    try {
      if (!this.data.trainees || !Array.isArray(this.data.trainees)) return;
      
      // Sort trainees by total points descending, filtering out invalid items
      const validTrainees = this.data.trainees.filter(t => t && t.id);
      const sorted = [...validTrainees].sort((a, b) => (b.totalPoints || 0) - (a.totalPoints || 0));
      let currentRank = 1;
      sorted.forEach((t, index) => {
        if (index > 0 && (t.totalPoints || 0) < (sorted[index - 1].totalPoints || 0)) {
          currentRank = index + 1;
        }
        const found = this.data.trainees.find(tr => tr && tr.id === t.id);
        if (found) {
          found.ranking = currentRank;
          const pts = Number(found.totalPoints !== undefined ? found.totalPoints : (found.points || 0));
          found.starsCount = Math.max(0, Math.floor(pts / 10));
        }
      });
      this.scheduleLocalSave(500);
    } catch (err) {
      console.warn('[DB] recalculateTraineeRankings notice:', err);
    }
  }

  public recalculateTrainerFinances(trainerId?: string) {
    try {
      if (!this.data.trainers || !Array.isArray(this.data.trainers)) return;
      const trainersToUpdate = trainerId 
        ? this.data.trainers.filter(t => t && t.id === trainerId)
        : this.data.trainers.filter(t => Boolean(t && t.id));

      const coursesList = Array.isArray(this.data.courses) ? this.data.courses : [];
      const groupsList = Array.isArray(this.data.groups) ? this.data.groups : [];
      const allTrainersList = Array.isArray(this.data.trainers) ? this.data.trainers : [];
      const traineesList = Array.isArray(this.data.trainees) ? this.data.trainees : [];
      const paymentsList = Array.isArray(this.data.payments) ? this.data.payments : [];
      const settlementsList = Array.isArray(this.data.trainerSettlements) ? this.data.trainerSettlements : [];
      const attendanceList = Array.isArray(this.data.attendance) ? this.data.attendance : [];

      const sessionCountsByGroup = buildGroupSessionCountsByTrainer(attendanceList);
      const validPayments = paymentsList.filter((p) => p && p.status !== 'rejected' && p.status !== 'pending');

      const earnedByTrainerId: Record<string, number> = {};
      for (const p of validPayments) {
        const alloc = computePaymentTrainerAllocation(p, {
          groups: groupsList,
          courses: coursesList,
          trainers: allTrainersList,
          trainees: traineesList,
          sessionCountsByGroup
        });
        for (const share of alloc.shares) {
          earnedByTrainerId[share.trainerId] = (earnedByTrainerId[share.trainerId] || 0) + share.amount;
        }
      }

      for (const trainer of trainersToUpdate) {
        if (!trainer || !trainer.id) continue;

        // Collectors / accountants do not earn instructor course percentage commissions
        if ((trainer as any).portalRole === 'collector') {
          trainer.totalEarned = 0;
          trainer.totalPaid = 0;
          trainer.balanceDue = 0;
          trainer.remainingDues = 0;
          continue;
        }

        let totalEarned = 0;
        if (
          trainer.commissionType === 'fixed_per_session' ||
          trainer.commissionType === 'fixed_per_hour' ||
          trainer.commissionType === 'per_hour'
        ) {
          const trainerSessions = Object.values(sessionCountsByGroup).reduce(
            (sum, gMap) => sum + Number(gMap?.[trainer.id] || 0),
            0
          );
          const rateVal = Number(trainer.commissionRate ?? trainer.commissionValue ?? 0);
          totalEarned = Math.round(trainerSessions * rateVal);
        } else if (trainer.commissionType === 'per_trainee') {
          const rateVal = Number(trainer.commissionRate ?? trainer.commissionValue ?? 0);
          const activeStudentsCount = traineesList.filter(
            (t) => t && t.status === 'active' && (t.trainerId === trainer.id || groupsList.some((g) => g.id === t.groupId && g.trainerId === trainer.id))
          ).length;
          totalEarned = Math.round(activeStudentsCount * rateVal);
        } else {
          totalEarned = Math.round(earnedByTrainerId[trainer.id] || 0);
        }

        // Settlements paid to trainer
        const paid = settlementsList
          .filter(s => s && s.trainerId === trainer.id)
          .reduce((sum, s) => sum + (Number(s?.amount) || 0), 0);

        trainer.totalEarned = totalEarned;
        trainer.totalPaid = paid;
        trainer.balanceDue = Math.max(0, totalEarned - paid);
        trainer.remainingDues = trainer.balanceDue;
      }
      this.scheduleLocalSave(500);
    } catch (err) {
      console.warn('[DB] recalculateTrainerFinances notice:', err);
    }
  }

  public getPasswordHash(userId: string): string | undefined {
    const matchedUser = (this.data?.users || []).find(
      (u: any) => u && (u.id === userId || (typeof u.username === 'string' && u.username.toLowerCase() === String(userId).toLowerCase()))
    ) as any;
    if (matchedUser && typeof matchedUser.passwordHash === 'string' && matchedUser.passwordHash) {
      return matchedUser.passwordHash;
    }
    if ((userId === 'user-admin' || matchedUser?.username?.toLowerCase() === 'admin') && process.env.ADMIN_DEFAULT_PASSWORD) {
      return hashPassword(process.env.ADMIN_DEFAULT_PASSWORD);
    }
    return userPasswordMap[userId];
  }

  public setPassword(userId: string, plainText: string) {
    const hashed = hashPassword(plainText);
    userPasswordMap[userId] = hashed;
    const matchedUser = (this.data?.users || []).find((u: any) => u && u.id === userId) as any;
    if (matchedUser) {
      matchedUser.passwordHash = hashed;
    }
  }

  public restore(snapshot: DatabaseSchema) {
    const now = Date.now();
    this.data = {
      ...initialData,
      ...snapshot
    };
    if (this.data?.settings) {
      (this.data.settings as any)._lastDbUpdatedAt = now;
      (this.data.settings as any)._lastRestoredAt = new Date(now).toISOString();
    }
    this.markHydratedFromRestore();
    if (isCloudflareD1Available()) {
      this.persistToPrimaryD1(true, 'restore_full').catch(() => {});
    }
    this.saveDataDirect(this.data, true, false);
    this.recalculateTraineeRankings();
    this.recalculateTrainerFinances();
  }

  public recalculateAll() {
    for (const trainee of this.data.trainees) {
      const traineePayments = this.data.payments.filter(p => p.traineeId === trainee.id);
      const totalPaid = traineePayments.reduce((sum, p) => sum + (p.amount || 0), 0);
      trainee.paidAmount = totalPaid;

      // Smart fee auto-resolution if feeAmount is 0 or missing
      let fee = Number(trainee.feeAmount) || 0;
      if (fee === 0) {
        if (trainee.groupId) {
          const grp = this.data.groups.find(g => g.id === trainee.groupId);
          if (grp && grp.feeAmount !== undefined && grp.feeAmount !== null && Number(grp.feeAmount) > 0) {
            fee = Number(grp.feeAmount);
          }
        }
        if (fee === 0 && trainee.courseId) {
          const crs = this.data.courses.find(c => c.id === trainee.courseId);
          if (crs && (crs.feeAmount || crs.price)) {
            fee = Number(crs.feeAmount || crs.price);
          }
        }
        if (fee === 0) {
          fee = 500; // default standard course fee fallback
        }
        trainee.feeAmount = fee;
      }

      trainee.netAmount = Math.max(0, fee - (trainee.discountAmount || 0));
      trainee.remainingAmount = Math.max(0, trainee.netAmount - trainee.paidAmount);

      if (!trainee.courseIds) {
        trainee.courseIds = trainee.courseId ? [trainee.courseId] : [];
      } else if (trainee.courseIds.length > 0 && !trainee.courseId) {
        trainee.courseId = trainee.courseIds?.[0];
      }
    }
    this.recalculateTraineeRankings();
    this.recalculateTrainerFinances();
  }

  public resetData(options: {
    trainees?: boolean;
    payments?: boolean;
    expenses?: boolean;
    trainers?: boolean;
    courses?: boolean;
    attendance?: boolean;
    exams?: boolean;
    auditLogs?: boolean;
    screenshotsArchive?: boolean;
    treasuryNet?: boolean;
    fullReset?: boolean;
  }) {
    if (options.fullReset) {
      const currentUsers = this.data.users?.length ? this.data.users : initialData.users;
      const currentBranches = this.data.branches?.length ? this.data.branches : initialData.branches;
      const currentSettings = this.data.settings ? this.data.settings : initialData.settings;
      const currentTemplates = this.data.certificateTemplates?.length ? this.data.certificateTemplates : initialData.certificateTemplates;
      const currentPointRules = this.data.pointRules?.length ? this.data.pointRules : initialData.pointRules;

      this.data = {
        ...JSON.parse(JSON.stringify(initialData)),
        users: currentUsers,
        branches: currentBranches,
        settings: currentSettings,
        certificateTemplates: currentTemplates,
        pointRules: currentPointRules,
        trainees: [],
        trainers: [],
        courses: [],
        programs: [],
        groups: [],
        attendance: [],
        payments: [],
        expenses: [],
        trainerSettlements: [],
        pointTransactions: [],
        exams: [],
        questions: [],
        examResults: [],
        interactiveSessions: [],
        certificates: [],
        notifications: initialData.notifications || []
      };
    } else {
      if (options.trainees) {
        this.data.trainees = [];
        this.data.pointTransactions = [];
        this.data.attendance = [];
        this.data.examResults = [];
        this.data.certificates = [];
        this.data.traineeScreenshots = [];
      }
      if (options.payments) {
        this.data.payments = [];
      }
      if (options.expenses) {
        this.data.expenses = [];
      }
      if (options.treasuryNet) {
        this.data.payments = [];
        this.data.expenses = [];
        this.data.trainerSettlements = [];
      }
      if (options.trainers) {
        this.data.trainers = [];
        this.data.trainerSettlements = [];
      }
      if (options.courses) {
        this.data.courses = [];
        this.data.programs = [];
        this.data.groups = [];
      }
      if (options.attendance) {
        this.data.attendance = [];
      }
      if (options.exams) {
        this.data.exams = [];
        this.data.questions = [];
        this.data.examResults = [];
      }
      if (options.auditLogs) {
        this.data.auditLogs = [];
      }
    }
    // Synchronously write directly to disk to ensure immediate reset persistence
    this.saveDataDirect(this.data, true, false, true);
    this.recalculateTraineeRankings();
    this.recalculateTrainerFinances();
  }

  public async pullFromConfiguredCloudUrlIfEmpty(authCreds?: {
    username?: string;
    password?: string;
    token?: string;
  }): Promise<{ pulled: boolean; source?: string; traineesCount?: number }> {
    if (this.hasRealData()) {
      return { pulled: false };
    }
    if (isCloudflareWorkerRuntime() || isCloudflareD1Available()) {
      return { pulled: false };
    }
    if (process.env.NAGAH_PAUSE_EXTERNAL_CLOUD_SYNC === '1') {
      return { pulled: false };
    }
    const rawCloudUrl = String(
      process.env.NAGAH_CLOUD_URL || (process.env.NAGAH_LOCAL_DATA_DIR ? 'https://t.nagah.workers.dev' : '')
    ).trim();
    if (!rawCloudUrl) {
      return { pulled: false };
    }

    let cloudBase = '';
    try {
      const parsed = new URL(rawCloudUrl.startsWith('http') ? rawCloudUrl : `https://${rawCloudUrl}`);
      const host = (parsed.hostname || '').toLowerCase();
      const isPrivateOrLocal =
        host === 'localhost' ||
        host === '127.0.0.1' ||
        host === '::1' ||
        host === '[::1]' ||
        host.startsWith('169.254.') ||
        host.startsWith('10.') ||
        host.startsWith('192.168.') ||
        /^172\.(1[6-9]|2\d|3[0-1])\./.test(host);
      if ((parsed.protocol !== 'https:' && parsed.protocol !== 'http:') || isPrivateOrLocal) {
        return { pulled: false };
      }
      cloudBase = `${parsed.origin}`.replace(/\/+$/, '');
    } catch {
      return { pulled: false };
    }

    try {
      let bearerToken = authCreds?.token ? String(authCreds.token).trim() : '';

      if (!bearerToken && authCreds?.username && authCreds?.password) {
        const loginCtrl = new AbortController();
        const loginTimer = setTimeout(() => loginCtrl.abort(), 4500);
        try {
          const loginRes = await fetch(`${cloudBase}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({
              username: String(authCreds.username).trim(),
              password: String(authCreds.password)
            }),
            signal: loginCtrl.signal
          });
          if (loginRes.ok) {
            const loginJson: any = await loginRes.json().catch(() => null);
            const role = String(loginJson?.user?.role || '');
            if (loginJson?.token && ['super_admin', 'admin', 'branch_manager', 'accountant'].includes(role)) {
              bearerToken = String(loginJson.token);
            }
          }
        } finally {
          clearTimeout(loginTimer);
        }
      }

      if (!bearerToken) {
        return { pulled: false };
      }

      const backupCtrl = new AbortController();
      const backupTimer = setTimeout(() => backupCtrl.abort(), 9000);
      let cloudSnapshot: any = null;
      try {
        const backupRes = await fetch(`${cloudBase}/api/backup`, {
          method: 'GET',
          headers: {
            Accept: 'application/json',
            Authorization: `Bearer ${bearerToken}`
          },
          signal: backupCtrl.signal
        });
        if (!backupRes.ok) {
          return { pulled: false };
        }
        cloudSnapshot = await backupRes.json().catch(() => null);
      } finally {
        clearTimeout(backupTimer);
      }

      if (!cloudSnapshot || typeof cloudSnapshot !== 'object' || isMinimalSeedDataForD1(cloudSnapshot)) {
        return { pulled: false };
      }

      // Populate userPasswordMap immediately before restore saves
      if (Array.isArray(cloudSnapshot.users)) {
        for (const u of cloudSnapshot.users) {
          if (u && u.id && typeof u.passwordHash === 'string' && u.passwordHash) {
            userPasswordMap[u.id] = u.passwordHash;
          }
        }
      }

      this.restore(cloudSnapshot);
      const count = Array.isArray(this.data?.trainees) ? this.data.trainees.length : 0;
      console.log(`[DB] Auto-hydrated desktop local DB from ${cloudBase} (${count} trainees).`);
      return { pulled: true, source: cloudBase, traineesCount: count };
    } catch {
      return { pulled: false };
    }
  }

  public getScopedGroupBundle(groupId: string, sinceMs = 0) {
    const gid = String(groupId || '').trim();
    const safeData = this.data || ({} as any);
    const group = (safeData.groups || []).find((g: any) => String(g?.id) === gid) || null;
    const course = group?.courseId
      ? (safeData.courses || []).find((c: any) => String(c?.id) === String(group.courseId)) || null
      : null;
    const trainer = group?.trainerId
      ? (safeData.trainers || []).find((t: any) => String(t?.id) === String(group.trainerId)) || null
      : null;

    const filterSince = (items: any[]) => {
      if (!sinceMs || sinceMs <= 0) return items;
      return items.filter((item: any) => {
        const ts = new Date(
          item?.updatedAt || item?.lastModifiedAt || item?.createdAt || item?.date || 0
        ).getTime();
        return !ts || ts >= sinceMs;
      });
    };

    const groupTrainees = (safeData.trainees || []).filter(
      (t: any) => t && String(t.groupId || '') === gid && t.status !== 'archived'
    );
    const traineeIds = new Set(groupTrainees.map((t: any) => String(t.id)));

    const attendance = filterSince(
      (safeData.attendance || []).filter(
        (a: any) => a && (String(a.groupId || '') === gid || traineeIds.has(String(a.traineeId || '')))
      )
    );
    const sessionGrades = filterSince(
      (safeData.sessionGrades || []).filter(
        (g: any) => g && (String(g.groupId || '') === gid || traineeIds.has(String(g.traineeId || '')))
      )
    );
    const pointTransactions = filterSince(
      (safeData.pointTransactions || []).filter(
        (p: any) => p && traineeIds.has(String(p.traineeId || ''))
      )
    );
    const payments = filterSince(
      (safeData.payments || []).filter(
        (p: any) => p && traineeIds.has(String(p.traineeId || ''))
      )
    );
    const certificates = filterSince(
      (safeData.certificates || []).filter(
        (c: any) => c && traineeIds.has(String(c.traineeId || ''))
      )
    );
    const exams = (safeData.exams || []).filter(
      (e: any) => e && (String(e.groupId || '') === gid || (group?.courseId && String(e.courseId || '') === String(group.courseId)))
    );

    return {
      groupId: gid,
      fetchedAt: Date.now(),
      version: Math.max(this.lastRemoteSyncMetaTime || 0, this.getGroupSyncVersions()[gid] || Date.now()),
      group,
      course,
      trainer,
      trainees: filterSince(groupTrainees),
      attendance,
      sessionGrades,
      pointTransactions,
      payments,
      certificates,
      exams
    };
  }

  public getGroupSyncVersions(): Record<string, number> {
    const safeData = this.data || ({} as any);
    const versions: Record<string, number> = {};
    const touch = (gid: string | undefined, tsRaw: any) => {
      if (!gid) return;
      const ts = new Date(tsRaw || 0).getTime() || 0;
      if (ts > (versions[gid] || 0)) {
        versions[gid] = ts;
      }
    };
    for (const g of safeData.groups || []) {
      if (g?.id) touch(String(g.id), g.updatedAt || g.createdAt || Date.now());
    }
    for (const t of safeData.trainees || []) {
      if (t?.groupId) touch(String(t.groupId), t.updatedAt || t.createdAt);
    }
    for (const a of safeData.attendance || []) {
      if (a?.groupId) touch(String(a.groupId), a.updatedAt || a.createdAt || a.date);
    }
    for (const s of safeData.sessionGrades || []) {
      if (s?.groupId) touch(String(s.groupId), s.updatedAt || s.createdAt || s.date);
    }
    return versions;
  }
}

export function cascadeTraineeCodeInMemory(
  data: any,
  traineeId: string,
  oldCode: string,
  newCode: string
): { updatedCount: number; updatedExamResults: any[] } {
  if (!data || !newCode) return { updatedCount: 0, updatedExamResults: [] };
  const cleanNew = String(newCode).trim().toUpperCase();
  const cleanOld = String(oldCode || '').trim().toUpperCase();
  let updatedCount = 0;
  const updatedExamResults: any[] = [];

  let traineeObj: any = null;
  if (Array.isArray(data.trainees)) {
    traineeObj = data.trainees.find((t: any) => t && t.id === traineeId);
    if (traineeObj) {
      traineeObj.code = cleanNew;
      traineeObj.studentCode = cleanNew;
      traineeObj.traineeCode = cleanNew;
      updatedCount++;
    }
  }

  if (Array.isArray(data.devices)) {
    for (const d of data.devices) {
      if (!d) continue;
      const dCode = String(d.currentTraineeCode || '').trim().toUpperCase();
      if (d.currentTraineeId === traineeId || (cleanOld && dCode === cleanOld)) {
        d.currentTraineeId = traineeId;
        d.currentTraineeCode = cleanNew;
        if (traineeObj?.fullName) {
          d.currentTraineeName = traineeObj.fullName;
          d.assignedUser = traineeObj.fullName;
        }
        if (traineeObj?.photoUrl || traineeObj?.photo) {
          d.currentTraineePhoto = traineeObj.photoUrl || traineeObj.photo;
        }
        updatedCount++;
      }
    }
  }

  const childCollections = [
    'payments',
    'attendance',
    'examResults',
    'homeworkSubmissions',
    'homeworkArchiveNotes',
    'certificates',
    'badges',
    'traineeBadges',
    'portalMessages',
    'pointTransactions',
    'sessionGrades',
    'languageSubmissions',
    'studentPosts',
    'assignments'
  ];

  for (const col of childCollections) {
    const list = data[col];
    if (!Array.isArray(list)) continue;
    for (const r of list) {
      if (!r || typeof r !== 'object') continue;
      const matchesId = r.traineeId === traineeId || r.studentId === traineeId;
      const rTraineeCode = String(r.traineeCode || '').trim().toUpperCase();
      const rStudentCode = String(r.studentCode || '').trim().toUpperCase();
      const matchesOldCode = cleanOld && (rTraineeCode === cleanOld || rStudentCode === cleanOld) && (!r.traineeId && !r.studentId || matchesId);
      if (matchesId || matchesOldCode) {
        let touched = false;
        if (('traineeCode' in r || col === 'examResults' || col === 'certificates' || col === 'payments') && rTraineeCode !== cleanNew) {
          r.traineeCode = cleanNew;
          touched = true;
        }
        if ('studentCode' in r && rStudentCode !== cleanNew) {
          r.studentCode = cleanNew;
          touched = true;
        }
        if ('code' in r && col === 'certificates' && String(r.code || '').trim().toUpperCase() === cleanOld && cleanOld) {
          r.code = cleanNew;
          touched = true;
        }
        if (touched) {
          updatedCount++;
          if (col === 'examResults') updatedExamResults.push(r);
        }
      }
    }
  }

  if (data.languageProfiles && typeof data.languageProfiles === 'object') {
    const profile = data.languageProfiles[traineeId] || (cleanOld ? data.languageProfiles[cleanOld] : undefined);
    if (profile && typeof profile === 'object') {
      profile.traineeCode = cleanNew;
      profile.studentCode = cleanNew;
      if (!data.languageProfiles[traineeId]) {
        data.languageProfiles[traineeId] = profile;
      }
      updatedCount++;
    }
  }

  if (Array.isArray(data.freedTraineeCodes)) {
    data.freedTraineeCodes = data.freedTraineeCodes.filter(
      (fc: any) => fc && String(fc.code || '').trim().toUpperCase() !== cleanNew
    );
  }

  return { updatedCount, updatedExamResults };
}

export function reconcileTraineeIntegrity(data: any): {
  fixedTrainees: number;
  fixedExamResults: number;
  fixedOther: number;
} {
  let fixedTrainees = 0;
  let fixedExamResults = 0;
  let fixedOther = 0;
  if (!data || !Array.isArray(data.trainees)) {
    return { fixedTrainees, fixedExamResults, fixedOther };
  }

  const traineeById = new Map<string, any>();
  for (const t of data.trainees) {
    if (!t || !t.id) continue;
    const canonical = String(t.code || t.studentCode || t.traineeCode || '').trim().toUpperCase();
    if (canonical) {
      if (
        String(t.code || '').trim().toUpperCase() !== canonical ||
        String(t.studentCode || '').trim().toUpperCase() !== canonical ||
        String(t.traineeCode || '').trim().toUpperCase() !== canonical
      ) {
        t.code = canonical;
        t.studentCode = canonical;
        t.traineeCode = canonical;
        fixedTrainees++;
      }
    }
    traineeById.set(t.id, t);
  }

  // Reconcile group membership cleanly: remove dropped/withdrawn/archived or moved trainees from stale group.traineeIds,
  // and keep currentGroupId synchronized with canonical t.groupId.
  if (Array.isArray(data.groups)) {
    const activeMembersByGroup = new Map<string, Set<string>>();
    for (const g of data.groups) {
      if (g && g.id) activeMembersByGroup.set(String(g.id), new Set<string>());
    }
    for (const t of data.trainees) {
      if (!t || !t.id) continue;
      const st = String(t.status || 'active').trim().toLowerCase();
      const isInactive = st === 'dropped' || st === 'withdrawn' || st === 'archived' || st === 'suspended';
      const canonicalGid = String(t.groupId || '').trim();
      if (t.currentGroupId !== undefined && canonicalGid && String(t.currentGroupId) !== canonicalGid) {
        t.currentGroupId = canonicalGid;
        fixedTrainees++;
      }
      if (!isInactive && canonicalGid && activeMembersByGroup.has(canonicalGid)) {
        activeMembersByGroup.get(canonicalGid)!.add(String(t.id));
      }
    }
    for (const g of data.groups) {
      if (!g || !g.id) continue;
      const gid = String(g.id);
      const validActiveMembers = activeMembersByGroup.get(gid) || new Set<string>();
      const existingIds = Array.isArray(g.traineeIds) ? g.traineeIds.map((id: any) => String(id)) : [];
      // Keep only existing members that don't belong to a DIFFERENT group and aren't dropped/archived, plus any active trainees pointing to this group
      const cleanedSet = new Set<string>();
      for (const tid of existingIds) {
        const tr = traineeById.get(tid);
        if (!tr) continue;
        const st = String(tr.status || 'active').trim().toLowerCase();
        if (st === 'dropped' || st === 'withdrawn' || st === 'archived' || st === 'suspended') continue;
        const trGid = String(tr.groupId || '').trim();
        if (trGid && trGid !== gid) continue;
        cleanedSet.add(tid);
      }
      validActiveMembers.forEach((tid) => cleanedSet.add(tid));
      const cleanedArr = Array.from(cleanedSet);
      if (
        cleanedArr.length !== existingIds.length ||
        cleanedArr.some((id, idx) => existingIds[idx] !== id)
      ) {
        g.traineeIds = cleanedArr;
        fixedOther++;
      }
    }
  }

  if (Array.isArray(data.devices)) {
    for (const d of data.devices) {
      if (!d || !d.currentTraineeId) continue;
      const t = traineeById.get(d.currentTraineeId);
      if (!t) continue;
      if (t.code && String(d.currentTraineeCode || '').trim().toUpperCase() !== t.code) {
        d.currentTraineeCode = t.code;
        fixedOther++;
      }
      if (t.fullName && d.currentTraineeName !== t.fullName) {
        d.currentTraineeName = t.fullName;
        d.assignedUser = t.fullName;
        fixedOther++;
      }
      const livePhoto = t.photoUrl || t.photo || '';
      if (livePhoto && d.currentTraineePhoto !== livePhoto) {
        d.currentTraineePhoto = livePhoto;
        fixedOther++;
      }
    }
  }

  const childCollections = [
    'examResults',
    'payments',
    'attendance',
    'certificates',
    'homeworkSubmissions',
    'homeworkArchiveNotes',
    'traineeBadges',
    'portalMessages',
    'pointTransactions',
    'sessionGrades'
  ];

  for (const col of childCollections) {
    const list = data[col];
    if (!Array.isArray(list)) continue;
    for (const r of list) {
      if (!r || typeof r !== 'object') continue;
      const tid = r.traineeId || r.studentId;
      if (!tid) continue;
      const t = traineeById.get(tid);
      if (!t || !t.code) continue;

      if ('traineeCode' in r && String(r.traineeCode || '').trim().toUpperCase() !== t.code) {
        r.traineeCode = t.code;
        if (col === 'examResults') fixedExamResults++;
        else fixedOther++;
      }
      if ('studentCode' in r && String(r.studentCode || '').trim().toUpperCase() !== t.code) {
        r.studentCode = t.code;
        if (col === 'examResults') fixedExamResults++;
        else fixedOther++;
      }
    }
  }

  return { fixedTrainees, fixedExamResults, fixedOther };
}

export const db = new DatabaseManager();

