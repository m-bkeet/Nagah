// ============================================================================
// Nagah Domain: Certificates & Public Verification Engine
// ============================================================================

export type CertificateCategory = 
  | 'COMPLETION' 
  | 'EXCELLENCE' 
  | 'APPRECIATION' 
  | 'ACHIEVEMENT' 
  | 'PARTICIPATION'
  | 'TRAINER_CERTIFICATE';

export type CertificateTemplateOrigin = 
  | 'OFFICIAL_SYSTEM_TEMPLATE'
  | 'CUSTOM_CENTER_TEMPLATE'
  | 'AI_SUGGESTED_TEMPLATE';

export interface CertificateTemplate {
  id: string;
  code: string;
  nameArabic: string;
  category: CertificateCategory;
  templateOrigin: CertificateTemplateOrigin;
  layoutOrientation: 'LANDSCAPE' | 'PORTRAIT';
  backgroundAssetUrl: string;
  isAiGeneratedDesign: boolean;
  isApprovedByAdmin: boolean;
  officialDirectorSignatureUrl?: string;
  officialStampUrl?: string;
}

export interface IssuedCertificate {
  id: string;
  serialNumber: string; // e.g. NGH-CERT-2026-9901
  verificationCode: string; // e.g. 7A9F-22BC-44E1
  qrCodeDataUrl: string;
  category: CertificateCategory;
  studentId: string;
  studentNameArabic: string;
  studentNationalIdMasked?: string;
  courseId: string;
  courseTitleArabic: string;
  trainingHours: number;
  gradePercentage?: number;
  trainerNameArabic: string;
  centerDirectorNameArabic: string;
  branchNameArabic: string;
  issuedDate: string;
  pdfDownloadUrl: string;
  imageDownloadUrl: string;
  appreciationReasonArabic?: string;
  isRevoked: boolean;
  revocationReason?: string;
}

export interface IssueAppreciationCertificateRequest {
  studentId: string;
  category: 'APPRECIATION' | 'EXCELLENCE';
  appreciationReasonArabic: string;
  courseId?: string;
  authorizedByUserId: string;
}

export interface CertificatePublicVerificationResult {
  isValid: boolean;
  serialNumber: string;
  verificationCode: string;
  studentNameArabic: string;
  courseTitleArabic: string;
  issueDate: string;
  centerNameArabic: string;
  branchNameArabic: string;
  category: CertificateCategory;
  status: 'AUTHENTIC' | 'REVOKED' | 'NOT_FOUND';
  verificationTimestamp: string;
}
