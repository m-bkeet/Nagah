// ============================================================================
// Nagah Domain: Family Accounts, Sibling Relations, Scholarships & Exemptions
// ============================================================================

export type ExemptionCategory = 
  | 'SIBLING_DISCOUNT'
  | 'FAMILY_BUNDLE'
  | 'OWNER_FAMILY_EXEMPTION'
  | 'ACADEMIC_EXCELLENCE_SCHOLARSHIP'
  | 'ORPHAN_OR_SOCIAL_SUPPORT'
  | 'STAFF_CHILD_DISCOUNT'
  | 'PROMOTIONAL_OFFER'
  | 'CUSTOM_MANAGER_OVERRIDE';

export type DiscountCalculationType = 'PERCENTAGE' | 'FIXED_AMOUNT' | 'FULL_EXEMPTION';

export interface FamilySiblingLink {
  studentId: string;
  studentNameArabic: string;
  relationshipType: 'BROTHER' | 'SISTER' | 'COUSIN';
  birthDate?: string;
}

export interface FamilyAccount {
  familyId: string;
  parentUserId: string;
  parentNameArabic: string;
  primaryPhoneNumber: string;
  linkedStudents: FamilySiblingLink[];
  activeFamilyDiscountRuleId?: string;
  totalFamilyCreditBalance: number;
  totalFamilyOutstandingBalance: number;
  createdAtTimestamp: string;
}

export interface SpecialPricingRule {
  id: string;
  ruleCode: string;
  category: ExemptionCategory;
  titleArabic: string;
  descriptionArabic: string;
  calculationType: DiscountCalculationType;
  discountValue: number; // e.g. 15 for 15% or 200 for 200 EGP
  applicableCourseIds: string[]; // empty array = all courses
  minSiblingCountRequired?: number;
  isOwnerFamilyExemption: boolean;
  requiresDirectorApproval: boolean;
  validFromDate: string;
  validToDate?: string;
  isActive: boolean;
}

export interface AppliedDiscountOrScholarship {
  id: string;
  studentId: string;
  enrollmentId: string;
  ruleId?: string;
  category: ExemptionCategory;
  reasonArabic: string;
  discountAmountCalculated: number;
  originalFee: number;
  netFeeAfterDiscount: number;
  authorizedByUserId: string;
  authorizedAtTimestamp: string;
  auditHash: string;
}
