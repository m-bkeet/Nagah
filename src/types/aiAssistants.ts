// ============================================================================
// Nagah Domain: Unified AI Assistant Ecosystem, Voice-First AI & Dev Copilot
// Official System: Nagah (النجاح للتدريب والاستشارات)
// ============================================================================

import { SensitiveSystemCapability, UserRole } from './identity';
import { AiProviderName } from './aiBrain';

export type SpecializedAiAssistantType = 
  | 'STUDENT_ASSISTANT'     // مساعد الطالب (ساعدني، اشرحلي، اسألني، راجع معي)
  | 'TRAINER_ASSISTANT'     // مساعد المدرب (تحضير الحصص، بنك الأسئلة، الأنشطة)
  | 'MANAGER_ASSISTANT'     // مساعد المدير (التقارير التنفيذية، المتابعة والماليات)
  | 'DEVELOPER_ASSISTANT'   // مساعد المطور (Architecture Doctor، Code Diff، Validation)
  | 'CURRICULUM_AI'         // خبير المناهج (توزيع المنهج، المخطط الزمني، العملي والنظري)
  | 'FINANCE_AI'            // المحلل المالي (التحليل المالي، التدفقات، المستحقات)
  | 'COMMUNICATION_AI'      // منسق التواصل (صياغة الرسائل، تنبيهات أولياء الأمور)
  | 'REPORTING_AI'          // مصنع التقارير (توليد التقارير الرسمية بكافة الصيغ)
  | 'CONTENT_AI';           // استوديو المحتوى (بوستات فيسبوك، إعلانات، تصاميم)

// ----------------------------------------------------------------------------
// Student AI Explanation Modes & Adaptive Learning
// ----------------------------------------------------------------------------

export type StudentExplanationStyle = 
  | 'SIMPLE'            // مبسط وسلس
  | 'VISUAL'            // تشبيهات بصرية ورسومية
  | 'STEP_BY_STEP'      // خطوة بخطوة
  | 'EXAMPLE_BASED'     // أمثلة تطبيقية من الواقع
  | 'STORY_BASED'       // قصص تعليمية شيقة
  | 'PRACTICAL'         // تركيز عملي تطبيقي
  | 'EXAM_PREPARATION'  // أسئلة ونقاط الاختبار
  | 'ADVANCED';         // تعمق تقني متقدم

export type StudentHelpInputModality = 
  | 'TEXT_QUESTION'
  | 'VOICE_RECORDING'
  | 'CAMERA_PHOTO'
  | 'SCREENSHOT_UPLOAD'
  | 'BOOK_SNIPPET_PDF'
  | 'HOMEWORK_SUBMISSION'
  | 'PREVIOUS_LECTURE_REFERENCE';

export interface StudentAiQueryRequest {
  queryId: string;
  studentId: string;
  courseId?: string;
  lessonId?: string;
  inputModality: StudentHelpInputModality;
  rawTextInput?: string;
  mediaAssetUrl?: string;
  preferredStyle: StudentExplanationStyle;
  isConfusedRetry: boolean; // Flagged when student presses "مش فاهم"
  previousExplanationId?: string;
  languageTrack: 'ARABIC' | 'ENGLISH';
  createdAtTimestamp: string;
}

export interface StudentAiExplanationPayload {
  explanationId: string;
  queryId: string;
  topicTitleArabic: string;
  styleUsed: StudentExplanationStyle;
  definitionArabic: string;
  componentBreakdownArabic: string[];
  primaryFunctionArabic: string;
  realLifeAnalogyArabic: string;
  stepByStepGuideArabic?: string[];
  simpleExplanationArabic: string;
  advancedDeepDiveArabic?: string;
  voiceAudioUrl?: string; // High-quality Arabic TTS voice explanation
  interactiveQuizQuestions: Array<{
    questionId: string;
    questionTextArabic: string;
    optionsArabic: string[];
    correctOptionIndex: number;
    explanationArabic: string;
  }>;
  adaptiveRemedialOptions: string[]; // Options presented if student clicks "مش فاهم"
  trainerHelpOptionAvailable: boolean;
}

// ----------------------------------------------------------------------------
// Voice-First AI Architecture & Speech-To-Intent Engine
// ----------------------------------------------------------------------------

export type VoiceInteractionType = 
  | 'VOICE_SEARCH'          // بحث صوتي شامل
  | 'VOICE_COMMAND'         // أمر تنفيذي صوتي
  | 'VOICE_QUESTION'        // سؤال علمي بالصوت
  | 'VOICE_SUMMARY'         // طلب ملخص صوتي
  | 'VOICE_NOTE'            // تسجيل ملاحظة
  | 'VOICE_HOMEWORK'        // إجابة واجب صوتية
  | 'VOICE_REPORT'          // طلب تقرير صوتي
  | 'VOICE_NAVIGATION';     // تنقل بين الشاشات بالصوت

export interface SpeechToIntentResult {
  interactionId: string;
  audioRecordingUrl?: string;
  transcriptArabic: string;
  detectedIntent: string; // e.g. "GENERATE_ATTENDANCE_REPORT", "EXPLAIN_CPU_LESSON"
  confidenceScore: number;
  extractedParameters: Record<string, unknown>;
  isActionRequest: boolean; // True if state modifying, False if read-only info
  requiredCapabilities: SensitiveSystemCapability[];
  requiresHumanConfirmation: boolean;
  confirmationPromptArabic?: string;
}

// ----------------------------------------------------------------------------
// Executable AI Commands & Approval Protocol
// ----------------------------------------------------------------------------

export type AiCommandCategory = 
  | 'INFORMATION_READ'       // "ما مواعيد المجموعة؟"
  | 'ACTION_REQUEST'         // "غير ترتيب الطلاب إلى المجموعة"
  | 'CONFIGURATION_ACTION'   // "ثبت ترتيب الطلاب حسب المجموعة"
  | 'REPORT_GENERATION'      // "اعمل تقرير حضور الأسبوع"
  | 'EXPORT_ACTION'          // "صدر التقرير PDF"
  | 'COMMUNICATION_DISPATCH' // "أرسل التقرير للمدير"
  | 'CODE_DEVELOPER_CHANGE'; // "أضف فلترًا للمجموعة"

export type AiCommandExecutionStatus = 
  | 'PENDING_VALIDATION'
  | 'AWAITING_CONFIRMATION'
  | 'APPROVED'
  | 'EXECUTING'
  | 'COMPLETED'
  | 'REJECTED'
  | 'FAILED'
  | 'ROLLED_BACK';

export interface ExecutableAiCommand {
  commandId: string;
  initiatorUserId: string;
  initiatorRole: UserRole;
  category: AiCommandCategory;
  rawPromptArabic: string;
  targetDomain: string; // e.g. 'STUDENTS', 'FINANCE', 'REPORTS', 'DEV_CODE'
  actionName: string;
  payload: Record<string, unknown>;
  requiredCapability: SensitiveSystemCapability;
  isHighRiskAction: boolean;
  status: AiCommandExecutionStatus;
  executionResultMarkdown?: string;
  errorReasonArabic?: string;
  auditRecordHash?: string;
  createdAtTimestamp: string;
  executedAtTimestamp?: string;
}

// ----------------------------------------------------------------------------
// Lecture Recording Intelligence & Multi-Audience Summaries
// ----------------------------------------------------------------------------

export interface LectureRecordingSession {
  recordingId: string;
  sessionId: string;
  courseId: string;
  trainerId: string;
  audioCaptureUrl?: string;
  rawTranscriptArabic: string;
  speakerSegments: Array<{
    speakerTag: 'TRAINER' | 'STUDENT' | 'SYSTEM';
    timestampOffsetSeconds: number;
    spokenTextArabic: string;
  }>;
  keyConcepts: string[];
  extractedStudentQuestions: Array<{
    studentName?: string;
    questionTextArabic: string;
    trainerAnswerSummaryArabic: string;
  }>;
  practicalStepsDemonstratedArabic: string[];
  criticalMomentsTimestamps: Array<{
    titleArabic: string;
    timestampSeconds: number;
  }>;
  homeworkSuggestionsArabic: string[];
  learningObjectivesAchievedArabic: string[];
  
  // Multi-Audience Approved Summaries
  studentSummaryMarkdownArabic: string;
  trainerSummaryMarkdownArabic: string;
  parentSummaryMarkdownArabic: string;
  managerExecutiveSummaryArabic: string;
  
  isApprovedByTrainer: boolean;
  isDeliveredToPortals: boolean;
  createdAtTimestamp: string;
}

// ----------------------------------------------------------------------------
// AI Developer Assistant & Architecture Doctor (AI Studio Pattern)
// ----------------------------------------------------------------------------

export type ArchitectureDoctorCheckType = 
  | 'ARCHITECTURE_DOCTOR'
  | 'DEPENDENCY_ANALYZER'
  | 'DUPLICATE_MODEL_DETECTOR'
  | 'UNUSED_CODE_DETECTOR'
  | 'PERMISSION_CONFLICT_DETECTOR'
  | 'DOMAIN_CONSISTENCY_CHECKER'
  | 'DATABASE_PREPARATION_CHECKER'
  | 'API_CONTRACT_CHECKER'
  | 'UI_CONSISTENCY_CHECKER'
  | 'ACCESSIBILITY_CHECKER'
  | 'RESPONSIVE_DESIGN_CHECKER'
  | 'SECURITY_CHECKER'
  | 'PERFORMANCE_ADVISOR';

export interface DeveloperDiffBlock {
  filePath: string;
  targetContent: string;
  replacementContent: string;
  instructionArabic: string;
}

export interface DeveloperChangeProposal {
  proposalId: string;
  developerUserId: string;
  userRequestPrompt: string;
  affectedModules: string[];
  affectedDomainContracts: string[];
  implementationPlanBullets: string[];
  diffBlocks: DeveloperDiffBlock[];
  doctorValidationReport: {
    passedChecks: ArchitectureDoctorCheckType[];
    warnings: string[];
    blockingErrors: string[];
    isSafeToApply: boolean;
  };
  status: 'PROPOSED' | 'DIFF_READY' | 'APPROVED' | 'APPLIED' | 'REJECTED' | 'ROLLED_BACK';
  rollbackSnapshotId?: string;
  createdAtTimestamp: string;
  appliedAtTimestamp?: string;
}
