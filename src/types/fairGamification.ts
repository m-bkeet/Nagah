// ============================================================================
// Nagah Domain: Fair Gamification, Improvement Awards & Multi-Track Streaks
// ============================================================================

export type ImprovementAwardType = 
  | 'MOST_IMPROVED'
  | 'BEST_EFFORT'
  | 'BEST_HELPER'
  | 'BEST_TEAM_PLAYER'
  | 'MOST_CONSISTENT'
  | 'CREATIVE_THINKER'
  | 'PROBLEM_SOLVER';

export interface StudentImprovementAward {
  id: string;
  studentId: string;
  sessionId: string;
  courseId: string;
  awardType: ImprovementAwardType;
  titleArabic: string;
  reasonArabic: string;
  awardedByTrainerId: string;
  bonusPoints: number;
  bonusCoins: number;
  awardedAtTimestamp: string;
}

export interface MultiTrackStreakSummary {
  studentId: string;
  attendanceStreak: {
    currentCount: number;
    highestCount: number;
    lastSessionDate: string;
  };
  challengeStreak: {
    currentCount: number;
    highestCount: number;
    lastChallengeDate: string;
  };
  learningStreak: {
    currentDaysCount: number;
    highestDaysCount: number;
    lastActivityDate: string;
  };
  homeworkStreak: {
    currentCount: number;
    highestCount: number;
    lastSubmissionDate: string;
  };
}

export interface FairGamificationPolicy {
  enableSpeedBonus: boolean;
  speedWeightPercent: number; // e.g. 30%
  accuracyWeightPercent: number; // e.g. 70%
  requireCorrectnessThresholdForBonus: boolean;
  minAccuracyPercentForSpeedBonus: number; // e.g. 80%
  enableImprovementAwards: boolean;
  dailyStreakBonusMultiplier: number;
}
