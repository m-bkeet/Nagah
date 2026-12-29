// ============================================================================
// Nagah Domain: Synchronization Center, Backup & Disaster Recovery Architecture
// Official System: Nagah (النجاح للتدريب والاستشارات)
// ============================================================================

import { BranchId, SensitiveSystemCapability } from './identity';

export type SyncProviderName = 
  | 'POSTGRESQL_CLOUD_SOT'
  | 'LOCAL_LAB_EDGE_GATEWAY'
  | 'GOOGLE_DRIVE'
  | 'GOOGLE_SHEETS'
  | 'MICROSOFT_ONEDRIVE'
  | 'OFFLINE_LOCAL_STORAGE';

export type SyncJobStatus = 
  | 'IDLE'
  | 'QUEUED'
  | 'IN_PROGRESS'
  | 'SUCCESS'
  | 'FAILED'
  | 'PARTIALLY_SYNCED'
  | 'RETRYING';

export interface SyncJobRecord {
  jobId: string;
  provider: SyncProviderName;
  branchId?: BranchId;
  syncScope: 'FULL_STATE' | 'DELTA_EVENTS_ONLY' | 'ATTENDANCE_CHECKINS' | 'FINANCE_TRANSACTIONS';
  status: SyncJobStatus;
  recordsProcessedCount: number;
  recordsFailedCount: number;
  errorMessagesArabic: string[];
  retryCount: number;
  maxRetriesAllowed: number;
  startedAtTimestamp: string;
  completedAtTimestamp?: string;
  nextScheduledSyncTimestamp?: string;
}

export type BackupType = 
  | 'AUTOMATIC_SCHEDULED'
  | 'MANUAL_ON_DEMAND'
  | 'LOCAL_GATEWAY_SNAPSHOT'
  | 'CLOUD_ENCRYPTED_ARCHIVE'
  | 'PRE_CODE_CHANGE_SNAPSHOT';

export type BackupScope = 
  | 'FULL_SYSTEM_STATE'
  | 'FINANCIAL_LEDGER_AND_VAULT'
  | 'ACADEMIC_AND_STUDENT_RECORDS'
  | 'MEDIA_AND_CERTIFICATES';

export interface BackupArchiveMetadata {
  backupId: string;
  backupType: BackupType;
  backupScope: BackupScope;
  branchId?: BranchId;
  fileSizeBytes: number;
  sha256Checksum: string;
  encryptionAlgorithm: 'AES_256_GCM' | 'NONE';
  storageProvider: 'LOCAL_EDGE_DISK' | 'GOOGLE_DRIVE' | 'CLOUD_OBJECT_STORAGE';
  storageFilePathOrUri: string;
  createdByUserId: string;
  isIntegrityVerified: boolean;
  notesArabic?: string;
  createdAtTimestamp: string;
  expiresAtTimestamp?: string;
}

export interface RestoreOperationRequest {
  restoreId: string;
  backupId: string;
  requestedByUserId: string;
  authorizedDirectorUserId: string;
  requiredCapability: SensitiveSystemCapability; // 'RESTORE_BACKUP'
  targetBranchId?: BranchId;
  status: 'PENDING_AUTHORIZATION' | 'VALIDATING_CHECKSUM' | 'RESTORING' | 'SUCCESS' | 'FAILED' | 'ROLLED_BACK';
  logsSummaryArabic: string[];
  startedAtTimestamp: string;
  completedAtTimestamp?: string;
}
