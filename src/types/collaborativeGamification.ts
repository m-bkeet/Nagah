// ============================================================================
// Nagah Domain: Team Battle, Learning Combo, Class Energy, & Scoring Engines
// ============================================================================

// ----------------------------------------------------------------------------
// 1. Speed + Accuracy Scoring Model
// ----------------------------------------------------------------------------
export type ScoringStrategy = 
  | 'ACCURACY_FIRST' 
  | 'SPEED_FIRST' 
  | 'BALANCED' 
  | 'CUSTOM_FORMULA';

export interface ScoringModelConfig {
  strategy: ScoringStrategy;
  baseAccuracyWeight: number; // e.g. 0.70
  speedBonusWeight: number;    // e.g. 0.30
  penaltyForWrongAttempt: number;
  minimumPassThresholdPercent: number;
  customFormulaFormulaStr?: string; // e.g. "(accuracy * 100) + (max(0, maxTime - submitTime) * 2)"
}

// ----------------------------------------------------------------------------
// 2. Learning Combo Engine
// ----------------------------------------------------------------------------
export interface ComboTierRule {
  streakThreshold: number; // e.g., 3, 5, 10
  multiplier: number;      // e.g., 1.2x, 1.5x, 2.0x
  badgeCodeToUnlock?: string;
  celebrationSound?: string;
  announcementArabic?: string;
}

export interface StudentComboState {
  studentId: string;
  currentStreakCount: number;
  highestStreakCount: number;
  activeMultiplier: number;
  unlockedComboBadges: string[];
  lastAnswerResult: 'CORRECT' | 'WRONG' | 'TIMEOUT';
  lastAnswerTimestamp: string;
}

// ----------------------------------------------------------------------------
// 3. Class Energy Engine
// ----------------------------------------------------------------------------
export interface ClassEnergyMetrics {
  sessionId: string;
  totalEnergyScore: number; // 0 to 100 (or higher gauge)
  energyLevel: 'CHARGING' | 'VIBRANT' | 'SUPERCHARGED' | 'LEGENDARY_FEVER';
  attendanceContribution: number;
  participationContribution: number;
  correctAnswersContribution: number;
  activityCompletionContribution: number;
  teamworkBonus: number;
  isEnergyGaugeVisibleToStudents: boolean;
  lastUpdatedTimestamp: string;
}

// ----------------------------------------------------------------------------
// 4. Team Battle Engine (Part of Unified Gamification)
// ----------------------------------------------------------------------------
export interface ClassroomTeam {
  id: string;
  sessionId: string;
  nameArabic: string;
  themeColorHex: string;
  avatarIconName: string;
  memberStudentIds: string[];
  totalTeamPoints: number;
  teamRank: number;
  completedChallengesCount: number;
  teamBadges: string[];
}

export interface TeamBattleChallenge {
  id: string;
  sessionId: string;
  titleArabic: string;
  descriptionArabic: string;
  targetObjective: string;
  pointsForWinningTeam: number;
  pointsForParticipatingTeam: number;
  winningTeamId?: string;
  status: 'PENDING' | 'IN_BATTLE' | 'EVALUATING' | 'CONCLUDED';
}
