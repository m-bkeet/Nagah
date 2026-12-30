// ============================================================================
// Nagah Domain: Student Learning Wall, Achievement Passport & Skill Tree
// ============================================================================

import { UserPersonalizationSettings } from './identity';

export type SkillMasteryStatus = 'LOCKED' | 'LEARNING' | 'PRACTICING' | 'MASTERED';

export interface SkillTreeNode {
  id: string;
  code: string;
  nameArabic: string;
  nameEnglish?: string;
  category: 'COMPUTER_BASICS' | 'WINDOWS' | 'OFFICE' | 'PROGRAMMING' | 'AI' | 'ROBOTICS' | 'WEB';
  status: SkillMasteryStatus;
  masteryPercent: number; // 0 - 100
  prerequisiteSkillIds: string[];
  iconName: string;
  pointsRewardOnMastery: number;
}

export interface StudentSkillTreeProgress {
  studentId: string;
  courseId: string;
  totalSkillsCount: number;
  masteredSkillsCount: number;
  skills: SkillTreeNode[];
  lastUpdatedTimestamp: string;
}

export interface PassportBadgeItem {
  badgeId: string;
  badgeCode: string;
  titleArabic: string;
  descriptionArabic: string;
  iconName: string;
  rarity: 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY';
  earnedAtTimestamp: string;
  earnedInSessionId?: string;
  auditHash: string;
}

export interface PassportCertificateItem {
  certificateId: string;
  serialNumber: string;
  titleArabic: string;
  courseTitleArabic: string;
  issuedDate: string;
  verificationCode: string;
}

export interface DigitalAchievementPassport {
  studentId: string;
  studentPermanentCode: string;
  totalPoints: number;
  totalXp: number;
  totalCoins: number;
  totalStars: number;
  learningStreakDays: number;
  attendanceStreakSessions: number;
  homeworkStreakCount: number;
  badges: PassportBadgeItem[];
  certificates: PassportCertificateItem[];
  completedChallengesCount: number;
  specialAwardsCount: number;
  lastAuditedTimestamp: string;
}

export interface StudentProjectShowcase {
  id: string;
  studentId: string;
  titleArabic: string;
  descriptionArabic: string;
  courseTitleArabic: string;
  projectUrl?: string;
  thumbnailUrl?: string;
  likesCount: number;
  isApprovedByTrainer: boolean;
  approvedByTrainerId?: string;
  createdAtTimestamp: string;
}

export interface StudentProfileWall {
  studentId: string;
  permanentCode: string;
  fullNameArabic: string;
  avatarUrl?: string;
  groupNameArabic: string;
  courseTitleArabic: string;
  currentLevelTitleArabic: string;
  passport: DigitalAchievementPassport;
  skillTreeSummary: {
    totalMastered: number;
    inProgress: number;
    completionPercent: number;
  };
  featuredProjects: StudentProjectShowcase[];
  recentAchievements: PassportBadgeItem[];
  personalization: UserPersonalizationSettings;
  isPubliclyVisible: boolean;
}
