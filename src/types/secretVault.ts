// ============================================================================
// Nagah Domain: Manager Secret Vault & Financial Settlement Periods
// STRICT AUDIT INVARIANT: Reset is NEVER a deletion; it is an immutable period closing
// ============================================================================

export interface FinancialSettlementRecord {
  settlementId: string;
  branchId: string;
  periodLabel: string; // e.g. "Q1 2026", "Month of August 2026"
  periodStartDate: string;
  periodEndDate: string;
  closedAtTimestamp: string;
  authorizedManagerUserId: string;
  authorizedManagerNameArabic: string;
  
  // Audited Financial Snapshot at closing
  openingBalance: number;
  grossRevenueCollected: number;
  operationalExpensesPaid: number;
  trainerDuesDisbursed: number;
  centerNetShare: number;
  branchNetShare: number;
  outstandingStudentFeesAtClosing: number;
  closingTreasuryBalance: number;
  
  // Immutable Audit Hash & Notes
  auditRecordHash: string;
  managerNotesArabic?: string;
  isArchived: boolean;
}

export interface ManagerSecretVaultSnapshot {
  branchId: string;
  currentActivePeriodLabel: string;
  currentActivePeriodStartDate: string;
  
  // Real-time Current Balances
  currentGrossRevenue: number;
  currentOperationalExpenses: number;
  currentTrainerDuesPayable: number;
  currentCenterNetShare: number;
  currentBranchNetShare: number;
  currentTreasuryCashBalance: number;
  currentTotalOutstandingStudentFees: number;
  
  // Lifetime Cumulative Totals
  lifetimeCumulativeRevenue: number;
  lifetimeCumulativeExpenses: number;
  lifetimeCumulativeCenterShare: number;
  
  // Settlement History
  settlementHistory: FinancialSettlementRecord[];
  lastSettlementTimestamp?: string;
}
