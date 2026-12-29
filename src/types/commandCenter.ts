// ============================================================================
// Nagah Domain: Smart Command Center, Global Search & Daily AI Briefings
// ============================================================================

export type GlobalSearchEntityType = 
  | 'STUDENT'
  | 'PARENT'
  | 'TRAINER'
  | 'COURSE'
  | 'SESSION'
  | 'HOMEWORK'
  | 'CERTIFICATE'
  | 'PAYMENT'
  | 'COMMUNITY_POST'
  | 'REPORT';

export interface GlobalSearchResultItem {
  id: string;
  entityType: GlobalSearchEntityType;
  titleArabic: string;
  subtitleArabic?: string;
  routePath: string;
  relevanceScore: number;
  highlightSnippet?: string;
}

export interface SmartDailyBriefItem {
  id: string;
  category: 'SCHEDULE' | 'ATTENDANCE_RISK' | 'FINANCIAL_ALERT' | 'PENDING_HOMEWORK' | 'CERTIFICATE_DUE' | 'HELP_BEACON';
  severity: 'INFO' | 'WARNING' | 'CRITICAL' | 'SUCCESS';
  titleArabic: string;
  descriptionArabic: string;
  targetEntityId?: string;
  targetEntityType?: GlobalSearchEntityType;
  suggestedActionLabelArabic?: string;
  isActionAuthorizedByHuman: boolean;
}

export interface ManagerDailyBrief {
  briefId: string;
  branchId: string;
  date: string;
  totalPlannedSessionsCount: number;
  expectedAttendanceCount: number;
  financialAlerts: SmartDailyBriefItem[];
  academicRisks: SmartDailyBriefItem[];
  pendingAdministrativeTasks: SmartDailyBriefItem[];
  trainerScheduleWarnings: SmartDailyBriefItem[];
  summaryNarrativeArabic: string;
}

export interface TrainerDailyBrief {
  briefId: string;
  trainerId: string;
  date: string;
  todaySessionsCount: number;
  pendingHomeworkReviewsCount: number;
  studentsNeedingAcademicAttention: SmartDailyBriefItem[];
  suggestedLessonActivities: SmartDailyBriefItem[];
  summaryNarrativeArabic: string;
}

export interface ParentDailyBrief {
  briefId: string;
  parentId: string;
  date: string;
  upcomingSessionsSummaryArabic: string;
  pendingHomeworkReminders: SmartDailyBriefItem[];
  recentAchievementsCelebrations: SmartDailyBriefItem[];
  financialStatusSummaryArabic: string;
}
