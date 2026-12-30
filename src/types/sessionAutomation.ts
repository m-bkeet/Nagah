// ============================================================================
// Nagah Domain: Smart Session Automation & Real-Time Orchestration
// ============================================================================

export type AutomationTriggerTiming = 
  | 'T_MINUS_24_HOURS'
  | 'T_MINUS_1_HOUR'
  | 'T_MINUS_15_MINUTES'
  | 'T_MINUS_5_MINUTES'
  | 'SESSION_START'
  | 'STUDENT_CHECK_IN'
  | 'PRACTICAL_TIMER_EXPIRED'
  | 'T_MINUS_5_BEFORE_END'
  | 'T_MINUS_1_BEFORE_END'
  | 'SESSION_CONCLUDED';

export interface SessionAutomationRule {
  id: string;
  courseId?: string;
  groupId?: string;
  triggerTiming: AutomationTriggerTiming;
  actionType: 
    | 'SEND_REMINDER_NOTIFICATION'
    | 'OPEN_KIOSK_AND_RADAR'
    | 'BROADCAST_SESSION_START'
    | 'NOTIFY_PARENT_ARRIVAL'
    | 'TRIGGER_WARNING_BELL'
    | 'TRIGGER_END_CEREMONY'
    | 'GENERATE_AI_SESSION_REPORT'
    | 'DELIVER_PARENT_SESSION_SUMMARY';
  isEnabled: boolean;
  actionParameters: Record<string, unknown>;
}

export interface SessionCountdownState {
  sessionId: string;
  totalDurationMinutes: number;
  elapsedSeconds: number;
  remainingSeconds: number;
  isPaused: boolean;
  currentPhase: string;
  isFiveMinuteWarningTriggered: boolean;
  isOneMinuteWarningTriggered: boolean;
  isCeremonyTriggered: boolean;
}
