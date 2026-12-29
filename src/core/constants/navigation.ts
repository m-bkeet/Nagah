// ============================================================================
// Nagah Domain Navigation Registry
// Official System: Nagah (النجاح للتدريب والاستشارات)
// Bilingual Navigation Support (Arabic & English)
// ============================================================================

import { UserRole } from '../../types/identity';

export interface NavigationItem {
  id: string;
  titleArabic: string;
  shortTitleArabic: string;
  titleEnglish: string;
  shortTitleEnglish: string;
  iconName: string;
  allowedRoles: UserRole[];
  isBottom?: boolean;
}

export const NAVIGATION_ITEMS: NavigationItem[] = [
  {
    id: 'dashboard',
    titleArabic: 'الرئيسية',
    shortTitleArabic: 'الرئيسية',
    titleEnglish: 'Dashboard',
    shortTitleEnglish: 'Dashboard',
    iconName: 'LayoutDashboard',
    allowedRoles: ['SUPER_ADMIN', 'ADMIN', 'BRANCH_MANAGER', 'DEVELOPER'],
  },
  {
    id: 'branches',
    titleArabic: 'الفروع والمعامل',
    shortTitleArabic: 'الفروع',
    titleEnglish: 'Branches & Labs',
    shortTitleEnglish: 'Branches',
    iconName: 'Building2',
    allowedRoles: ['SUPER_ADMIN', 'ADMIN', 'BRANCH_MANAGER', 'DEVELOPER'],
  },
  {
    id: 'portfolio',
    titleArabic: 'ملفات الإنجاز',
    shortTitleArabic: 'الإنجازات',
    titleEnglish: 'Portfolios',
    shortTitleEnglish: 'Portfolios',
    iconName: 'Award',
    allowedRoles: ['SUPER_ADMIN', 'ADMIN', 'BRANCH_MANAGER', 'TRAINER', 'STUDENT', 'DEVELOPER'],
  },
  {
    id: 'students',
    titleArabic: 'الطلاب',
    shortTitleArabic: 'الطلاب',
    titleEnglish: 'Students',
    shortTitleEnglish: 'Students',
    iconName: 'GraduationCap',
    allowedRoles: ['SUPER_ADMIN', 'ADMIN', 'BRANCH_MANAGER', 'TRAINER', 'DEVELOPER'],
  },
  {
    id: 'trainers',
    titleArabic: 'المدربون',
    shortTitleArabic: 'المدربون',
    titleEnglish: 'Trainers',
    shortTitleEnglish: 'Trainers',
    iconName: 'Briefcase',
    allowedRoles: ['SUPER_ADMIN', 'ADMIN', 'BRANCH_MANAGER', 'DEVELOPER'],
  },
  {
    id: 'courses',
    titleArabic: 'الدورات',
    shortTitleArabic: 'الدورات',
    titleEnglish: 'Courses',
    shortTitleEnglish: 'Courses',
    iconName: 'BookOpen',
    allowedRoles: ['SUPER_ADMIN', 'ADMIN', 'BRANCH_MANAGER', 'TRAINER', 'DEVELOPER'],
  },
  {
    id: 'programs',
    titleArabic: 'البرامج',
    shortTitleArabic: 'البرامج',
    titleEnglish: 'Programs',
    shortTitleEnglish: 'Programs',
    iconName: 'Layers',
    allowedRoles: ['SUPER_ADMIN', 'ADMIN', 'BRANCH_MANAGER', 'TRAINER', 'DEVELOPER'],
  },
  {
    id: 'groups',
    titleArabic: 'المجموعات',
    shortTitleArabic: 'المجموعات',
    titleEnglish: 'Groups',
    shortTitleEnglish: 'Groups',
    iconName: 'Users',
    allowedRoles: ['SUPER_ADMIN', 'ADMIN', 'BRANCH_MANAGER', 'TRAINER', 'DEVELOPER'],
  },
  {
    id: 'schedules',
    titleArabic: 'المحاضرات',
    shortTitleArabic: 'المحاضرات',
    titleEnglish: 'Lectures',
    shortTitleEnglish: 'Lectures',
    iconName: 'Calendar',
    allowedRoles: ['SUPER_ADMIN', 'ADMIN', 'BRANCH_MANAGER', 'TRAINER', 'DEVELOPER'],
  },
  {
    id: 'attendance',
    titleArabic: 'الحضور',
    shortTitleArabic: 'الحضور',
    titleEnglish: 'Attendance',
    shortTitleEnglish: 'Attendance',
    iconName: 'UserCheck',
    allowedRoles: ['SUPER_ADMIN', 'ADMIN', 'BRANCH_MANAGER', 'TRAINER', 'DEVELOPER'],
  },
  {
    id: 'finance-vault',
    titleArabic: 'المالية',
    shortTitleArabic: 'المالية',
    titleEnglish: 'Finance',
    shortTitleEnglish: 'Finance',
    iconName: 'Landmark',
    allowedRoles: ['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT', 'BRANCH_MANAGER', 'DEVELOPER'],
  },
  {
    id: 'gamification',
    titleArabic: 'النقاط',
    shortTitleArabic: 'النقاط',
    titleEnglish: 'Points',
    shortTitleEnglish: 'Points',
    iconName: 'Flame',
    allowedRoles: ['SUPER_ADMIN', 'ADMIN', 'TRAINER', 'STUDENT', 'DEVELOPER'],
  },
  {
    id: 'exams',
    titleArabic: 'الاختبارات',
    shortTitleArabic: 'الاختبارات',
    titleEnglish: 'Exams',
    shortTitleEnglish: 'Exams',
    iconName: 'FileCheck2',
    allowedRoles: ['SUPER_ADMIN', 'ADMIN', 'TRAINER', 'DEVELOPER'],
  },
  {
    id: 'live-studio',
    titleArabic: 'الحصة',
    shortTitleArabic: 'الحصة',
    titleEnglish: 'Live Session',
    shortTitleEnglish: 'Session',
    iconName: 'Presentation',
    allowedRoles: ['SUPER_ADMIN', 'ADMIN', 'TRAINER', 'DEVELOPER'],
  },
  {
    id: 'community',
    titleArabic: 'المجتمع',
    shortTitleArabic: 'المجتمع',
    titleEnglish: 'Community',
    shortTitleEnglish: 'Community',
    iconName: 'Share2',
    allowedRoles: ['SUPER_ADMIN', 'ADMIN', 'TRAINER', 'STUDENT', 'PARENT', 'DEVELOPER'],
  },
  {
    id: 'devices',
    titleArabic: 'الأجهزة',
    shortTitleArabic: 'الأجهزة',
    titleEnglish: 'Devices',
    shortTitleEnglish: 'Devices',
    iconName: 'Monitor',
    allowedRoles: ['SUPER_ADMIN', 'ADMIN', 'BRANCH_MANAGER', 'LAB_OPERATOR', 'DEVELOPER'],
  },
  {
    id: 'messaging',
    titleArabic: 'الرسائل',
    shortTitleArabic: 'الرسائل',
    titleEnglish: 'Messages',
    shortTitleEnglish: 'Messages',
    iconName: 'Mail',
    allowedRoles: ['SUPER_ADMIN', 'ADMIN', 'BRANCH_MANAGER', 'TRAINER', 'DEVELOPER'],
  },
  {
    id: 'report-factory',
    titleArabic: 'التقارير',
    shortTitleArabic: 'التقارير',
    titleEnglish: 'Reports',
    shortTitleEnglish: 'Reports',
    iconName: 'FileSpreadsheet',
    allowedRoles: ['SUPER_ADMIN', 'ADMIN', 'BRANCH_MANAGER', 'ACCOUNTANT', 'DEVELOPER'],
  },
  {
    id: 'certificates',
    titleArabic: 'الشهادات',
    shortTitleArabic: 'الشهادات',
    titleEnglish: 'Certificates',
    shortTitleEnglish: 'Certificates',
    iconName: 'Award',
    allowedRoles: ['SUPER_ADMIN', 'ADMIN', 'BRANCH_MANAGER', 'TRAINER', 'DEVELOPER'],
  },
  {
    id: 'language-lab',
    titleArabic: 'اللغات',
    shortTitleArabic: 'اللغات',
    titleEnglish: 'Languages',
    shortTitleEnglish: 'Languages',
    iconName: 'Languages',
    allowedRoles: ['SUPER_ADMIN', 'ADMIN', 'TRAINER', 'STUDENT', 'DEVELOPER'],
  },
  {
    id: 'developer-assistant',
    titleArabic: 'مساعد المطور',
    shortTitleArabic: 'المطور',
    titleEnglish: 'Developer Assistant',
    shortTitleEnglish: 'Developer',
    iconName: 'Terminal',
    allowedRoles: ['SUPER_ADMIN', 'ADMIN', 'DEVELOPER'],
  },
  
  // Bottom section
  {
    id: 'settings',
    titleArabic: 'الإعدادات',
    shortTitleArabic: 'الإعدادات',
    titleEnglish: 'Settings',
    shortTitleEnglish: 'Settings',
    iconName: 'Settings',
    allowedRoles: ['SUPER_ADMIN', 'ADMIN', 'DEVELOPER'],
    isBottom: true,
  },
];
