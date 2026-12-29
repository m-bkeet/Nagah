// ============================================================================
// Nagah Domain: Student Learning Profile & AI Learning Insights
// ============================================================================

export interface SkillMasteryItem {
  skillId: string;
  skillNameArabic: string;
  category: string; // e.g. 'Loops', 'Conditionals', 'UI Layout'
  masteryPercent: number; // 0 - 100
  assessedChallengesCount: number;
  lastPracticedDate: string;
}

export interface StudentLearningProfile {
  studentId: string;
  totalSessionsAttended: number;
  attendanceRatePercent: number;
  averageResponseTimeSeconds: number;
  averageAccuracyRatePercent: number;
  skillsMastery: SkillMasteryItem[];
  identifiedStrengthsArabic: string[];
  identifiedWeaknessesArabic: string[];
  repeatedErrors: Array<{
    errorCode: string;
    conceptArabic: string;
    frequencyCount: number;
    lastOccurredTimestamp: string;
  }>;
  totalPointsAccumulated: number;
  highestComboStreak: number;
  earnedBadgesCount: number;
  lastProfileComputationDate: string;
}

export type AiInsightTarget = 'TRAINER' | 'STUDENT' | 'PARENT' | 'ADMIN';

export type AiInsightCategory = 
  | 'TRAINER_RECOMMENDATION'
  | 'STUDENT_GROWTH_TIP'
  | 'ACTIVITY_ADAPTATION'
  | 'SUPPORT_INTERVENTION'
  | 'REPEATED_MISCONCEPTION';

export interface AiLearningInsight {
  id: string;
  studentId?: string;
  groupId?: string;
  sessionId?: string;
  targetAudience: AiInsightTarget;
  category: AiInsightCategory;
  titleArabic: string;
  summaryArabic: string;
  detailedActionArabic: string;
  confidenceScore: number; // 0.0 to 1.0
  isApprovedByTrainerOrAdmin: boolean; // AI suggestions must be approved to become authoritative
  approvedByUserId?: string;
  approvedAtTimestamp?: string;
  createdAtTimestamp: string;
}
