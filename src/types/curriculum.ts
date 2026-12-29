// ============================================================================
// Nagah Domain: Curriculum, AI Lesson Architect & Interactive Experience
// ============================================================================

export type EducationalTrackLanguage = 'ARABIC' | 'ENGLISH';

export type ChallengeDifficultyLevel = 
  | 'BEGINNER' 
  | 'INTERMEDIATE' 
  | 'ADVANCED' 
  | 'MASTER' 
  | 'ADAPTIVE';

export interface CurriculumTopic {
  id: string;
  orderIndex: number;
  title: string;
  summary: string;
  keySkills: string[];
}

export interface CurriculumLesson {
  id: string;
  orderIndex: number;
  lessonNumber: number;
  title: string;
  trackLanguage: EducationalTrackLanguage;
  estimatedDurationMinutes: number;
  topics: CurriculumTopic[];
  learningObjectives: string[];
  prerequisites: string[];
  suggestedPracticalActivityTitle?: string;
}

export interface CurriculumChapter {
  id: string;
  chapterNumber: number;
  title: string;
  lessons: CurriculumLesson[];
}

export interface CurriculumUnit {
  id: string;
  unitNumber: number;
  title: string;
  chapters: CurriculumChapter[];
}

export interface CurriculumTimePlanSessionItem {
  sessionNumber: number;
  weekNumber: number;
  unitTitle: string;
  chapterTitle: string;
  lessonTitle: string;
  trackLanguage: EducationalTrackLanguage;
  objectiveArabic: string;
  practicalActivityTitleArabic: string;
  assessmentType: 'QUIZ' | 'PRACTICAL_CHALLENGE' | 'BUZZER_DRILL' | 'HOMEWORK';
  challengeDifficulty: ChallengeDifficultyLevel;
  scheduledDate?: string;
  isHolidayAdjusted: boolean;
}

export interface CurriculumTimePlan {
  id: string;
  courseId: string;
  groupId?: string;
  title: string;
  trackLanguage: EducationalTrackLanguage;
  totalPlannedSessions: number;
  sessionDurationMinutes: number;
  generatedByAi: boolean;
  isTrainerApproved: boolean;
  approvedByTrainerId?: string;
  sessionSchedule: CurriculumTimePlanSessionItem[];
}

export interface LessonArtifactsPlan {
  lessonId: string;
  learningObjectives: string[];
  outcomes: string[];
  keyTerms: Array<{ termArabic: string; termEnglish?: string; definition: string }>;
  theoreticalExplanationMarkdown: string;
  realWorldExamples: string[];
  warmUpQuestions: Array<{ question: string; answer: string }>;
  practicalActivity: {
    title: string;
    instructionsMarkdown: string;
    starterCodeSnippet?: string;
    expectedOutputFile?: string;
    rubricPoints: number;
  };
  buzzerQuestions: Array<{ question: string; options: string[]; correctOptionIndex: number; points: number }>;
  quizQuestions: Array<{ question: string; options: string[]; correctOptionIndex: number }>;
  homeworkAssignment: {
    title: string;
    description: string;
    deadlineDays: number;
  };
  commonStudentMisconceptions: string[];
  advancedExtensionQuestions: string[];
  supportInterventionQuestions: string[];
  closingCeremonySummary: string;
  isAiGenerated: boolean;
  isTrainerApproved: boolean;
}

export interface InteractiveBookHotspot {
  id: string;
  coordinateX: number; // Percent 0 - 100
  coordinateY: number; // Percent 0 - 100
  title: string;
  contentMarkdown: string;
  mediaType: 'TEXT' | 'IMAGE' | 'AUDIO_SNIPPET' | 'CODE_SAMPLE';
  associatedQuestionId?: string;
}

export interface InteractiveBookPage {
  id: string;
  bookId: string;
  pageNumber: number;
  originalPdfPageUrl: string;
  reflowedVisualLayout: {
    headerText: string;
    bodyMarkdown: string;
    illustrationUrls: string[];
  };
  interactiveHotspots: InteractiveBookHotspot[];
  embeddedChallengesCount: number;
  isAiReflowed: boolean;
}

export interface LearningMissionStep {
  stepNumber: number;
  instructionArabic: string;
  isCompleted: boolean;
}

export interface LearningMission {
  id: string;
  scope: 'DAILY' | 'WEEKLY' | 'SESSION' | 'COURSE';
  titleArabic: string;
  objectiveArabic: string;
  steps: LearningMissionStep[];
  rewardPoints: number;
  rewardXp: number;
  rewardCoins: number;
  badgeUnlockCode?: string;
  assignedToStudentIds: string[];
  deadlineTimestamp: string;
}
