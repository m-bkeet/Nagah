// ============================================================================
// Nagah Domain: Educational Learning Community & Child Safety Moderation
// ============================================================================

export type CommunityPostType = 
  | 'STUDENT_PROJECT'
  | 'ACHIEVEMENT_SHOWCASE'
  | 'CERTIFICATE_CELEBRATION'
  | 'APPROVED_LEARNING_CONTENT'
  | 'EDUCATIONAL_QUESTION'
  | 'TRAINER_ANNOUNCEMENT'
  | 'CENTER_ANNOUNCEMENT';

export type ModerationStatus = 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED' | 'FLAGGED';

export interface CommunityPost {
  id: string;
  authorUserId: string;
  authorRole: string;
  authorNameArabic: string;
  authorAvatarUrl?: string;
  branchId: string;
  postType: CommunityPostType;
  titleArabic: string;
  contentArabic: string;
  mediaUrls: string[];
  associatedBadgeCode?: string;
  associatedCourseId?: string;
  likesCount: number;
  commentsCount: number;
  moderationStatus: ModerationStatus;
  moderatedByUserId?: string;
  moderatedAtTimestamp?: string;
  isPinned: boolean;
  createdAtTimestamp: string;
}

export interface CommunityComment {
  id: string;
  postId: string;
  authorUserId: string;
  authorNameArabic: string;
  authorRole: string;
  commentArabic: string;
  likesCount: number;
  moderationStatus: ModerationStatus;
  createdAtTimestamp: string;
}

export interface CommunityModerationReport {
  id: string;
  targetPostId?: string;
  targetCommentId?: string;
  reportedByUserId: string;
  reasonArabic: string;
  status: 'OPEN' | 'INVESTIGATING' | 'RESOLVED' | 'DISMISSED';
  actionTakenArabic?: string;
  resolvedByUserId?: string;
  resolvedAtTimestamp?: string;
}
