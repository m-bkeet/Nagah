/**
 * Nagah AI — Structured AI Memory & Feedback Loop Types
 */

export type AiMemoryType =
  | 'SESSION_MEMORY'
  | 'RECENT_LEARNING_MEMORY'
  | 'LONG_TERM_LEARNING_MEMORY'
  | 'CENTER_KNOWLEDGE';

export type AiMemoryWriteType =
  | 'STUDENT_MASTERED_TOPIC'
  | 'STUDENT_RECURRING_ERROR'
  | 'STUDENT_GOAL_CREATED'
  | 'INTERVENTION_COMPLETED'
  | 'GENERAL_NOTE';

export interface AiMemoryRecord {
  memoryId: string;
  studentId?: string;
  memoryType: AiMemoryType;
  writeType: AiMemoryWriteType;
  summaryArabic: string;
  validatedBy: string; // e.g. 'SYSTEM_VALIDATOR' or Trainer ID
  traceToken: string;
  createdAt: string;
}

export type AiRecommendationOutcome = 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE' | 'PENDING';

export interface AiFeedbackLoopRecord {
  feedbackId: string;
  studentId: string;
  recommendationSummary: string;
  actionExecuted: string;
  outcome: AiRecommendationOutcome;
  timestamp: string;
}
