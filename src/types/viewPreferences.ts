// ============================================================================
// Nagah Domain: Natural Language UI Customization & Reusable View Preferences
// Official System: Nagah (النجاح للتدريب والاستشارات)
// ============================================================================

export type TargetUiComponentType = 
  | 'STUDENT_LIST'
  | 'TRAINER_LIST'
  | 'GROUP_LIST'
  | 'COURSE_CATALOG'
  | 'FINANCIAL_TREASURY_TABLE'
  | 'ATTENDANCE_MATRIX'
  | 'LEADERBOARD_HONOR_ROLL'
  | 'CERTIFICATE_GRID'
  | 'HOMEWORK_SUBMISSION_QUEUE'
  | 'COMMUNITY_FEED'
  | 'LAB_DEVICE_RADAR'
  | 'EXECUTIVE_DASHBOARD';

export type UiSortCriterionField = 
  | 'NAME'
  | 'GROUP'
  | 'ATTENDANCE_RATE'
  | 'ACADEMIC_POINTS'
  | 'PERFORMANCE_SCORE'
  | 'REGISTRATION_DATE'
  | 'OUTSTANDING_BALANCE'
  | 'ACHIEVEMENTS_COUNT'
  | 'LAST_ACTIVITY_TIMESTAMP';

export type UiDisplayLayoutMode = 
  | 'TABLE_VIEW'
  | 'GRID_CARDS'
  | 'COMPACT_LIST'
  | 'KANBAN_BOARD'
  | 'TIMELINE_VIEW';

export interface UiFilterRule {
  field: string;
  operator: 'EQUALS' | 'CONTAINS' | 'GREATER_THAN' | 'LESS_THAN' | 'IN_LIST' | 'IS_NOT_EMPTY';
  value: unknown;
}

export interface ViewConfigurationPreference {
  configId: string;
  userId: string;
  componentTarget: TargetUiComponentType;
  layoutMode: UiDisplayLayoutMode;
  sortField: UiSortCriterionField;
  sortDirection: 'ASC' | 'DESC';
  activeFilters: UiFilterRule[];
  visibleColumns: string[];
  pageSize: number;
  groupByField?: string;
  isPinnedPermanent: boolean; // Set to true when user requests "ثبت هذا الترتيب"
  lastUpdatedTimestamp: string;
}

export interface NaturalLanguageUiCommandIntent {
  rawCommandTextArabic: string; // e.g. "خلي ترتيب الطلاب بالمجموعة وثبت الترتيب"
  targetComponent: TargetUiComponentType;
  inferredSortField?: UiSortCriterionField;
  inferredSortDirection?: 'ASC' | 'DESC';
  inferredLayoutMode?: UiDisplayLayoutMode;
  inferredFilters?: UiFilterRule[];
  shouldPinPermanently: boolean; // Detected from "ثبت" / "احفظ التفضيل"
  executionSuccessNarrativeArabic: string;
}
