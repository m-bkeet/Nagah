// ============================================================================
// Nagah Domain: Homework Engine, Double Review Model & Fastest Submission
// ============================================================================

export type HomeworkSubmissionFormat = 
  | 'FILE_UPLOAD' 
  | 'IMAGE' 
  | 'PDF_DOCUMENT' 
  | 'SOURCE_CODE' 
  | 'PRACTICAL_PROJECT';

export interface HomeworkAssignment {
  id: string;
  courseId: string;
  groupId: string;
  sessionId: string;
  titleArabic: string;
  instructionsArabic: string;
  allowedFormats: HomeworkSubmissionFormat[];
  starterTemplateUrl?: string;
  totalPoints: number;
  bonusPointsForTop3Speed: boolean;
  deadlineTimestamp: string;
}

export interface HomeworkAiPreliminaryReview {
  analyzedAtTimestamp: string;
  identifiedErrorsArabic: string[];
  suggestedScore: number;
  aiFeedbackDraftArabic: string;
  suggestedBonusPoints: number;
  detectedCodeQualityScore?: number; // 0 - 100
}

export interface HomeworkSubmission {
  id: string;
  homeworkId: string;
  studentId: string;
  studentNameArabic: string;
  submittedAtTimestamp: string;
  submissionFormat: HomeworkSubmissionFormat;
  attachmentUrls: string[];
  submittedCodeSnippet?: string;
  studentNotesArabic?: string;
  isFirstFinisher: boolean;
  submissionRank: number; // 1 = First submitter, 2 = Second, etc.
  
  // Double Review Flow: AI preliminary analysis -> Trainer final authoritative score
  aiPreliminaryReview?: HomeworkAiPreliminaryReview;
  
  isReviewedByTrainer: boolean;
  trainerAwardedScore?: number;
  trainerAwardedBonus?: number;
  trainerFeedbackArabic?: string;
  reviewedByTrainerId?: string;
  reviewedAtTimestamp?: string;
}
