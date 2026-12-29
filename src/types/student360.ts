/**
 * Nagah AI — Student 360 & Intelligence Domain Types
 */

export type FactVsInferenceCategory = 'OBSERVED_FACT' | 'AI_ANALYSIS' | 'RECOMMENDATION';

export interface StudentFactOrInsightItem {
  id: string;
  category: FactVsInferenceCategory;
  statementArabic: string;
  evidenceReference?: string;
  confidence: number; // 0.0 to 1.0
  timestamp: string;
}

export type LearningSignalType =
  | 'ATTENDANCE'
  | 'COMPLETION'
  | 'ACCURACY'
  | 'SPEED'
  | 'PARTICIPATION'
  | 'HELP_REQUEST_FREQUENCY'
  | 'REPEATED_ERROR'
  | 'QUIZ_PERFORMANCE'
  | 'ASSIGNMENT_PERFORMANCE'
  | 'PRACTICAL_PERFORMANCE'
  | 'POINTS';

export interface LearningSignal {
  signalId: string;
  studentId: string;
  type: LearningSignalType;
  value: number; // e.g. score, percentage, frequency count
  source: string; // e.g. 'KAHOOT_QUIZ', 'CODE_SUBMISSION', 'ATTENDANCE_LOG'
  timestamp: string;
  confidence?: number;
}

export interface MentorPlanStep {
  stepNumber: number;
  titleArabic: string;
  descriptionArabic: string;
  completed: boolean;
}

export interface MentorPlan {
  planId: string;
  studentId: string;
  goal: string;
  reason: string;
  steps: MentorPlanStep[];
  estimatedDurationDays: number;
  successCriteria: string;
  status: 'ACTIVE' | 'IN_PROGRESS' | 'COMPLETED' | 'PAUSED';
  createdAt: string;
  updatedAt: string;
}

export type GoalStatus = 'NOT_STARTED' | 'ACTIVE' | 'IMPROVING' | 'ACHIEVED' | 'PAUSED' | 'CANCELLED';

export interface StudentGoal {
  goalId: string;
  studentId: string;
  titleArabic: string;
  descriptionArabic: string;
  baseline: number;
  target: number;
  currentValue: number;
  deadline: string;
  status: GoalStatus;
  evidenceRef?: string;
  createdAt: string;
  updatedAt: string;
}

export type InterventionStatus =
  | 'DETECTED'
  | 'REVIEWED'
  | 'APPROVED'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'OUTCOME_REVIEWED';

export interface StudentIntervention {
  interventionId: string;
  studentId: string;
  triggerReason: string;
  evidence: string;
  recommendedActionArabic: string;
  ownerUserId: string;
  status: InterventionStatus;
  outcomeNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export type EarlyWarningStatus = 'STABLE' | 'IMPROVING' | 'NEEDS_ATTENTION' | 'REQUIRES_FOLLOW_UP';

export interface EarlyWarningAlert {
  alertId: string;
  studentId: string;
  status: EarlyWarningStatus;
  evidenceSummaryArabic: string;
  triggeredAt: string;
}

export interface EducationalTimelineEvent {
  eventId: string;
  studentId: string;
  eventType:
    | 'ENROLLED'
    | 'COURSE_ASSIGNED'
    | 'GROUP_ASSIGNED'
    | 'ATTENDED'
    | 'MISSED'
    | 'LATE'
    | 'ASSIGNMENT_ASSIGNED'
    | 'ASSIGNMENT_SUBMITTED'
    | 'ASSIGNMENT_REVIEWED'
    | 'QUIZ_COMPLETED'
    | 'KAHOOT_COMPLETED'
    | 'POINTS_AWARDED'
    | 'CHALLENGE_COMPLETED'
    | 'HELP_REQUESTED'
    | 'INTERVENTION_CREATED'
    | 'GOAL_CREATED'
    | 'EXAM_STARTED'
    | 'EXAM_COMPLETED'
    | 'CERTIFICATE_ISSUED';
  titleArabic: string;
  detailsArabic: string;
  timestamp: string;
}

export interface Student360Profile {
  studentId: string;
  identity: {
    fullNameArabic: string;
    email: string;
    studentCode: string;
    branchName: string;
    groupName: string;
    enrollmentDate: string;
  };
  academic: {
    currentCourse: string;
    currentModule: string;
    currentTopic: string;
    overallGradeAverage: number;
    gpaOrScore: number;
  };
  attendance: {
    totalAttended: number;
    totalMissed: number;
    totalLate: number;
    attendanceRatePercent: number;
  };
  assignments: {
    assignedCount: number;
    submittedCount: number;
    gradedCount: number;
    averageScore: number;
  };
  examsAndQuizzes: {
    examsTaken: number;
    quizzesTaken: number;
    averageExamScore: number;
  };
  kahootAndGamification: {
    kahootParticipations: number;
    kahootWins: number;
    totalPoints: number;
    badgesEarned: string[];
  };
  deviceAndSessions: {
    lastActiveDeviceId: string;
    activeSessionCount: number;
  };
  learningSignals: LearningSignal[];
  structuredInsights: StudentFactOrInsightItem[];
  mentorPlans: MentorPlan[];
  goals: StudentGoal[];
  interventions: StudentIntervention[];
  earlyWarning: EarlyWarningAlert;
  timeline: EducationalTimelineEvent[];
  certificates: Array<{
    certificateId: string;
    titleArabic: string;
    issuedDate: string;
  }>;
}
