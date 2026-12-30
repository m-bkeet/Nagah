// ============================================================================
// Nagah Domain: Identity, Multi-Portal RBAC & Explicit Sensitive Capabilities
// Official System: Nagah (النجاح للتدريب والاستشارات)
// ============================================================================

export type UserRole = 
  | 'SUPER_ADMIN' 
  | 'ADMIN' 
  | 'BRANCH_MANAGER'
  | 'TRAINER' 
  | 'ASSISTANT_TRAINER'
  | 'STUDENT' 
  | 'PARENT' 
  | 'ACCOUNTANT'
  | 'FINANCE_OPERATOR'
  | 'CONTENT_MANAGER'
  | 'MODERATOR'
  | 'LAB_OPERATOR'
  | 'SUPPORT'
  | 'SUPPORT_AGENT'
  | 'DEVELOPER';

export type BranchId = 'BRANCH_NAGAH' | 'BRANCH_BADR' | string;

export interface BranchInfo {
  id: BranchId;
  code: string;
  nameArabic: string;
  nameEnglish: string;
  city: string;
  addressArabic: string;
  phoneNumber: string;
  isActive: boolean;
}

export type SystemPermissionAction = 
  | 'READ' 
  | 'WRITE' 
  | 'DELETE' 
  | 'EXECUTE' 
  | 'ADMIN';

// Explicit sensitive capability tokens - Never granted implicitly by role alone
export type SensitiveSystemCapability = 
  // Profile & User Management
  | 'VIEW_STUDENT_PROFILE'
  | 'EDIT_STUDENT_PROFILE'
  | 'VIEW_PARENT_DATA'
  | 'MANAGE_USERS'
  | 'LINK_PARENT_STUDENT'

  // Hardware & Lab Control
  | 'VIEW_SCREEN'
  | 'REMOTE_INPUT'
  | 'LOCK_DEVICE'
  | 'UNLOCK_DEVICE'
  | 'RESTART_DEVICE'
  | 'SHUTDOWN_DEVICE'
  | 'SEND_FILE'
  | 'BROADCAST_SCREEN'
  | 'TEACHER_POINTER'
  | 'OPEN_APP'
  | 'CONFIGURE_KIOSK'
  
  // Interactive Studio & Live Classroom
  | 'TRIGGER_BUZZER'
  | 'SPIN_WHEEL'
  | 'OVERRIDE_SCORE'
  | 'TRIGGER_CEREMONY'
  | 'MANAGE_MEETING'
  | 'MANAGE_CHAT'
  | 'TRIGGER_ATTENTION_ALERT'
  | 'TRIGGER_SESSION_AUTOMATION'
  
  // Academic & Evaluation
  | 'MANAGE_CURRICULUM'
  | 'MANAGE_CHALLENGES'
  | 'REVIEW_HOMEWORK'
  | 'ISSUE_CERTIFICATE'
  | 'VERIFY_CERTIFICATE'
  | 'GENERATE_AI_REPORT'
  | 'APPROVE_AI_REPORT'
  | 'APPROVE_AI_INSIGHT'
  
  // Communication, Community & Bots
  | 'SEND_PARENT_MESSAGE'
  | 'DISPATCH_BROADCAST_NOTIFICATION'
  | 'MANAGE_BOTS'
  | 'MANAGE_COMMUNITY'
  | 'MODERATE_COMMUNITY'
  | 'EDIT_COMMUNITY_RULES'
  
  // Financial, Secret Vault & Administrative
  | 'VIEW_FINANCE'
  | 'MANAGE_FINANCE'
  | 'CREATE_PAYMENT'
  | 'VOID_PAYMENT'
  | 'APPROVE_REFUND'
  | 'MANAGE_DISCOUNTS'
  | 'MANAGE_SCHOLARSHIPS'
  | 'MANAGE_EXEMPTIONS'
  | 'VIEW_SECRET_VAULT'
  | 'CLOSE_FINANCIAL_PERIOD'
  | 'REOPEN_FINANCIAL_PERIOD'
  | 'VIEW_FINANCIAL_AUDIT'
  | 'MANAGE_POINTS'
  | 'ACCESS_AUDIT_LOGS'
  | 'MANAGE_BACKUPS'
  | 'RESTORE_BACKUP'

  // AI, Report Factory, Lecture Intelligence & Voice
  | 'TRIGGER_VOICE_COMMAND'
  | 'EXECUTE_AI_ACTION'
  | 'RECORD_LECTURE_INTELLIGENCE'
  | 'GENERATE_REPORT_FACTORY'
  | 'EXPORT_OFFICIAL_REPORT'
  | 'MANAGE_VIEW_PREFERENCES'
  | 'MANAGE_SYNC_JOBS'
  | 'MANAGE_INTEGRATION_KEYS'

  // Developer Assistant & System Configuration
  | 'DEVELOPER_INSPECT_SYSTEM'
  | 'PREVIEW_CODE_CHANGE'
  | 'APPLY_CODE_CHANGE'
  | 'ROLLBACK_CODE_CHANGE'
  | 'MODIFY_SYSTEM_CONFIGURATION';

export interface UserPermission {
  id: string;
  name: string;
  module: string;
  action: SystemPermissionAction;
  capabilityToken?: SensitiveSystemCapability;
}

export interface UserPersonalizationSettings {
  preferredTheme: 'LIGHT' | 'DARK' | 'SYSTEM';
  accentColor: string; // e.g. '#6366f1', '#f59e0b', '#10b981'
  backgroundPreference?: string;
  cardStyle?: 'MODERN' | 'GLASS' | 'MINIMAL';
  languagePreference: 'ar' | 'en';
  fontSizePreference?: 'NORMAL' | 'LARGE' | 'EXTRA_LARGE';
  reducedMotion?: boolean;
  highContrast?: boolean;
}

export interface UserProfileImageCropSettings {
  x: number;
  y: number;
  width: number;
  height: number;
  zoomScale: number;
}

export interface UserProfile {
  id: string;
  email: string;
  fullNameArabic: string;
  fullNameEnglish?: string;
  phoneNumber?: string;
  avatarUrl?: string;
  avatarCrop?: UserProfileImageCropSettings;
  role: UserRole;
  branchId: BranchId;
  explicitCapabilities: SensitiveSystemCapability[];
  personalization?: UserPersonalizationSettings;
  nationalId?: string;
  bioArabic?: string;
  createdAt: string;
  updatedAt: string;
  isActive: boolean;
}

export interface StudentPrivacySettings {
  showOnPublicHonorBoard: boolean;
  allowCommunityPosts: boolean;
  showBadgesOnPublicProfile: boolean;
  allowAiPhotoDecorations: boolean;
  allowPeerChat: boolean;
  isProfileSearchable: boolean;
}

export interface StudentProfile extends UserProfile {
  role: 'STUDENT';
  permanentStudentCode: string; // Permanent unique student code (e.g. NGH-2026-0812)
  pinCode?: string; // Quick 4-digit PIN for lab kiosk authentication
  currentGradeLevel: string;
  academicPoints: number;
  totalXp: number;
  totalCoins: number;
  starsCount: number;
  parentId?: string;
  enrolledCourseIds: string[];
  enrolledGroupIds: string[];
  privacySettings: StudentPrivacySettings;
  isSuspendedOrStopped: boolean;
}

export interface ParentProfile extends UserProfile {
  role: 'PARENT';
  associatedStudentIds: string[];
  preferredNotificationChannel: 'SMS' | 'WHATSAPP' | 'IN_APP' | 'EMAIL' | 'PUSH';
  whatsappPhoneNumber?: string;
  notifyOnArrival: boolean;
  notifyOnSessionEnd: boolean;
  notifyOnPaymentDue: boolean;
  notifyOnAcademicAchievements: boolean;
  notifyOnHomeworkGraded: boolean;
  notifyOnCertificateIssued: boolean;
}

export interface TrainerProfile extends UserProfile {
  role: 'TRAINER' | 'ASSISTANT_TRAINER';
  qualificationsArabic: string;
  specialties: string[];
  assignedCourseIds: string[];
  assignedGroupIds: string[];
  hourlyRateOrCommissionShare?: number;
  ratingAverage: number;
  trainerBioArabic?: string;
}

export interface AdministratorProfile extends UserProfile {
  role: 'SUPER_ADMIN' | 'ADMIN' | 'BRANCH_MANAGER';
  managedBranchIds: BranchId[];
  emergencyContactPhone?: string;
}

export interface DeveloperProfile extends UserProfile {
  role: 'DEVELOPER';
  developerEnvironment: 'SANDBOX' | 'STAGING' | 'PRODUCTION';
  allowedModulesToInspect: string[];
  canApproveDirectCodeChange: boolean;
}

export interface AccountantProfile extends UserProfile {
  role: 'ACCOUNTANT' | 'FINANCE_OPERATOR';
  assignedBranchIds: BranchId[];
  treasuryStationId?: string;
  maxDiscretionaryDiscountAmount?: number;
}

export interface SupportProfile extends UserProfile {
  role: 'SUPPORT' | 'SUPPORT_AGENT';
  assignedQueues: string[];
  canHandleBotHandoff: boolean;
}
