// ============================================================================
// Nagah Domain: Financial Profile, Pricing Plans, Installments & Receipts
// ============================================================================

export type PaymentInstallmentStatus = 
  | 'PENDING' 
  | 'DUE_TODAY'
  | 'PAID' 
  | 'OVERDUE' 
  | 'PARTIALLY_PAID' 
  | 'CANCELLED' 
  | 'REFUNDED';

export type PaymentMethod = 
  | 'CASH_TREASURY' 
  | 'BANK_TRANSFER' 
  | 'ELECTRONIC_GATEWAY' 
  | 'INSTAPAY' 
  | 'VODAFONE_CASH';

export type CoursePricingPlanType = 
  | 'FULL_PRICE'
  | 'DISCOUNTED_PRICE'
  | 'INSTALLMENT_PLAN'
  | 'SCHOLARSHIP'
  | 'FREE_FULL_EXEMPT'
  | 'PARTIALLY_EXEMPT';

export interface PaymentReceipt {
  id: string;
  receiptNumber: string; // e.g. RCP-2026-0048
  studentId: string;
  payerNameArabic: string;
  amountPaid: number;
  currency: string;
  paymentMethod: PaymentMethod;
  transactionReference?: string;
  issuedByUserId: string;
  pdfReceiptUrl: string;
  imageReceiptUrl?: string;
  deliveredToParent: boolean;
  issuedAtTimestamp: string;
}

export interface PaymentInstallment {
  id: string;
  enrollmentId: string;
  installmentNumber: number;
  amountDue: number;
  amountPaid: number;
  dueDate: string;
  paidDate?: string;
  status: PaymentInstallmentStatus;
  receiptId?: string;
  reminderSentCount: number;
  lastReminderTimestamp?: string;
}

export interface StudentFinancialProfile {
  studentId: string;
  pricingPlanType: CoursePricingPlanType;
  totalEnrolledCoursesFees: number;
  totalDiscountsApplied: number;
  totalScholarshipsApplied: number;
  totalExemptionsApplied: number;
  netRequiredFees: number;
  totalPaidAmount: number;
  creditBalance: number;
  outstandingBalance: number;
  installments: PaymentInstallment[];
  receiptsHistory: PaymentReceipt[];
  financialNotesArabic?: string;
  financialTimeline: Array<{
    eventDate: string;
    descriptionArabic: string;
    amount: number;
    type: 'CHARGE' | 'PAYMENT' | 'DISCOUNT' | 'SCHOLARSHIP' | 'EXEMPTION' | 'REFUND';
    referenceId?: string;
  }>;
}

export interface CenterFinancialSummary {
  branchId: string;
  periodLabel: string;
  totalGrossRevenue: number;
  totalOperationalExpenses: number;
  netTreasuryBalance: number;
  trainerDuesTotal: number;
  centerNetShare: number;
  totalOutstandingStudentFees: number;
  activeEnrolledStudentsCount: number;
  computedAtTimestamp: string;
}
