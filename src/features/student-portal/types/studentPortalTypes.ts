// ============================================================================
// Trainee Portal Architectural Types & Data Models
// System: Nagah (النجاح للتدريب والاستشارات)
// ============================================================================

export type StudentPortalTab = 
  | 'DASHBOARD'
  | 'COURSES'
  | 'ATTENDANCE_EXCUSES'
  | 'FINANCIAL'
  | 'EXAMS'
  | 'CERTIFICATES'
  | 'GAMIFICATION'
  | 'COMMUNITY'
  | 'LANGUAGE_LAB'
  | 'AI_TUTOR'
  | 'FEEDBACK';

export interface CourseLectureResource {
  id: string;
  titleArabic: string;
  type: 'PDF' | 'PPTX' | 'VIDEO' | 'CODE_ZIP' | 'LINK';
  sizeOrDuration: string;
  downloadUrl?: string;
  addedAt: string;
}

export interface StudentAssignment {
  id: string;
  courseId: string;
  courseNameArabic: string;
  titleArabic: string;
  descriptionArabic: string;
  dueDate: string;
  deadlineTimestamp: number;
  maxScore: number;
  status: 'PENDING' | 'SUBMITTED' | 'GRADED' | 'LATE';
  submittedAt?: string;
  submittedFileOrLink?: string;
  studentNotes?: string;
  score?: number;
  rubricFeedback?: {
    logicAndAccuracy: number; // out of 40
    codeStructure: number; // out of 30
    timeliness: number; // out of 20
    creativity: number; // out of 10
    trainerCommentArabic: string;
  };
}

export interface EnrolledCourseItem {
  id: string;
  code: string;
  nameArabic: string;
  trainerNameArabic: string;
  trainerAvatar: string;
  branchNameArabic: string;
  roomOrLabArabic: string;
  groupNameArabic: string;
  progressPercent: number;
  completedLectures: number;
  totalLectures: number;
  scheduleWeeklyArabic: string;
  nextLectureDateArabic: string;
  nextLectureCountdownSeconds: number;
  status: 'ACTIVE' | 'COMPLETED' | 'UPCOMING';
  resources: CourseLectureResource[];
}

export type AttendanceStatusType = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';

export interface AttendanceRecordItem {
  id: string;
  dateArabic: string;
  courseNameArabic: string;
  lectureTitleArabic: string;
  trainerNameArabic: string;
  roomNameArabic: string;
  status: AttendanceStatusType;
  checkInTime?: string;
  notes?: string;
}

export interface ExcuseRequestItem {
  id: string;
  courseNameArabic: string;
  lectureDateArabic: string;
  reasonCategory: 'MEDICAL' | 'OFFICIAL' | 'FAMILY' | 'WORK' | 'OTHER';
  reasonDetailsArabic: string;
  attachmentFileName?: string;
  submittedAt: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  adminFeedbackArabic?: string;
  reviewedByArabic?: string;
}

export interface FinancialInstallmentItem {
  id: string;
  installmentNumber: number;
  titleArabic: string;
  amountEgp: number;
  dueDateArabic: string;
  status: 'PAID' | 'DUE' | 'OVERDUE' | 'UPCOMING';
  paidAt?: string;
  receiptNumber?: string;
  paymentMethod?: string;
}

export interface OfficialPaymentReceipt {
  receiptNumber: string;
  invoiceId: string;
  dateArabic: string;
  timeArabic: string;
  studentNameArabic: string;
  studentCode: string;
  courseNameArabic: string;
  branchNameArabic: string;
  amountPaidEgp: number;
  remainingBalanceEgp: number;
  paymentMethodArabic: string;
  treasuryOfficerArabic: string;
  notesArabic: string;
  digitalSealHash: string;
}

export interface ExamQuestion {
  id: number;
  questionArabic: string;
  optionsArabic: string[];
  correctOptionIndex: number;
  topicArabic: string;
}

export interface StudentExamItem {
  id: string;
  courseId: string;
  courseNameArabic: string;
  titleArabic: string;
  descriptionArabic: string;
  totalQuestions: number;
  durationMinutes: number;
  passingScorePercent: number;
  maxScore: number;
  status: 'AVAILABLE' | 'COMPLETED' | 'MISSED';
  score?: number;
  scorePercent?: number;
  gradeArabic?: string;
  completedAt?: string;
  strengthsArabic?: string[];
  improvementsArabic?: string[];
  questions: ExamQuestion[];
}

export interface VerifiedCertificateItem {
  id: string;
  certificateCode: string;
  studentNameArabic: string;
  courseNameArabic: string;
  trackArabic: string;
  trainerNameArabic: string;
  branchNameArabic: string;
  issueDateArabic: string;
  hoursCount: number;
  gradeArabic: string;
  verificationUrl: string;
  qrPayload: string;
  digitalHash: string;
}

export interface GamificationLeaderboardEntry {
  rank: number;
  studentCode: string;
  nameArabic: string;
  avatarUrl: string;
  courseNameArabic: string;
  xpPoints: number;
  streakDays: number;
  badgesCount: number;
  isCurrentUser?: boolean;
}

export interface RewardCatalogItem {
  id: string;
  titleArabic: string;
  descriptionArabic: string;
  category: 'DISCOUNT' | 'WORKSHOP' | 'LAB_PRIVILEGE' | 'CERTIFICATE';
  costXp: number;
  iconName: string;
  isRedeemed?: boolean;
}

export interface QualitySurveyFeedback {
  id: string;
  courseNameArabic: string;
  trainerNameArabic: string;
  trainerRating: number; // 1 to 5
  curriculumRating: number; // 1 to 5
  facilitiesRating: number; // 1 to 5
  overallSatisfaction: number; // 1 to 5
  positiveFeedbackArabic: string;
  improvementSuggestionsArabic: string;
  submittedAt: string;
}

export interface PortalNotificationItem {
  id: string;
  titleArabic: string;
  bodyArabic: string;
  timestampArabic: string;
  category: 'SCHEDULE' | 'RESOURCE' | 'GRADE' | 'FINANCE' | 'SYSTEM';
  isRead: boolean;
  actionTab?: StudentPortalTab;
}
