// ============================================================================
// Nagah Domain: Integration Contracts & External Provider Abstractions
// Official System: Nagah (النجاح للتدريب والاستشارات)
// Canonical SOT Invariant: Nagah PostgreSQL is ALWAYS the Single Source of Truth.
// External services are adapters only and never competing sources of truth.
// ============================================================================

// ----------------------------------------------------------------------------
// 1. Google Workspace Ecosystem Contracts
// ----------------------------------------------------------------------------

export interface GoogleMeetIntegrationContract {
  meetingId: string;
  googleMeetUri: string;
  meetingCode: string;
  nagahSessionId: string;
  hostTrainerEmail: string;
  isBreakoutEnabled: boolean;
  waitingRoomEnabled: boolean;
  attendanceSyncIntervalSeconds: number;
}

export interface GoogleDriveIntegrationContract {
  backupFolderId: string;
  courseMaterialsRootFolderId: string;
  studentCertificatesFolderId: string;
  officialReportsFolderId: string;
  lastSuccessfulBackupSyncTimestamp?: string;
}

export interface GoogleSheetsSyncContract {
  spreadsheetId: string;
  sheetName: string;
  syncEntity: 'STUDENTS' | 'ATTENDANCE' | 'TREASURY_TRANSACTIONS' | 'TRAINER_SCHEDULES';
  syncMode: 'READ_ONLY_EXPORT' | 'TWO_WAY_SYNC_STAGED';
  lastSyncedTimestamp?: string;
}

export interface GoogleFormsIntegrationContract {
  formId: string;
  formTitleArabic: string;
  linkedCourseId?: string;
  responseSheetId?: string;
  lastResponsesIngestedTimestamp?: string;
}

export interface GoogleCalendarSyncContract {
  calendarId: string;
  trainerId: string;
  syncDirections: 'NAGAH_TO_CALENDAR' | 'BIDIRECTIONAL_STAGED';
  autoCreateMeetLink: boolean;
  lastSyncedTimestamp?: string;
}

// ----------------------------------------------------------------------------
// 2. Microsoft 365 Ecosystem Contracts
// ----------------------------------------------------------------------------

export interface MicrosoftFormsSyncContract {
  formId: string;
  formNameArabic: string;
  linkedAssignmentId?: string;
  excelWorkbookId?: string;
  lastSyncedTimestamp?: string;
}

export interface MicrosoftExcelSyncContract {
  driveItemId: string;
  worksheetName: string;
  exportType: 'FINANCIAL_LEDGER' | 'ATTENDANCE_ROLL' | 'CERTIFICATES_INDEX';
  lastExportedTimestamp?: string;
}

export interface MicrosoftTeamsSyncContract {
  teamId: string;
  channelId: string;
  nagahGroupId: string;
  onlineMeetingJoinUrl?: string;
  isActive: boolean;
}

export interface MicrosoftOutlookCalendarContract {
  mailboxEmail: string;
  trainerId: string;
  scheduleSyncEnabled: boolean;
  lastSyncedTimestamp?: string;
}

export interface MicrosoftOneDriveContract {
  rootFolderId: string;
  backupPath: string;
  isEncryptedUpload: boolean;
}

// ----------------------------------------------------------------------------
// 3. Social Communication, Bots & Group Mapping Contracts
// ----------------------------------------------------------------------------

export interface WhatsAppGroupMappingContract {
  mappingId: string;
  nagahGroupId: string;
  nagahGroupNameArabic: string;
  branchId: string;
  externalWhatsAppGroupId: string;
  groupInviteLink?: string;
  botAdminPhoneNumber: string;
  allowAutomatedHomeworkAlerts: boolean;
  allowSessionReminders: boolean;
  status: 'ACTIVE_CONNECTED' | 'DISCONNECTED' | 'PERMISSION_ERROR';
  lastDispatchedMessageTimestamp?: string;
}

export interface MetaMessengerIntegrationContract {
  facebookPageId: string;
  pageAccessTokenConfigured: boolean;
  webhookVerificationToken: string;
  welcomeMessageArabic: string;
  humanHandoffStaffIds: string[];
  isAiBotEnabled: boolean;
}

export interface SmsGatewayIntegrationContract {
  providerName: 'TWILIO' | 'VODAFONE_SMS_GATEWAY' | 'MISR_SMS' | 'GENERIC_HTTP_SMS';
  senderIdArabic: string; // e.g. "NAGAH"
  accountSidOrApiKey: string;
  dailyQuotaLimit: number;
  currentDayDispatchedCount: number;
}

export interface OnlinePaymentGatewayContract {
  gatewayProvider: 'FAWRY' | 'PAYMOB' | 'STRIPE' | 'INSTAPAY_AGGREGATOR' | 'VODAFONE_CASH_MERCHANT';
  merchantId: string;
  currency: string;
  webhookEndpointUrl: string;
  supportedMethods: string[];
}

export interface PushNotificationProviderContract {
  providerName: 'FIREBASE_FCM' | 'WEB_PUSH' | 'APNS';
  serverKeyConfigured: boolean;
  maxBatchSize: number;
}

export interface QrCodeVerificationServiceContract {
  qrSigningAlgorithm: 'HMAC_SHA256' | 'RSA_2048';
  publicVerificationBaseUrl: string; // e.g. "https://verify.nagah.edu.eg/cert/"
  qrImageResolutionPx: number;
}
