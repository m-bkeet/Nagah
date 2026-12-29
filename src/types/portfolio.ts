// ============================================================================
// Nagah Domain: Unified Portfolio, Achievements & Object Storage Types
// Phase 9 Architecture - Al-Nagah Training & Consulting
// ============================================================================

import { BranchId } from './identity';

export type PortfolioEntityType = 
  | 'CENTER' 
  | 'BRANCH' 
  | 'COURSE' 
  | 'GROUP' 
  | 'TRAINER' 
  | 'STUDENT';

export type PortfolioVisibility = 
  | 'PRIVATE' 
  | 'APPROVED_PUBLIC' 
  | 'UNPUBLISHED';

export type ModerationStatus = 
  | 'DRAFT' 
  | 'PENDING_APPROVAL' 
  | 'APPROVED' 
  | 'REJECTED' 
  | 'ARCHIVED';

export type AssessmentFrequency = 'DAILY' | 'WEEKLY';

export type AchievementType = 
  | 'PROJECT' 
  | 'PHOTO' 
  | 'CERTIFICATE' 
  | 'DOCUMENT' 
  | 'VIDEO' 
  | 'CODE' 
  | 'BADGE'
  | 'TOP_SHOWCASE';

export interface AchievementItem {
  id: string;
  title: string;
  description: string;
  type: AchievementType;
  mediaUrl?: string;
  thumbnailUrl?: string;
  storageBucket?: string;
  objectPath?: string;
  fileSizeBytes?: number;
  mimeType?: string;
  ownerType: PortfolioEntityType;
  ownerId: string;
  studentId?: string;
  studentName?: string;
  studentCode?: string; // Must strictly be Capital Letter + 3 Digits e.g. A001
  trainerId?: string;
  trainerName?: string;
  groupId?: string;
  groupName?: string;
  courseId?: string;
  courseName?: string;
  branchId?: BranchId;
  branchName?: string;
  date: string;
  status: ModerationStatus;
  visibility: PortfolioVisibility;
  isTop3?: boolean;
  top3Rank?: 1 | 2 | 3;
  likesCount?: number;
  tags?: string[];
  createdAt: string;
  createdBy: string;
  approvedBy?: string;
  approvedAt?: string;
}

export interface Top3Entry {
  id: string;
  rank: 1 | 2 | 3;
  studentId: string;
  studentName: string;
  studentCode: string;
  avatarUrl?: string;
  groupId: string;
  groupName: string;
  courseName: string;
  branchName: string;
  achievementTitle: string;
  achievementDescription?: string;
  achievementImage?: string;
  pointsAwarded: number;
  date: string;
  status: ModerationStatus;
  awardedByTrainerName: string;
}

export interface PortfolioEntity {
  id: string;
  publicId: string;
  entityType: PortfolioEntityType;
  entityId: string;
  title: string;
  subtitle?: string;
  description: string;
  logoUrl?: string;
  coverImageUrl?: string;
  items: AchievementItem[];
  top3Showcase: Top3Entry[];
  googleMapsUrl?: string;
  contactPhone?: string;
  address?: string;
  stats: Record<string, number | string>;
  updatedAt: string;
}

export interface StorageMetadata {
  id: string;
  storageBucket: string;
  objectPath: string; // e.g. "center/branches/BRANCH_NAGAH/..."
  mimeType: string;
  sizeBytes: number;
  ownerType: PortfolioEntityType;
  ownerId: string;
  visibility: PortfolioVisibility;
  createdBy: string;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  action: 
    | 'UPLOAD' 
    | 'DELETE' 
    | 'APPROVE' 
    | 'REJECT' 
    | 'PUBLISH' 
    | 'UNPUBLISH' 
    | 'GENERATE_QR' 
    | 'PRINT' 
    | 'DOWNLOAD'
    | 'TOP3_AWARD';
  user: string;
  role: string;
  entity: PortfolioEntityType;
  entityId: string;
  details: string;
  timestamp: string;
  result: 'SUCCESS' | 'FAILED';
}

export interface GroupAssessmentSetting {
  groupId: string;
  assessmentFrequency: AssessmentFrequency;
  passingScore: number;
  dailyCriteria: string[];
  weeklyCriteria: string[];
}
