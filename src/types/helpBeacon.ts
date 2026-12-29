// ============================================================================
// Nagah Domain: Smart Help Beacon Engine
// ============================================================================

export type HelpRequestStatus = 
  | 'REQUESTED'
  | 'ACKNOWLEDGED'
  | 'IN_PROGRESS'
  | 'RESOLVED'
  | 'CANCELLED';

export type HelpRequestUrgency = 'NORMAL' | 'URGENT' | 'HARDWARE_ISSUE';

export interface StudentHelpBeaconRequest {
  id: string;
  sessionId: string;
  studentId: string;
  studentNameArabic: string;
  deviceId: string;
  deviceNumber: number;
  activityId?: string;
  activityTitleArabic?: string;
  urgency: HelpRequestUrgency;
  studentNoteArabic?: string;
  status: HelpRequestStatus;
  requestedAtTimestamp: string;
  acknowledgedAtTimestamp?: string;
  resolvedAtTimestamp?: string;
  responseLatencySeconds?: number;
  resolutionDurationSeconds?: number;
  handledByTrainerId?: string;
  resolutionSummaryArabic?: string;
}
