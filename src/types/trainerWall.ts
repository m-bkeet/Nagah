// ============================================================================
// Nagah Domain: Trainer Profile Wall, Educational Resources & Recognition
// ============================================================================

import { UserPersonalizationSettings } from './identity';

export interface TrainerTeachingStats {
  totalDeliveredSessions: number;
  totalTrainedStudentsCount: number;
  averageStudentRating: number; // 0.0 - 5.0
  totalCompletedCoursesCount: number;
  totalCertificatesEndorsedCount: number;
  classEnergyAverageScore: number;
  helpBeaconResponseAverageSeconds: number;
}

export interface TrainerBadgeItem {
  id: string;
  badgeCode: string;
  titleArabic: string;
  descriptionArabic: string;
  iconName: string;
  earnedAtTimestamp: string;
}

export interface TrainerEducationalResource {
  id: string;
  trainerId: string;
  titleArabic: string;
  category: 'CODE_TEMPLATE' | 'PRESENTATION' | 'WORKSHEET' | 'CHEAT_SHEET' | 'VIDEO_DEMO';
  courseId?: string;
  fileUrl: string;
  downloadsCount: number;
  isApprovedByContentManager: boolean;
  createdAtTimestamp: string;
}

export interface TrainerProfileWall {
  trainerId: string;
  fullNameArabic: string;
  fullNameEnglish?: string;
  avatarUrl?: string;
  specialties: string[];
  qualificationsArabic: string;
  bioArabic: string;
  assignedBranchNames: string[];
  teachingStats: TrainerTeachingStats;
  badges: TrainerBadgeItem[];
  approvedResources: TrainerEducationalResource[];
  recentApprovedCommunityPostsCount: number;
  personalization: UserPersonalizationSettings;
  isPubliclyVisible: boolean;
}
