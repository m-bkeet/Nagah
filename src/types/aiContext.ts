/**
 * Nagah AI Teaching & Classroom Intelligence Engine — Type Definitions
 * Defines structured context, model router contracts, task types, and intelligence domain schemas.
 */

export type TaskModality =
  | 'TEXT'
  | 'EDUCATION'
  | 'QUESTION_GENERATION'
  | 'QUIZ_GENERATION'
  | 'ASSIGNMENT_GENERATION'
  | 'CODE_ANALYSIS'
  | 'CODE_GRADING'
  | 'VISION'
  | 'OCR'
  | 'AUDIO'
  | 'SPEECH'
  | 'REPORT'
  | 'ANALYSIS'
  | 'INTERVENTION'
  | 'NEXT_BEST_ACTION';

export type QualityRequirement = 'LOW' | 'MEDIUM' | 'HIGH' | 'REASONING_PREMIUM';
export type LatencyTier = 'REALTIME_ULTRA_FAST' | 'FAST' | 'BALANCED' | 'COMPLEX_BATCH';
export type ModelStatus = 'HEALTHY' | 'DEGRADED' | 'EXHAUSTED' | 'DISABLED';

export interface ModelDefinition {
  id: string;
  name: string;
  provider: 'GOOGLE_GENAI' | 'LOCAL_OFFLINE';
  capabilities: TaskModality[];
  maxTokens: number;
  latencyTier: LatencyTier;
  costTier: 'LOW' | 'MEDIUM' | 'HIGH' | 'PAID_PREMIUM';
  qualityTier: QualityRequirement;
  supportedModalities: TaskModality[];
  supportsThinking?: boolean;
  status: ModelStatus;
  consecutiveFailures: number;
  lastErrorTime?: number;
  exhaustedUntil?: number;
}

export interface AIClassroomStudentContext {
  studentId: string;
  name: string;
  deviceId?: string;
  status: 'ONLINE' | 'OFFLINE' | 'IDLE' | 'RAISED_HAND' | 'EXAM_MODE';
  points: number;
  attendanceStatus: 'PRESENT' | 'LATE' | 'ABSENT';
  currentLevel: 'FOUNDATION' | 'STANDARD' | 'ADVANCED';
  activeHelpRequest?: {
    id: string;
    topic: string;
    requestedAt: string;
  };
  recentMistakes?: string[];
  quizScores?: number[];
  assignmentCompletionRate?: number;
}

export interface AIClassroomContext {
  trainer: {
    id: string;
    name: string;
    role: string;
  };
  branch: {
    id: string;
    name: string;
  };
  lab: {
    id: string;
    name: string;
  };
  course: {
    id: string;
    name: string;
    topic: string;
  };
  group: {
    id: string;
    name: string;
  };
  classroomSession: {
    sessionId: string;
    status: 'ACTIVE' | 'PAUSED' | 'ENDED';
    durationMin: number;
    startedAt: string;
  };
  students: AIClassroomStudentContext[];
  attendance: {
    presentCount: number;
    absentCount: number;
    lateCount: number;
  };
  studentDeviceMappings: Record<string, string>;
  currentActivity?: {
    type: 'LECTURE' | 'PRACTICAL_CODE' | 'QUIZ' | 'EXAM' | 'DISCUSSION';
    title: string;
    instructions?: string;
    startedAt: string;
  };
  currentQuestion?: {
    id: string;
    text: string;
    options?: string[];
    correctIndex?: number;
  };
  quizState?: {
    active: boolean;
    quizTitle?: string;
    timeRemainingSec?: number;
    totalQuestions?: number;
  };
  scores: Record<string, number>; // studentId -> points
  helpRequests: Array<{
    id: string;
    studentId: string;
    studentName: string;
    topic: string;
    timestamp: string;
  }>;
  screenMonitoringState: {
    mode: 'IDLE' | 'SCREEN_WALL' | 'FOCUS' | 'EXAM_RECORDING';
    flaggedDevicesCount: number;
  };
  languageLevel: 'ARABIC' | 'ENGLISH' | 'BILINGUAL';
  assignmentStatus: {
    submittedCount: number;
    totalCount: number;
  };
  examState?: {
    active: boolean;
    examTitle: string;
    timeLimitMin: number;
    antiCheatingActive: boolean;
  };
  timer?: {
    running: boolean;
    durationSec: number;
    remainingSec: number;
  };
  recentClassroomEvents: Array<{
    type: string;
    summary: string;
    timestamp: string;
  }>;
}

export interface ModelRouteOptions {
  task: TaskModality;
  prompt: string;
  systemInstruction?: string;
  context?: Partial<AIClassroomContext> | Record<string, any>;
  temperature?: number;
  maxOutputTokens?: number;
  qualityRequirement?: QualityRequirement;
  preferredModelId?: string;
}

export interface ModelRouteResult {
  text: string;
  modelUsed: string;
  task: TaskModality;
  success: boolean;
  latencyMs: number;
  fallbackTriggered: boolean;
  auditId: string;
  error?: string;
}

export interface AIAuditEntry {
  auditId: string;
  timestamp: string;
  eventType:
    | 'AI_REQUEST_STARTED'
    | 'AI_REQUEST_COMPLETED'
    | 'AI_FALLBACK_USED'
    | 'AI_REQUEST_FAILED'
    | 'AI_GENERATED_QUIZ'
    | 'AI_GENERATED_ASSIGNMENT'
    | 'AI_GRADED'
    | 'AI_CODE_REVIEWED'
    | 'AI_INTERVENTION_SUGGESTED'
    | 'AI_NEXT_ACTION_RECOMMENDED';
  task: TaskModality;
  modelUsed: string;
  latencyMs: number;
  tokensUsedEstimate?: number;
  success: boolean;
  errorMessage?: string;
  userRole?: string;
}

// Domain specific payload types
export type QuestionType =
  | 'MULTIPLE_CHOICE'
  | 'TRUE_FALSE'
  | 'SHORT_ANSWER'
  | 'ESSAY'
  | 'CODE_OUTPUT'
  | 'CODE_DEBUGGING'
  | 'SCENARIO'
  | 'CHALLENGE';

export type DifficultyLevel = 'FOUNDATION' | 'STANDARD' | 'ADVANCED';

export interface GeneratedQuestion {
  id: string;
  type: QuestionType;
  difficulty: DifficultyLevel;
  topic: string;
  learningObjective: string;
  questionText: string;
  options?: string[];
  correctIndex?: number;
  correctAnswerText?: string;
  codeSnippet?: string;
  timeLimitSec: number;
  points: number;
  explanation: string;
  language: 'ar' | 'en';
}

export interface GeneratedKahootQuiz {
  quizTitle: string;
  topic: string;
  difficulty: DifficultyLevel;
  questions: GeneratedQuestion[];
  createdForSessionId?: string;
}

export interface GeneratedAssignment {
  id: string;
  title: string;
  topic: string;
  targetLevel: DifficultyLevel;
  durationMinutes: number;
  instructions: string;
  expectedOutcome: string;
  rubric: Array<{
    criterion: string;
    points: number;
    description: string;
  }>;
  hints: string[];
  testCases?: Array<{
    input: string;
    expectedOutput: string;
    isHidden?: boolean;
  }>;
}

export interface CodeReviewResult {
  hasSyntaxErrors: boolean;
  hasLogicErrors: boolean;
  codeQualityRating: 'EXCELLENT' | 'GOOD' | 'NEEDS_IMPROVEMENT' | 'POOR';
  syntaxIssues: string[];
  logicErrors: string[];
  codeQualityFeedback: string;
  educationalMisconception?: string;
  hints: string[];
  explanation: string;
  suggestedNextStep: string;
  optionalSolution?: string; // Policy governed
}

export interface AIGradeResult {
  assignmentOrTaskId: string;
  studentId: string;
  suggestedScore: number;
  maxScore: number;
  rubricBreakdown: Array<{
    criterion: string;
    scoreAwarded: number;
    maxScore: number;
    feedback: string;
  }>;
  strengths: string[];
  weaknesses: string[];
  nextActionAdvice: string;
  teacherApproved: boolean;
  teacherOverrideScore?: number;
}

export interface StudentLearningInsights {
  studentId: string;
  studentName: string;
  overallScore: number;
  attendanceRate: number;
  assignmentCompletionRate: number;
  quizAverage: number;
  strongTopics: string[];
  weakTopics: string[];
  commonErrorPatterns: string[];
  participationStatus: 'HIGH' | 'MODERATE' | 'LOW';
  recommendedLevel: DifficultyLevel;
}

export interface InterventionPlan {
  studentId: string;
  studentName: string;
  detectedPattern: string;
  riskLevel: 'HIGH' | 'MEDIUM' | 'LOW';
  actionableSteps: {
    reExplanation: string; // 5-minute explanation
    guidedExample: string; // 1 guided example
    easierPractice: string; // 1 easier practice exercise
    verificationQuestion: string; // 1 verification check
  };
  pedagogicalGoal: string;
}

export interface GroupIntelligenceReport {
  groupId: string;
  strongestTopics: string[];
  weakestTopics: string[];
  difficultQuestionIds: string[];
  completionRatePercent: number;
  commonGroupErrors: Array<{
    errorSummary: string;
    affectedStudentCount: number;
    affectedPercentage: number;
  }>;
  suggestedGroupIntervention: {
    miniExplanation: string;
    exampleCodeOrConcept: string;
    quickPracticeChallenge: string;
  };
}

export interface NextBestTeachingAction {
  actionTitle: string;
  category: 'REVIEW' | 'POLL' | 'WHEEL_PICK' | 'KAHOOT_CHALLENGE' | 'DIFFERENTIATED_QUESTION' | 'SMART_MAGNIFIER' | 'TIMER' | 'WHITEBOARD';
  rationale: string;
  confidenceScore: number;
  suggestedToolCall?: {
    toolName: 'TIMER' | 'WHEEL' | 'WHITEBOARD' | 'MAGNIFIER' | 'KAHOOT';
    params?: Record<string, any>;
  };
  recommendedPayload?: any;
}

export interface SessionSummaryReport {
  sessionId: string;
  topicCovered: string;
  attendanceSummary: {
    totalStudents: number;
    present: number;
    absent: number;
    late: number;
  };
  activitiesCompletedCount: number;
  quizAverageScore: number;
  commonClassroomDifficulties: string[];
  topPerformers: string[];
  studentsNeedingFollowUp: Array<{
    studentId: string;
    studentName: string;
    reason: string;
  }>;
  overallSessionAchievements: string[];
  suggestedHomework?: GeneratedAssignment;
  teacherRecommendations: string[];
}
