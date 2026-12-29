// ============================================================================
// Nagah Domain: Trainer Accounting, Compensation Contracts & Working Schedule
// ============================================================================

export type TrainerCompensationModel = 
  | 'PER_SESSION_DELIVERED'
  | 'PER_STUDENT_ENROLLED'
  | 'PERCENTAGE_REVENUE_SHARE'
  | 'FIXED_MONTHLY_CONTRACT'
  | 'CUSTOM_HYBRID_FORMULA';

export interface TrainerFinancialProfile {
  trainerId: string;
  compensationModel: TrainerCompensationModel;
  defaultSessionRate: number;
  percentageShare: number; // e.g. 50%
  perStudentRate?: number;
  
  // Current Period Financials
  deliveredSessionsCountInPeriod: number;
  grossEarnedDues: number;
  totalBonusesAwarded: number;
  totalDeductionsApplied: number;
  totalAdvancePaymentsTaken: number;
  netPayableDues: number;
  totalDisbursedAmount: number;
  remainingPendingDueBalance: number;
  
  // Ledger History
  compensationHistory: Array<{
    transactionId: string;
    date: string;
    type: 'SESSION_EARNING' | 'BONUS' | 'DEDUCTION' | 'ADVANCE_PAYMENT' | 'SETTLEMENT_PAYOUT';
    amount: number;
    descriptionArabic: string;
    receiptOrReference?: string;
    approvedByUserId: string;
  }>;
}

export interface TrainerScheduleSlot {
  slotId: string;
  trainerId: string;
  courseId: string;
  courseTitleArabic: string;
  groupId: string;
  groupNameArabic: string;
  branchId: string;
  branchNameArabic: string;
  roomName: string;
  labStationCount: number;
  dayOfWeek: 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sunday ... 6 = Saturday
  startTime: string; // "HH:MM" 24h
  endTime: string;   // "HH:MM" 24h
  googleMeetUri?: string;
  isOnlineOnly: boolean;
  isActive: boolean;
}

export interface ScheduleConflictWarning {
  conflictId: string;
  trainerId: string;
  conflictingSlotIds: string[];
  conflictType: 'OVERLAPPING_TIME' | 'BRANCH_TRANSIT_IMPOSSIBLE' | 'ROOM_DOUBLE_BOOKED';
  messageArabic: string;
  severity: 'WARNING' | 'BLOCKING_ERROR';
}
