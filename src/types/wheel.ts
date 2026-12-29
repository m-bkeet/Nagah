// ============================================================================
// Nagah Domain: Smart Wheel Engine
// ============================================================================

export type WheelMode = 
  | 'STUDENT_WHEEL'
  | 'QUESTION_WHEEL'
  | 'CHALLENGE_WHEEL'
  | 'TEAM_WHEEL'
  | 'REWARD_WHEEL'
  | 'LUCKY_WHEEL';

export interface WheelItemEntry {
  id: string;
  labelArabic: string;
  subLabel?: string;
  iconName?: string;
  colorHex?: string;
  points?: number;
  rewardType?: string;
  associatedId?: string; // e.g. studentId, questionId, teamId
  weightProbability: number; // For weighted random distribution
  isEligible: boolean; // True if eligible for selection
}

export interface SmartWheelConfig {
  wheelId: string;
  sessionId: string;
  titleArabic: string;
  mode: WheelMode;
  entries: WheelItemEntry[];
  spinDurationSeconds: number;
  allowRepeatedSelection: boolean;
  awardedPointsOnSelection: number;
  autoPlayAudioEffect: boolean;
}

export interface WheelSpinRecord {
  spinId: string;
  wheelId: string;
  sessionId: string;
  selectedEntryId: string;
  selectedLabelArabic: string;
  associatedStudentId?: string;
  associatedTeamId?: string;
  awardedPoints: number;
  spunByTrainerId: string;
  spunAtTimestamp: string;
}
