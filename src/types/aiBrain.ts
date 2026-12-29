// ============================================================================
// Nagah Domain: AI Learning Brain, Provider Abstraction & Content Studio
// ============================================================================

export type AiProviderName = 'GEMINI' | 'OPENAI_CHATGPT' | 'FUTURE_PROVIDER';

export type AiTaskDomain = 
  | 'DOCUMENT_UNDERSTANDING'
  | 'PDF_ANALYSIS'
  | 'CURRICULUM_EXTRACTION'
  | 'ACTIVITY_GENERATION'
  | 'LESSON_TRANSFORMATION'
  | 'VIDEO_PLANNING'
  | 'COPYWRITING'
  | 'ADVERTISEMENTS'
  | 'POSTS_AND_SCRIPTS'
  | 'CAMPAIGN_IDEAS'
  | 'CODE_EVALUATION'
  | 'HOMEWORK_PRELIMINARY_REVIEW'
  | 'SESSION_REPORT_SUMMARY'
  | 'PARENT_INSIGHTS';

export interface AiProviderConfig {
  providerName: AiProviderName;
  modelIdentifier: string;
  maxTokens: number;
  temperature: number;
  isAvailable: boolean;
}

export interface AiCoTrainerTaskRequest {
  taskId: string;
  trainerUserId: string;
  sessionId?: string;
  courseId?: string;
  taskType: 
    | 'PREPARE_SESSION' 
    | 'PREPARE_LESSON' 
    | 'GENERATE_QUESTION' 
    | 'GENERATE_CHALLENGE' 
    | 'ANALYZE_PERFORMANCE' 
    | 'SUGGEST_SUPPORT' 
    | 'GENERATE_HOMEWORK' 
    | 'SUMMARIZE_SESSION' 
    | 'PREPARE_PARENT_REPORT';
  inputContext: Record<string, unknown>;
  createdAtTimestamp: string;
}

export interface AiCoTrainerTaskResponse {
  taskId: string;
  providerUsed: AiProviderName;
  suggestedDraftContent: string;
  structuredPayload: Record<string, unknown>;
  confidenceScore: number;
  isApprovedByTrainer: boolean;
  approvedAtTimestamp?: string;
  trainerModificationsMarkdown?: string;
}

// ----------------------------------------------------------------------------
// AI Session Report Dimensions (Advisory & Evidence-Based ONLY)
// STRICT SAFETY RULE: No psychological or medical diagnoses or disorders
// ----------------------------------------------------------------------------

export interface AiSessionReportDimensions {
  educationalProgressSummaryArabic: string;
  skillMasteryObservationsArabic: string;
  knowledgeRetentionIndex: number; // 0 - 100
  activeParticipationLevel: 'LOW' | 'MODERATE' | 'ACTIVE' | 'OUTSTANDING';
  behavioralLearningObservationsArabic: string; // e.g. "أظهر تركيزًا عاليًا في حل تمرين الحلقات التكرارية"
  socialCollaborationObservationsArabic: string; // e.g. "تعاون إيجابي مع زملاء الفريق في تحدي المعمل"
  evidenceBasedLearningRecommendationsArabic: string[];
}

export interface AiSessionReport {
  id: string;
  scope: 'SESSION' | 'WEEKLY' | 'MONTHLY';
  sessionId?: string;
  studentId: string;
  courseId: string;
  trainerId: string;
  dimensions: AiSessionReportDimensions;
  parentFriendlySummaryArabic: string;
  isApprovedByTrainer: boolean;
  approvedByTrainerId?: string;
  deliveredToParentAtTimestamp?: string;
  createdAtTimestamp: string;
}

export interface AiContentStudioArtifact {
  id: string;
  category: 'SOCIAL_POST' | 'COURSE_AD' | 'SESSION_POSTER' | 'ANNOUNCEMENT' | 'CAPTION' | 'SCRIPT' | 'CERTIFICATE_TEXT';
  targetAudience: 'PUBLIC' | 'PARENTS' | 'STUDENTS' | 'TRAINERS';
  titleArabic: string;
  contentMarkdownArabic: string;
  contentMarkdownEnglish?: string;
  suggestedHashtags: string[];
  visualPromptForImageGen?: string;
  generatedByProvider: AiProviderName;
  isApprovedByContentManager: boolean;
}

export interface AiVideoDemonstrationPlan {
  id: string;
  topicTitle: string;
  gradeLevel: string;
  lessonId: string;
  estimatedVideoDurationSeconds: number;
  scenes: Array<{
    sceneNumber: number;
    visualDescription: string;
    narrationScriptArabic: string;
    onScreenGraphicsKeywords: string[];
    hardwareFocusConcept?: 'CPU' | 'RAM' | 'ROBOT_SENSOR' | 'CIRCUIT_BOARD' | 'CODE_EXECUTION';
  }>;
  isApprovedForProduction: boolean;
}
