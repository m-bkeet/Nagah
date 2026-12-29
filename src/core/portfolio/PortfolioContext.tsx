// ============================================================================
// Nagah Domain: Portfolio & Branches Central Store
// Phase 9 Architecture - Al-Nagah Training & Consulting
// Relational Store with Google Cloud Storage & Supabase/PostgreSQL alignment
// ============================================================================

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { 
  PortfolioEntityType, 
  PortfolioVisibility, 
  ModerationStatus, 
  AssessmentFrequency,
  AchievementItem, 
  Top3Entry, 
  PortfolioEntity, 
  StorageMetadata, 
  AuditLogEntry 
} from '../../types/portfolio';
import { BranchEntity } from '../../types/branches';
import { BranchId } from '../../types/identity';

interface PortfolioContextType {
  branches: BranchEntity[];
  addBranch: (branch: Omit<BranchEntity, 'createdAt' | 'updatedAt' | 'portfolioId'>) => BranchEntity;
  updateBranch: (branchId: string, updates: Partial<BranchEntity>) => void;
  getBranchById: (branchId: string) => BranchEntity | undefined;
  
  achievements: AchievementItem[];
  addAchievement: (item: Omit<AchievementItem, 'id' | 'createdAt' | 'likesCount'>) => AchievementItem;
  updateAchievementStatus: (id: string, status: ModerationStatus, reviewerName?: string) => void;
  deleteAchievement: (id: string) => void;
  
  top3Entries: Top3Entry[];
  awardTop3: (entry: Omit<Top3Entry, 'id' | 'date' | 'status'>) => Top3Entry;
  
  portfolios: Record<string, PortfolioEntity>;
  getPortfolio: (entityType: PortfolioEntityType, entityId: string) => PortfolioEntity;
  updatePortfolio: (publicId: string, updates: Partial<PortfolioEntity>) => void;
  
  storageItems: StorageMetadata[];
  auditLogs: AuditLogEntry[];
  addAuditLog: (entry: Omit<AuditLogEntry, 'id' | 'timestamp'>) => void;
  
  groupAssessmentSettings: Record<string, AssessmentFrequency>;
  setGroupAssessmentFrequency: (groupId: string, freq: AssessmentFrequency) => void;
  
  // Google Drive File Reference Support
  driveSyncedFiles: Array<{ id: string; name: string; mimeType: string; webViewLink: string; size: string }>;
  addDriveSyncedFile: (file: { id: string; name: string; mimeType: string; webViewLink: string; size: string }) => void;
}

const INITIAL_BRANCHES: BranchEntity[] = [
  {
    branchId: 'BRANCH_NAGAH',
    branchCode: 'BR01',
    name: 'فرع النجاح الرئيسي',
    address: 'شارع الجمهورية — برج النور والبركة، الدور الثاني، سوهاج',
    phone: '+20 100 234 5678',
    manager: 'د. عادل النجار',
    status: 'ACTIVE',
    googleMapsUrl: 'https://maps.google.com/?q=26.5569,31.6948',
    coordinates: { lat: 26.5569, lng: 31.6948 },
    description: 'المقر الأكاديمي الرئيسي لمركز النجاح للتدريب والاستشارات — يضم 3 معامل ذكية مجهزة بأحدث شاشات العرض وحواسيب البرمجة.',
    logo: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=150&auto=format&fit=crop&q=60',
    coverImage: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1000&auto=format&fit=crop&q=80',
    portfolioId: 'port-branch-nagah',
    stats: {
      labsCount: 3,
      groupsCount: 18,
      trainersCount: 9,
      studentsCount: 240,
      computersCount: 48,
    },
    createdAt: '2025-01-10T08:00:00Z',
    updatedAt: '2026-08-25T14:30:00Z',
  },
  {
    branchId: 'BRANCH_BADR',
    branchCode: 'BR02',
    name: 'فرع مركز بدر',
    address: 'المجاورة الثانية — الحي المتميز، سنتر الخدمات، مدينة بدر',
    phone: '+20 111 987 6543',
    manager: 'أ. سامح عبد الفتاح',
    status: 'ACTIVE',
    googleMapsUrl: 'https://maps.google.com/?q=30.1416,31.7456',
    coordinates: { lat: 30.1416, lng: 31.7456 },
    description: 'فرع مدينة بدر المتطور لأكاديمية النجاح — مركز تدريب هندسي متكامل مخصص لعلوم البرمجة واللغات والذكاء الاصطناعي.',
    logo: 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=150&auto=format&fit=crop&q=60',
    coverImage: 'https://images.unsplash.com/photo-1497215728101-856f4ea42174?w=1000&auto=format&fit=crop&q=80',
    portfolioId: 'port-branch-badr',
    stats: {
      labsCount: 2,
      groupsCount: 12,
      trainersCount: 6,
      studentsCount: 165,
      computersCount: 32,
    },
    createdAt: '2025-04-15T09:00:00Z',
    updatedAt: '2026-08-26T11:20:00Z',
  },
];

const INITIAL_ACHIEVEMENTS: AchievementItem[] = [
  {
    id: 'ach-1',
    title: 'تطبيق الروبوت الذكي للتحكم بالمعامل (Smart Lab Bot)',
    description: 'مشروع تخرج الطالب أحمد محمد علي باستخدام Python و Open-CV للتعرف التلقائي على بيئة المعمل.',
    type: 'PROJECT',
    mediaUrl: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&auto=format&fit=crop&q=80',
    storageBucket: 'nagah-center-prod-media',
    objectPath: 'center/courses/CRS-PY-101/projects/ach-1.png',
    ownerType: 'STUDENT',
    ownerId: 's1',
    studentId: 's1',
    studentName: 'أحمد محمد علي',
    studentCode: 'A001',
    trainerId: 't1',
    trainerName: 'م. طارق الصاوي',
    groupId: 'grp-1',
    groupName: 'مجموعة المبتدئين — بايثون والمنطق البرمجي',
    courseId: 'CRS-PY-101',
    courseName: 'أساسيات علوم الحاسب والبرمجة بايثون',
    branchId: 'BRANCH_NAGAH',
    branchName: 'فرع النجاح الرئيسي',
    date: '2026-08-20',
    status: 'APPROVED',
    visibility: 'APPROVED_PUBLIC',
    isTop3: true,
    top3Rank: 1,
    likesCount: 38,
    tags: ['Python', 'AI', 'IoT', 'Top1'],
    createdAt: '2026-08-20T10:15:00Z',
    createdBy: 'م. طارق الصاوي',
    approvedBy: 'د. عادل النجار (مدير الفرع)',
    approvedAt: '2026-08-20T12:00:00Z',
  },
  {
    id: 'ach-2',
    title: 'لوحة التحكم التفاعلية للمركز المالي الصغير',
    description: 'تصميم وبرمجة واجهة بيانات تفاعلية باستخدام JavaScript و Chart.js في معمل الحاسب المتقدم.',
    type: 'CODE',
    mediaUrl: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&auto=format&fit=crop&q=80',
    storageBucket: 'nagah-center-prod-media',
    objectPath: 'center/groups/grp-2/ach-2.png',
    ownerType: 'STUDENT',
    ownerId: 's2',
    studentId: 's2',
    studentName: 'سارة خالد إبراهيم',
    studentCode: 'A002',
    trainerId: 't2',
    trainerName: 'أ. هبة النجار',
    groupId: 'grp-2',
    groupName: 'مجموعة الصف الأول الإعدادي (حاسب مدرسي)',
    courseId: 'CRS-SCH-701',
    courseName: 'مادة الحاسب وتكنولوجيا المعلومات — الصف الأول الإعدادي',
    branchId: 'BRANCH_BADR',
    branchName: 'فرع مدينة بدر',
    date: '2026-08-22',
    status: 'APPROVED',
    visibility: 'APPROVED_PUBLIC',
    isTop3: true,
    top3Rank: 2,
    likesCount: 29,
    tags: ['JavaScript', 'Web', 'Top2'],
    createdAt: '2026-08-22T14:20:00Z',
    createdBy: 'أ. هبة النجار',
    approvedBy: 'أ. سامح عبد الفتاح',
    approvedAt: '2026-08-22T16:00:00Z',
  },
  {
    id: 'ach-3',
    title: 'نظام الكشف عن الثغرات واختبار الاختراق الأخلاقي',
    description: 'بحث عملي وتطبيق حقيقي لاختبار أمان الشبكات المحلية وتأمين أجهزة المعمل.',
    type: 'PROJECT',
    mediaUrl: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&auto=format&fit=crop&q=80',
    storageBucket: 'nagah-center-prod-media',
    objectPath: 'center/students/s3/ach-3.png',
    ownerType: 'STUDENT',
    ownerId: 's3',
    studentId: 's3',
    studentName: 'يوسف محمود الشريف',
    studentCode: 'A124',
    trainerId: 't1',
    trainerName: 'م. طارق الصاوي',
    groupId: 'grp-1',
    groupName: 'مجموعة المبتدئين — بايثون والمنطق البرمجي',
    courseId: 'CRS-PY-101',
    courseName: 'أساسيات علوم الحاسب والبرمجة بايثون',
    branchId: 'BRANCH_NAGAH',
    branchName: 'فرع النجاح الرئيسي',
    date: '2026-08-24',
    status: 'APPROVED',
    visibility: 'APPROVED_PUBLIC',
    isTop3: true,
    top3Rank: 3,
    likesCount: 22,
    tags: ['CyberSecurity', 'Networks', 'Top3'],
    createdAt: '2026-08-24T11:00:00Z',
    createdBy: 'م. طارق الصاوي',
    approvedBy: 'د. عادل النجار',
    approvedAt: '2026-08-24T13:30:00Z',
  },
  {
    id: 'ach-4',
    title: 'صورة توثيقية: تكريم الفائزين في هاكاثون بايثون الصيفي',
    description: 'لقطة رسمية من احتفالية تسليم دروع التميز لطلاب معمل البرمجة الذكي.',
    type: 'PHOTO',
    mediaUrl: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=800&auto=format&fit=crop&q=80',
    storageBucket: 'nagah-center-prod-media',
    objectPath: 'center/branches/BRANCH_NAGAH/gallery/hackathon-2026.png',
    ownerType: 'BRANCH',
    ownerId: 'BRANCH_NAGAH',
    branchId: 'BRANCH_NAGAH',
    branchName: 'فرع النجاح الرئيسي',
    date: '2026-08-25',
    status: 'APPROVED',
    visibility: 'APPROVED_PUBLIC',
    likesCount: 54,
    tags: ['Event', 'Hackathon', 'Awards'],
    createdAt: '2026-08-25T16:00:00Z',
    createdBy: 'إدارة العلاقات الأكاديمية',
    approvedBy: 'د. عادل النجار',
    approvedAt: '2026-08-25T17:00:00Z',
  },
  {
    id: 'ach-5',
    title: 'لعبة الفضاء التفاعلية (Space PyGame Adventure)',
    description: 'لعبة ثنائية الأبعاد برمجها الطالب خلال 4 ساعات في الحصة التفاعلية المباشرة.',
    type: 'PROJECT',
    mediaUrl: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=800&auto=format&fit=crop&q=80',
    storageBucket: 'nagah-center-prod-media',
    objectPath: 'center/students/s4/ach-5.png',
    ownerType: 'STUDENT',
    ownerId: 's4',
    studentId: 's4',
    studentName: 'مريم حسام الدين',
    studentCode: 'A004',
    trainerId: 't1',
    trainerName: 'م. طارق الصاوي',
    groupId: 'grp-1',
    groupName: 'مجموعة المبتدئين — بايثون والمنطق البرمجي',
    courseId: 'CRS-PY-101',
    courseName: 'أساسيات علوم الحاسب والبرمجة بايثون',
    branchId: 'BRANCH_NAGAH',
    branchName: 'فرع النجاح الرئيسي',
    date: '2026-08-26',
    status: 'PENDING_APPROVAL',
    visibility: 'UNPUBLISHED',
    likesCount: 0,
    tags: ['PyGame', 'GameDev', 'StudentSubmission'],
    createdAt: '2026-08-26T18:45:00Z',
    createdBy: 'مريم حسام الدين (طالبة عبر البوابة)',
  }
];

const INITIAL_TOP3: Top3Entry[] = [
  {
    id: 'top-1',
    rank: 1,
    studentId: 's1',
    studentName: 'أحمد محمد علي',
    studentCode: 'A001',
    avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80',
    groupId: 'grp-1',
    groupName: 'مجموعة المبتدئين — بايثون والمنطق البرمجي',
    courseName: 'أساسيات علوم الحاسب والبرمجة بايثون',
    branchName: 'فرع النجاح الرئيسي',
    achievementTitle: 'الروبوت الذكي للتحكم بالمعامل (Smart Lab Bot)',
    achievementImage: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=600&auto=format&fit=crop&q=80',
    pointsAwarded: 50,
    date: '2026-08-20',
    status: 'APPROVED',
    awardedByTrainerName: 'م. طارق الصاوي',
  },
  {
    id: 'top-2',
    rank: 2,
    studentId: 's2',
    studentName: 'سارة خالد إبراهيم',
    studentCode: 'A002',
    avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80',
    groupId: 'grp-2',
    groupName: 'مجموعة الصف الأول الإعدادي (حاسب مدرسي)',
    courseName: 'مادة الحاسب وتكنولوجيا المعلومات — الصف الأول الإعدادي',
    branchName: 'فرع مدينة بدر',
    achievementTitle: 'لوحة التحكم التفاعلية للمركز المالي الصغير',
    achievementImage: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=600&auto=format&fit=crop&q=80',
    pointsAwarded: 35,
    date: '2026-08-22',
    status: 'APPROVED',
    awardedByTrainerName: 'أ. هبة النجار',
  },
  {
    id: 'top-3',
    rank: 3,
    studentId: 's3',
    studentName: 'يوسف محمود الشريف',
    studentCode: 'A124',
    avatarUrl: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=100&auto=format&fit=crop&q=80',
    groupId: 'grp-1',
    groupName: 'مجموعة المبتدئين — بايثون والمنطق البرمجي',
    courseName: 'أساسيات علوم الحاسب والبرمجة بايثون',
    branchName: 'فرع النجاح الرئيسي',
    achievementTitle: 'نظام الكشف عن الثغرات واختبار الاختراق الأخلاقي',
    achievementImage: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=600&auto=format&fit=crop&q=80',
    pointsAwarded: 25,
    date: '2026-08-24',
    status: 'APPROVED',
    awardedByTrainerName: 'م. طارق الصاوي',
  }
];

const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'aud-1',
    action: 'PUBLISH',
    user: 'د. عادل النجار',
    role: 'BRANCH_MANAGER',
    entity: 'BRANCH',
    entityId: 'BRANCH_NAGAH',
    details: 'اعتماد ونشر بطاقة فرع النجاح وملف الإنجازات العام على بوابة QR',
    timestamp: '2026-08-26T09:30:00Z',
    result: 'SUCCESS',
  },
  {
    id: 'aud-2',
    action: 'TOP3_AWARD',
    user: 'م. طارق الصاوي',
    role: 'TRAINER',
    entity: 'GROUP',
    entityId: 'grp-1',
    details: 'اختيار وتتويج المراكز الثلاثة الأولى (Top 3) في جلسة مراجعة مشاريع بايثون',
    timestamp: '2026-08-26T12:15:00Z',
    result: 'SUCCESS',
  },
  {
    id: 'aud-3',
    action: 'GENERATE_QR',
    user: 'أ. هبة النجار',
    role: 'TRAINER',
    entity: 'GROUP',
    entityId: 'grp-2',
    details: 'توليد QR الذكي لبطاقة المجموعة وطباعة جدول الحصص الأسبوعي',
    timestamp: '2026-08-26T15:00:00Z',
    result: 'SUCCESS',
  }
];

const PortfolioContext = createContext<PortfolioContextType | null>(null);

export const PortfolioProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [branches, setBranches] = useState<BranchEntity[]>(INITIAL_BRANCHES);
  const [achievements, setAchievements] = useState<AchievementItem[]>(INITIAL_ACHIEVEMENTS);
  const [top3Entries, setTop3Entries] = useState<Top3Entry[]>(INITIAL_TOP3);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);
  const [storageItems, setStorageItems] = useState<StorageMetadata[]>([]);
  const [groupAssessmentSettings, setGroupAssessmentSettings] = useState<Record<string, AssessmentFrequency>>({
    'grp-1': 'WEEKLY',
    'grp-2': 'DAILY',
    'grp-3': 'WEEKLY',
    'grp-4': 'DAILY',
  });
  const [driveSyncedFiles, setDriveSyncedFiles] = useState<Array<{ id: string; name: string; mimeType: string; webViewLink: string; size: string }>>([
    {
      id: 'drv-1',
      name: 'خطة_المناهج_المعتمدة_2026_النجاح.pdf',
      mimeType: 'application/pdf',
      webViewLink: 'https://drive.google.com',
      size: '2.4 MB'
    },
    {
      id: 'drv-2',
      name: 'نماذج_بطاقات_المجموعات_والفروع.xlsx',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      webViewLink: 'https://drive.google.com',
      size: '1.1 MB'
    }
  ]);

  const addAuditLog = (entry: Omit<AuditLogEntry, 'id' | 'timestamp'>) => {
    const newLog: AuditLogEntry = {
      ...entry,
      id: `aud-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      timestamp: new Date().toISOString(),
    };
    setAuditLogs(prev => [newLog, ...prev]);
  };

  const addBranch = (newBranchData: Omit<BranchEntity, 'createdAt' | 'updatedAt' | 'portfolioId'>): BranchEntity => {
    const now = new Date().toISOString();
    const createdBranch: BranchEntity = {
      ...newBranchData,
      portfolioId: `port-branch-${newBranchData.branchId.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
      createdAt: now,
      updatedAt: now,
    };
    setBranches(prev => [...prev, createdBranch]);
    addAuditLog({
      action: 'UPLOAD',
      user: 'المشرف العام (Admin)',
      role: 'SUPER_ADMIN',
      entity: 'BRANCH',
      entityId: createdBranch.branchId,
      details: `إضافة فرع جديد: ${createdBranch.name} (${createdBranch.branchCode})`,
      result: 'SUCCESS',
    });
    return createdBranch;
  };

  const updateBranch = (branchId: string, updates: Partial<BranchEntity>) => {
    setBranches(prev => prev.map(b => b.branchId === branchId ? { ...b, ...updates, updatedAt: new Date().toISOString() } : b));
    addAuditLog({
      action: 'PUBLISH',
      user: 'المشرف العام (Admin)',
      role: 'SUPER_ADMIN',
      entity: 'BRANCH',
      entityId: branchId,
      details: `تحديث بيانات الفرع: ${branchId}`,
      result: 'SUCCESS',
    });
  };

  const getBranchById = (branchId: string): BranchEntity | undefined => {
    return branches.find(b => b.branchId === branchId || b.branchCode === branchId);
  };

  const addAchievement = (item: Omit<AchievementItem, 'id' | 'createdAt' | 'likesCount'>): AchievementItem => {
    const newItem: AchievementItem = {
      ...item,
      id: `ach-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      likesCount: 0,
      createdAt: new Date().toISOString(),
    };
    setAchievements(prev => [newItem, ...prev]);

    // Track GCS metadata
    if (newItem.mediaUrl || newItem.objectPath) {
      const gcsMeta: StorageMetadata = {
        id: `gcs-${newItem.id}`,
        storageBucket: newItem.storageBucket || 'nagah-center-prod-media',
        objectPath: newItem.objectPath || `center/${newItem.ownerType.toLowerCase()}s/${newItem.ownerId}/${newItem.id}.png`,
        mimeType: newItem.mimeType || 'image/png',
        sizeBytes: newItem.fileSizeBytes || 1024 * 1024 * 1.5,
        ownerType: newItem.ownerType,
        ownerId: newItem.ownerId,
        visibility: newItem.visibility,
        createdBy: newItem.createdBy,
        createdAt: newItem.createdAt,
      };
      setStorageItems(prev => [gcsMeta, ...prev]);
    }

    addAuditLog({
      action: 'UPLOAD',
      user: newItem.createdBy,
      role: 'USER',
      entity: newItem.ownerType,
      entityId: newItem.ownerId,
      details: `رفع إنجاز جديد: ${newItem.title} (${newItem.type}) — الحالة: ${newItem.status}`,
      result: 'SUCCESS',
    });

    return newItem;
  };

  const updateAchievementStatus = (id: string, status: ModerationStatus, reviewerName = 'المشرف الأكاديمي') => {
    setAchievements(prev => prev.map(a => {
      if (a.id === id) {
        return {
          ...a,
          status,
          visibility: status === 'APPROVED' ? 'APPROVED_PUBLIC' : a.visibility,
          approvedBy: status === 'APPROVED' ? reviewerName : a.approvedBy,
          approvedAt: status === 'APPROVED' ? new Date().toISOString() : a.approvedAt,
        };
      }
      return a;
    }));

    addAuditLog({
      action: status === 'APPROVED' ? 'APPROVE' : status === 'REJECTED' ? 'REJECT' : 'UNPUBLISH',
      user: reviewerName,
      role: 'MODERATOR',
      entity: 'STUDENT',
      entityId: id,
      details: `تعديل حالة الإنجاز #${id} إلى: ${status}`,
      result: 'SUCCESS',
    });
  };

  const deleteAchievement = (id: string) => {
    const item = achievements.find(a => a.id === id);
    setAchievements(prev => prev.filter(a => a.id !== id));
    if (item) {
      addAuditLog({
        action: 'DELETE',
        user: 'المشرف الأكاديمي',
        role: 'ADMIN',
        entity: item.ownerType,
        entityId: item.ownerId,
        details: `حذف الإنجاز: ${item.title}`,
        result: 'SUCCESS',
      });
    }
  };

  const awardTop3 = (entry: Omit<Top3Entry, 'id' | 'date' | 'status'>): Top3Entry => {
    const newTop3: Top3Entry = {
      ...entry,
      id: `top-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      date: new Date().toISOString().split('T')[0],
      status: 'APPROVED',
    };
    setTop3Entries(prev => [newTop3, ...prev]);

    // Also auto-add as a public achievement item!
    addAchievement({
      title: `منصة المتميزين (المركز ${entry.rank}): ${entry.achievementTitle}`,
      description: `تتويج الطالب ${entry.studentName} بالمركز ${entry.rank} في ${entry.groupName} وحصوله على ${entry.pointsAwarded} نقطة تميز.`,
      type: 'TOP_SHOWCASE',
      mediaUrl: entry.achievementImage || 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&auto=format&fit=crop&q=80',
      ownerType: 'STUDENT',
      ownerId: entry.studentId,
      studentId: entry.studentId,
      studentName: entry.studentName,
      studentCode: entry.studentCode,
      groupId: entry.groupId,
      groupName: entry.groupName,
      courseName: entry.courseName,
      branchName: entry.branchName,
      date: newTop3.date,
      status: 'APPROVED',
      visibility: 'APPROVED_PUBLIC',
      isTop3: true,
      top3Rank: entry.rank,
      createdBy: entry.awardedByTrainerName,
      tags: ['Top3', `Rank${entry.rank}`, 'Showcase'],
    });

    addAuditLog({
      action: 'TOP3_AWARD',
      user: entry.awardedByTrainerName,
      role: 'TRAINER',
      entity: 'STUDENT',
      entityId: entry.studentId,
      details: `تتويج الطالب ${entry.studentName} بالمركز ${entry.rank} في ${entry.groupName}`,
      result: 'SUCCESS',
    });

    return newTop3;
  };

  const setGroupAssessmentFrequency = (groupId: string, freq: AssessmentFrequency) => {
    setGroupAssessmentSettings(prev => ({ ...prev, [groupId]: freq }));
    addAuditLog({
      action: 'PUBLISH',
      user: 'المشرف الأكاديمي',
      role: 'ADMIN',
      entity: 'GROUP',
      entityId: groupId,
      details: `تحديد دورية التقييم للمجموعة ${groupId} لتصبح: ${freq === 'DAILY' ? 'يومية (Daily)' : 'أسبوعية (Weekly)'}`,
      result: 'SUCCESS',
    });
  };

  const addDriveSyncedFile = (file: { id: string; name: string; mimeType: string; webViewLink: string; size: string }) => {
    setDriveSyncedFiles(prev => [file, ...prev]);
    addAuditLog({
      action: 'UPLOAD',
      user: 'Google Drive Sync Gateway',
      role: 'INTEGRATION',
      entity: 'CENTER',
      entityId: 'NAGAH_MAIN',
      details: `مزامنة ملف من Google Drive: ${file.name} (${file.size})`,
      result: 'SUCCESS',
    });
  };

  const getPortfolio = (entityType: PortfolioEntityType, entityId: string): PortfolioEntity => {
    const relevantItems = achievements.filter(a => {
      if (a.status !== 'APPROVED') return false;
      if (entityType === 'CENTER') return true;
      if (entityType === 'BRANCH') return a.branchId === entityId || a.ownerId === entityId;
      if (entityType === 'COURSE') return a.courseId === entityId || a.ownerId === entityId;
      if (entityType === 'GROUP') return a.groupId === entityId || a.ownerId === entityId;
      if (entityType === 'TRAINER') return a.trainerId === entityId || a.ownerId === entityId;
      if (entityType === 'STUDENT') return a.studentId === entityId || a.ownerId === entityId;
      return false;
    });

    const relevantTop3 = top3Entries.filter(t => {
      if (entityType === 'CENTER') return true;
      if (entityType === 'GROUP') return t.groupId === entityId;
      if (entityType === 'STUDENT') return t.studentId === entityId;
      return true;
    });

    let title = 'ملف إنجازات النجاح للتدريب والاستشارات';
    let subtitle = 'المنظومة الأكاديمية والتقنية الشاملة';
    let description = 'استعراض موثق وشامل لكافة مشروعات الطلاب، شهادات التميز، وأنشطة الفروع المعتمدة.';
    let googleMapsUrl: string | undefined = undefined;
    let contactPhone: string | undefined = '+20 100 234 5678';
    let address: string | undefined = 'جمهورية مصر العربية — سوهاج / مدينة بدر';

    if (entityType === 'BRANCH') {
      const b = getBranchById(entityId) || branches[0];
      title = `ملف إنجازات ${b.name}`;
      subtitle = `كود الفرع: ${b.branchCode} — بإدارة ${b.manager}`;
      description = b.description;
      googleMapsUrl = b.googleMapsUrl;
      contactPhone = b.phone;
      address = b.address;
    } else if (entityType === 'COURSE') {
      title = `ملف إنجازات دورة: ${entityId}`;
      subtitle = 'مخرجات التعلم والمشروعات البرمجية العملية';
    } else if (entityType === 'GROUP') {
      title = `ملف إنجازات المجموعة: ${entityId}`;
      subtitle = 'الأعمال الصفية ومنصة المتميزين للحصة';
    } else if (entityType === 'TRAINER') {
      title = `ملف إنجازات المدرب: ${entityId}`;
      subtitle = 'السجل الأكاديمي والمشروعات المشرف عليها';
    } else if (entityType === 'STUDENT') {
      title = `سجل إنجازات الطالب: ${entityId}`;
      subtitle = 'سجل التميز الرقمي والمشروعات المعتمدة';
    }

    return {
      id: `port-${entityType.toLowerCase()}-${entityId}`,
      publicId: `pub-${entityType.toLowerCase()}-${entityId}`,
      entityType,
      entityId,
      title,
      subtitle,
      description,
      items: relevantItems,
      top3Showcase: relevantTop3,
      googleMapsUrl,
      contactPhone,
      address,
      stats: {
        totalApprovedAchievements: relevantItems.length,
        totalTop3Awards: relevantTop3.length,
        verifiedPhotosCount: relevantItems.filter(i => i.type === 'PHOTO').length,
        projectsCount: relevantItems.filter(i => i.type === 'PROJECT' || i.type === 'CODE').length,
      },
      updatedAt: new Date().toISOString(),
    };
  };

  const updatePortfolio = (publicId: string, updates: Partial<PortfolioEntity>) => {
    addAuditLog({
      action: 'PUBLISH',
      user: 'المشرف العام',
      role: 'ADMIN',
      entity: 'CENTER',
      entityId: publicId,
      details: `تحديث إعدادات ملف الإنجاز العام #${publicId}`,
      result: 'SUCCESS',
    });
  };

  return (
    <PortfolioContext.Provider
      value={{
        branches,
        addBranch,
        updateBranch,
        getBranchById,
        achievements,
        addAchievement,
        updateAchievementStatus,
        deleteAchievement,
        top3Entries,
        awardTop3,
        portfolios: {},
        getPortfolio,
        updatePortfolio,
        storageItems,
        auditLogs,
        addAuditLog,
        groupAssessmentSettings,
        setGroupAssessmentFrequency,
        driveSyncedFiles,
        addDriveSyncedFile,
      }}
    >
      {children}
    </PortfolioContext.Provider>
  );
};

export const usePortfolioStore = (): PortfolioContextType => {
  const context = useContext(PortfolioContext);
  if (!context) {
    throw new Error('usePortfolioStore must be used within a PortfolioProvider');
  }
  return context;
};
