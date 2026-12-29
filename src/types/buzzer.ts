// ============================================================================
// Nagah Domain: Interactive Buzzer & First-Press Engine
// ============================================================================

export type BuzzerTriggerInputType = 'KEYBOARD' | 'MOUSE' | 'UI_BUTTON';

export interface BuzzerTriggerConfig {
  inputType: BuzzerTriggerInputType;
  customKey?: string; // e.g., "Space", "Enter", "KeyA"
  customMouseButton?: 'LEFT' | 'RIGHT' | 'MIDDLE'; // 0, 2, 1
}

export type BuzzerRoundStatus = 'IDLE' | 'ACTIVE' | 'LOCKED' | 'EVALUATED' | 'RESET';

export interface BuzzerPressRecord {
  pressId: string;
  roundId: string;
  studentId: string;
  studentNameArabic: string;
  deviceId: string;
  deviceNumber: number;
  serverReceivedTimestampMs: number;
  pressLatencyMs: number; // Server-computed difference from round start
  rank: number; // 1 = First press, 2 = Second, etc.
  isFirstPress: boolean;
  isValidatedAnswer?: boolean;
  awardedPoints?: number;
  penaltyPoints?: number;
}

export interface BuzzerRoundConfig {
  roundId: string;
  sessionId: string;
  questionId?: string;
  roundNumber: number;
  maxWinnersToCapture: number; // e.g. 1 (First press) or 3 (First 3)
  correctAnswerPoints: number;
  wrongAnswerPenalty: number;
  triggerConfig: BuzzerTriggerConfig;
  status: BuzzerRoundStatus;
  startedAtTimestampMs?: number;
  lockedAtTimestampMs?: number;
}

export interface BuzzerSessionState {
  currentRound?: BuzzerRoundConfig;
  recordedPresses: BuzzerPressRecord[];
  winnerStudentId?: string;
  soundCueToPlay?: 'BUZZER_HIT' | 'WINNER_FANFARE' | 'WRONG_PENALTY' | 'RESET_CHIME';
}
