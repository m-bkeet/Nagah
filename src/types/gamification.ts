export type AwardType = 
  | 'CORRECT_ANSWER'
  | 'FIRST_FINISHER'
  | 'CREATIVE_SOLUTION'
  | 'HELPING_PEERS'
  | 'ATTENDANCE_PUNCTUALITY'
  | 'HOMEWORK_MASTER'
  | 'SPEED_DEMON'
  | 'PERFECT_SCORE'
  | 'CUSTOM_TRAINER_AWARD';

export interface Badge {
  id: string;
  code: string;
  nameArabic: string;
  descriptionArabic: string;
  iconName: string;
  rarity: 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY';
  bonusPoints: number;
}

export interface StudentPointsTransaction {
  id: string;
  studentId: string;
  sessionId?: string;
  awardType: AwardType;
  pointsDelta: number;
  starsDelta: number;
  reasonArabic: string;
  awardedBy: string; // Trainer ID or 'SYSTEM'
  timestamp: string;
}

export interface LiveLeaderboardEntry {
  studentId: string;
  studentNameArabic: string;
  avatarUrl?: string;
  sessionPoints: number;
  totalPoints: number;
  starsCount: number;
  rank: number;
  recentDelta?: number;
  activeBadges: string[];
}
