export type ProgramCategory = 
  | 'PROGRAMMING'
  | 'LANGUAGES'
  | 'HUMAN_DEVELOPMENT'
  | 'ICT_COMPUTER'
  | 'TALENTS_INNOVATION'
  | 'SCHOOL_CURRICULUM'
  | 'MANAGEMENT_BUSINESS'
  | 'AI_DATA_SCIENCE'
  | 'ROBOTICS'
  | 'OFFICE_PRODUCTIVITY'
  | 'WEB_DEVELOPMENT'
  | 'DIGITAL_TRANSFORMATION';

export type TargetAudienceType = 
  | 'KIDS'
  | 'SCHOOL_STUDENTS'
  | 'UNIVERSITY_STUDENTS'
  | 'GRADUATES_PROFESSIONALS'
  | 'ALL_AGES';

export interface EducationalProgram {
  id: string;
  code: string;
  nameArabic: string;
  descriptionArabic: string;
  category: ProgramCategory;
  targetAudience?: TargetAudienceType;
  targetAgeMin: number;
  targetAgeMax: number;
  totalHours: number;
  isActive: boolean;
  status?: 'ACTIVE' | 'COMING_SOON' | 'INACTIVE';
  defaultFeeEgp?: number;
  bundlePriceEgp?: number;
  generationType?: 'GRADE_SEQUENCE' | 'LEVEL_SEQUENCE' | 'MANUAL';
  generationSummary?: string;
}

export interface Course {
  id: string;
  programId: string;
  code: string;
  titleArabic: string;
  totalSessions: number;
  hasPracticalLab: boolean;
  digitalBookUrl?: string;
  passingScore: number;
}

export interface StudentGroup {
  id: string;
  courseId: string;
  trainerId: string;
  name: string;
  academicYear: string;
  capacity: number;
  enrolledCount: number;
  schedulePattern: string; // e.g. "Sat/Tue 16:00 - 18:00"
  labRoomId?: string;
  status: 'UPCOMING' | 'IN_PROGRESS' | 'COMPLETED' | 'ARCHIVED';
}

// 18-Stage Expanded Live Studio Session Lifecycle
export type SessionWorkflowPhase = 
  | 'PREPARATION'
  | 'OPENING'
  | 'ATTENDANCE_CHECK'
  | 'THEORETICAL_EXPLANATION'
  | 'BUZZER_COMPETITION'
  | 'INTERACTIVE_QUIZ'
  | 'PRACTICAL_ACTIVITY'
  | 'TEAM_BATTLE'
  | 'SMART_WHEEL'
  | 'STUDENT_REVIEW'
  | 'AWARDS_AND_BADGES'
  | 'SESSION_ENDING_WARNING'
  | 'CLOSING_CEREMONY'
  | 'CONCLUDED';

export interface ClassSession {
  id: string;
  groupId: string;
  courseId: string;
  trainerId: string;
  sessionNumber: number;
  titleArabic: string;
  scheduledStartTime: string;
  scheduledEndTime: string;
  actualStartTime?: string;
  actualEndTime?: string;
  currentPhase: SessionWorkflowPhase;
  isLive: boolean;
  activeLabActivityId?: string;
  activeMeetingId?: string;
  activeBuzzerRoundId?: string;
  activeWheelId?: string;
}
