// ============================================================================
// Nagah Domain: Teacher Radar & Live Student State Engine
// ============================================================================

export type TeacherRadarState = 
  | 'ACTIVE'
  | 'COMPLETED'
  | 'IDLE'
  | 'NEEDS_HELP'
  | 'ERROR'
  | 'OFFLINE'
  | 'TOP_PERFORMER';

export interface StudentWorkstationRadarTelemetry {
  deviceId: string;
  deviceNumber: number;
  studentId: string;
  studentNameArabic: string;
  avatarUrl?: string;
  radarState: TeacherRadarState;
  currentActivityId?: string;
  activityProgressPercent: number; // 0 - 100
  isFirstFinisherEligible: boolean;
  activeWindowTitle?: string;
  lastMeaningfulEventTimestamp: string;
  secondsSinceLastEvent: number;
  hasActiveHelpBeacon: boolean;
  recentPointsEarned: number;
  consecutiveCorrectAnswers: number;
  networkLatencyMs: number;
}

export interface TeacherRadarStudentTelemetry {
  studentId: string;
  studentNameArabic: string;
  deviceId: string;
  deviceNumber: number;
  currentStatus: string;
  activeAppName?: string;
  idleDurationSeconds: number;
  activeComboStreak: number;
  helpRequestState: string;
  lastTelemetryTimestamp: string;
}

export interface TeacherRadarMatrix {
  sessionId: string;
  totalDevicesCount: number;
  activeCount: number;
  idleCount: number;
  needsHelpCount: number;
  completedCount: number;
  offlineCount: number;
  telemetryItems: StudentWorkstationRadarTelemetry[];
}
