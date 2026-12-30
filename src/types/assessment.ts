export type ActivityType = 
  | 'PRACTICAL_CODING'
  | 'INTERACTIVE_QUIZ'
  | 'DIGITAL_CHALLENGE'
  | 'PROJECT_TASK'
  | 'TYPING_SPEED_TEST';

export interface QuizQuestion {
  id: string;
  questionArabic: string;
  type: 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'ORDERING' | 'CODE_COMPLETION';
  options: {
    id: string;
    textArabic: string;
    isCorrect: boolean;
  }[];
  points: number;
  timeLimitSeconds: number;
  explanationArabic?: string;
  aiGenerated?: boolean;
}

export interface PracticalActivity {
  id: string;
  sessionId: string;
  titleArabic: string;
  descriptionArabic: string;
  activityType: ActivityType;
  durationSeconds: number;
  basePoints: number;
  firstFinisherBonusPoints: number;
  starterCodeSnippet?: string;
  expectedKeywords?: string[];
  submissionDeadline?: string;
  isTimerSynchronized: boolean;
}

export interface ActivitySubmission {
  id: string;
  activityId: string;
  studentId: string;
  submissionPayload: string;
  serverReceivedTimestamp: string;
  status: 'SUBMITTED' | 'AI_REVIEWED' | 'GRADED' | 'REJECTED';
  isFirstFinisher: boolean;
  awardedScore: number;
  aiFeedbackArabic?: string;
  trainerFeedbackArabic?: string;
}
