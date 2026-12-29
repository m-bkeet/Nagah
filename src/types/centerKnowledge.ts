/**
 * Nagah AI — Center Knowledge Base Types
 */

export type KnowledgeCategory =
  | 'COURSE'
  | 'PROGRAM'
  | 'CURRICULUM'
  | 'TEACHING_MATERIAL'
  | 'APPROVED_QUESTION'
  | 'ASSIGNMENT'
  | 'RUBRIC'
  | 'POLICY'
  | 'CLASSROOM_PROCEDURE'
  | 'APPROVED_FAQ'
  | 'ACTIVITY'
  | 'LEARNING_DIFFICULTY'
  | 'DEVICE_CAPABILITY';

export type KnowledgeApprovalStatus = 'DRAFT' | 'PENDING_REVIEW' | 'APPROVED' | 'ARCHIVED';

export interface KnowledgeDocument {
  documentId: string;
  titleArabic: string;
  category: KnowledgeCategory;
  source: string; // e.g. 'ACADEMIC_DEPARTMENT_2026'
  version: string;
  status: KnowledgeApprovalStatus;
  approvedBy?: string;
  createdAt: string;
  updatedAt: string;
  contentReference: string; // Summary or text content for retrieval
}
