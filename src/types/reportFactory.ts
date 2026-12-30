// ============================================================================
// Nagah Domain: Unified Report Factory Engine & Multi-Format Exporter
// Official System: Nagah (النجاح للتدريب والاستشارات)
// ============================================================================

import { BranchId, SensitiveSystemCapability, UserRole } from './identity';

export type UnifiedReportType = 
  | 'ATTENDANCE_REPORT'           // تقرير الحضور والغياب
  | 'STUDENT_ACADEMIC_REPORT'     // تقرير الطالب الأكاديمي الشامل
  | 'TRAINER_PERFORMANCE_REPORT'  // تقرير أداء وساعات المدرب
  | 'FINANCIAL_TREASURY_REPORT'   // تقرير الخزينة والإيرادات والمصروفات
  | 'BRANCH_COMPARISON_REPORT'    // تقرير مقارنة أداء الفروع (النجاح vs بدر)
  | 'COURSE_ENROLLMENT_REPORT'    // تقرير الدورات والمجموعات
  | 'HOMEWORK_SUBMISSION_REPORT'  // تقرير متابعة تسليمات الواجبات
  | 'ACHIEVEMENT_HONOR_REPORT'    // تقرير لوحة الشرف والإنجازات
  | 'LEARNING_PROGRESS_REPORT'    // تقرير التطور المهاري وشجرة المهارات
  | 'AI_LEARNING_INSIGHT_REPORT'  // تقرير الملاحظات التعليمية بالذكاء الاصطناعي
  | 'PARENT_FAMILY_REPORT'        // تقرير الأسرة الموحد
  | 'EXECUTIVE_MANAGEMENT_REPORT' // الملخص التنفيذي للإدارة العليا
  | 'CERTIFICATES_ISSUED_REPORT'  // تقرير الشهادات الصادرة والمحققة
  | 'LAB_DEVICE_HEALTH_REPORT'    // تقرير أجهزة المعمل وسرعة استجابة المساعدة
  | 'MEETINGS_AND_ONLINE_REPORT'  // تقرير الاجتماعات الافتراضية
  | 'COMMUNICATION_DISPATCH_REPORT'; // تقرير الرسائل والتنبيهات

export type ReportExportFormat = 
  | 'PDF'
  | 'EXCEL_XLSX'
  | 'CSV'
  | 'PRINTABLE_HTML'
  | 'DIGITAL_DASHBOARD'
  | 'SHAREABLE_SECURE_LINK';

export interface ReportGenerationCriteria {
  reportType: UnifiedReportType;
  branchId?: BranchId;
  courseId?: string;
  groupId?: string;
  trainerId?: string;
  studentId?: string;
  parentId?: string;
  startDate: string;
  endDate: string;
  includeAiSummaryNarrative: boolean;
  filterAttributes?: Record<string, unknown>;
  sortField?: string;
  sortDirection?: 'ASC' | 'DESC';
}

export interface UnifiedReportArtifact {
  reportId: string;
  serialReferenceCode: string; // e.g. "NGH-RPT-2026-0819"
  reportType: UnifiedReportType;
  titleArabic: string;
  subtitleArabic?: string;
  generatedByUserId: string;
  generatedByUserRole: UserRole;
  branchId?: BranchId;
  periodLabel: string;
  format: ReportExportFormat;
  
  // Official Branding Envelope
  branding: {
    officialLogoUrl: string;
    centerNameArabic: string;
    primaryBrandColor: string;
    officialStampWatermarkUrl?: string;
    isOfficialVerifiedDoc: boolean;
  };

  // Structured Data & Visual Components
  executiveSummaryMarkdownArabic?: string;
  keyMetrics: Array<{
    labelArabic: string;
    numericValue: number;
    unitArabic?: string;
    trendIndicator?: 'UP' | 'DOWN' | 'STABLE';
  }>;
  tableHeadersArabic: string[];
  tableRows: Array<Record<string, unknown>>;
  chartsDataPayload?: Record<string, unknown>;
  
  // Download & Distribution Links
  fileDownloadUrl?: string;
  secureShareableToken?: string;
  expiresAtTimestamp?: string;
  generatedAtTimestamp: string;
  requiredCapabilityToView: SensitiveSystemCapability;
}
