// ============================================================================
// Nagah Domain: Comprehensive Domain Events Catalog (70+ Events)
// Official System: Nagah (النجاح للتدريب والاستشارات)
// ============================================================================

export type DomainEventName = 
  // User Profile & Identity
  | 'ProfileUpdated'
  | 'ProfilePhotoChanged'
  | 'ParentLinkedToStudent'
  | 'NotificationPreferenceChanged'

  // Social & Learning Walls
  | 'StudentWallPostCreated'
  | 'TrainerWallPostCreated'
  | 'CommunityPostCreated'
  | 'CommunityPostApproved'
  | 'CommunityCommentCreated'
  
  // Session Lifecycle & Orchestration
  | 'SessionPrepared'
  | 'SessionStarted'
  | 'SessionEndingSoon'
  | 'SessionCeremonyTriggered'
  | 'SessionCompleted'
  
  // Attendance & Verification
  | 'StudentCheckedIn'
  | 'StudentCheckedOut'
  | 'AttentionAlertTriggered'
  
  // Practical Activities, Telemetry & Challenges
  | 'ActivityStarted'
  | 'ActivitySubmitted'
  | 'ActivityCompleted'
  | 'ChallengeStarted'
  | 'ChallengeCompleted'
  | 'ChallengeGenerated'
  
  // Missions, Streaks & Skills
  | 'MissionAssigned'
  | 'MissionStarted'
  | 'MissionCompleted'
  | 'LearningStreakUpdated'
  | 'SkillMastered'
  
  // Homework Lifecycle
  | 'HomeworkAssigned'
  | 'HomeworkSubmitted'
  | 'HomeworkAIReviewed'
  | 'HomeworkTrainerReviewed'
  
  // Interactive Buzzer
  | 'BuzzerRoundStarted'
  | 'BuzzerPressed'
  | 'BuzzerWinnerSelected'
  | 'BuzzerRoundReset'
  
  // Smart Wheel
  | 'WheelSpinStarted'
  | 'WheelResultSelected'
  
  // Gamification, Streaks, Teams & Store
  | 'StudentAwarded'
  | 'PointsAwarded'
  | 'CoinsAwarded'
  | 'BadgeAwarded'
  | 'ComboStarted'
  | 'ComboExtended'
  | 'AchievementUnlocked'
  | 'TeamScoreUpdated'
  | 'ClassEnergyUpdated'
  | 'RewardRedemptionRequested'
  | 'RewardRedemptionDelivered'
  
  // Hardware, Lab & Security
  | 'DeviceConnected'
  | 'DeviceDisconnected'
  | 'DeviceLocked'
  | 'DeviceUnlocked'
  | 'ScreenBroadcastStarted'
  | 'ScreenBroadcastStopped'
  
  // Live Meeting
  | 'MeetingCreated'
  | 'MeetingStarted'
  | 'ParticipantJoined'
  | 'ParticipantLeft'
  | 'MeetingEnded'
  
  // Communication, Bots & Notifications
  | 'MessageSent'
  | 'NotificationCreated'
  | 'NotificationDelivered'
  | 'NotificationFailed'
  | 'ParentNotified'
  | 'BotMessageReceived'
  | 'BotResponseSent'
  | 'BotHandoffRequested'
  | 'BotConversationAuthenticated'
  
  // Student Help Beacon
  | 'HelpRequested'
  | 'HelpAcknowledged'
  | 'HelpResolved'
  
  // Finance, Vault, Scholarships & Receipts
  | 'PaymentDue'
  | 'PaymentCreated'
  | 'PaymentConfirmed'
  | 'DiscountApplied'
  | 'ScholarshipGranted'
  | 'ExemptionGranted'
  | 'FinancialPeriodClosed'
  | 'TrainerPaymentCreated'
  | 'ReceiptGenerated'
  
  // Certificates & Public Verification
  | 'CertificateRequested'
  | 'CertificateIssued'
  | 'CertificateVerified'
  
  // AI Brain, Recommendations & Command Center
  | 'DailyBriefGenerated'
  | 'AIRecommendationCreated'
  | 'AIRecommendationApproved'
  | 'ReportGenerated'
  | 'ReportApproved'
  | 'ReportDelivered'
  | 'ReportExported'
  
  // Voice, AI Assistants & Executable Actions
  | 'VoiceCommandReceived'
  | 'AIActionRequested'
  | 'AIActionApproved'
  | 'AIActionRejected'
  | 'StudentHelpRequested'
  | 'StudentImageExplanationRequested'
  | 'StudentVoiceQuestionAsked'
  | 'StudentReportGenerated'
  | 'TrainerAssistantRequested'
  | 'ManagerAssistantRequested'

  // Lecture Recording Intelligence
  | 'LectureRecordingStarted'
  | 'LectureRecordingStopped'
  | 'TranscriptGenerated'
  | 'LectureSummaryGenerated'

  // Developer Assistant & System Configuration
  | 'DeveloperChangeRequested'
  | 'DeveloperChangePreviewed'
  | 'DeveloperChangeApproved'
  | 'DeveloperChangeApplied'
  | 'DeveloperChangeRolledBack'

  // View Preferences & Natural Language UI Customization
  | 'ViewPreferenceChanged'
  | 'ViewPreferencePinned'
  | 'SortPreferenceChanged'

  // Notifications, Sync & External Integrations
  | 'NotificationScheduled'
  | 'CalendarSyncRequested'
  | 'CalendarSynced'
  | 'ExternalIntegrationConnected'
  | 'ExternalIntegrationSyncFailed'

  // Backup, Disaster Recovery & Vault Extended
  | 'BackupStarted'
  | 'BackupCompleted'
  | 'BackupFailed'
  | 'FinancialPeriodReopened'
  | 'TrainerScheduleConflictDetected'
  | 'CertificateDownloaded'
  | 'CertificateShared'
  
  // Global Navigation
  | 'GlobalSearchPerformed';

export interface BaseDomainEvent<T = Record<string, unknown>> {
  eventId: string;
  eventName: DomainEventName;
  aggregateId: string;
  aggregateType: 
    | 'USER_PROFILE'
    | 'SESSION' 
    | 'STUDENT' 
    | 'PARENT'
    | 'TRAINER'
    | 'DEVELOPER_PROPOSAL'
    | 'AI_COMMAND'
    | 'VOICE_INTERACTION'
    | 'LECTURE_RECORDING'
    | 'VIEW_PREFERENCE'
    | 'SYNC_JOB'
    | 'BACKUP'
    | 'DEVICE' 
    | 'ACTIVITY' 
    | 'CHALLENGE'
    | 'MISSION'
    | 'SKILL'
    | 'HOMEWORK'
    | 'COURSE'
    | 'BUZZER'
    | 'WHEEL'
    | 'MEETING'
    | 'CHAT'
    | 'NOTIFICATION'
    | 'HELP_REQUEST'
    | 'TEAM'
    | 'PAYMENT'
    | 'FINANCIAL_PERIOD'
    | 'RECEIPT'
    | 'CERTIFICATE'
    | 'REPORT'
    | 'COMMUNITY_POST'
    | 'BOT_INTERACTION'
    | 'REWARD_REDEMPTION'
    | 'GLOBAL_SEARCH';
  occurredAt: string;
  version: number;
  payload: T;
  triggeredByUserId?: string;
}

// ----------------------------------------------------------------------------
// Specific Event Payload Types
// ----------------------------------------------------------------------------

export type ProfileUpdatedEvent = BaseDomainEvent<{
  userId: string;
  updatedFields: string[];
}>;

export type ProfilePhotoChangedEvent = BaseDomainEvent<{
  userId: string;
  newAvatarUrl: string;
}>;

export type ParentLinkedToStudentEvent = BaseDomainEvent<{
  parentId: string;
  studentId: string;
  relationshipType: string;
}>;

export type NotificationPreferenceChangedEvent = BaseDomainEvent<{
  userId: string;
  channel: string;
  enabled: boolean;
}>;

export type StudentWallPostCreatedEvent = BaseDomainEvent<{
  postId: string;
  studentId: string;
  titleArabic: string;
}>;

export type TrainerWallPostCreatedEvent = BaseDomainEvent<{
  postId: string;
  trainerId: string;
  titleArabic: string;
}>;

export type SessionPreparedEvent = BaseDomainEvent<{
  sessionId: string;
  courseId: string;
  groupId: string;
  trainerId: string;
  plannedActivitiesCount: number;
}>;

export type SessionStartedEvent = BaseDomainEvent<{
  sessionId: string;
  groupId: string;
  trainerId: string;
  courseTitleArabic: string;
  roomName: string;
}>;

export type StudentCheckedInEvent = BaseDomainEvent<{
  sessionId: string;
  studentId: string;
  studentPermanentCode: string;
  studentNameArabic: string;
  deviceId?: string;
  checkInMethod: 'KIOSK_PIN' | 'QR_CODE' | 'TRAINER_OVERRIDE';
  timestamp: string;
}>;

export type StudentCheckedOutEvent = BaseDomainEvent<{
  sessionId: string;
  studentId: string;
  durationMinutes: number;
  timestamp: string;
}>;

export type BuzzerRoundStartedEvent = BaseDomainEvent<{
  sessionId: string;
  roundId: string;
  roundNumber: number;
  triggerKey: string;
  maxWinners: number;
  startedAtTimestampMs: number;
}>;

export type BuzzerPressedEvent = BaseDomainEvent<{
  sessionId: string;
  roundId: string;
  studentId: string;
  deviceId: string;
  deviceNumber: number;
  serverReceivedTimestampMs: number;
  pressLatencyMs: number;
  rank: number;
}>;

export type BuzzerWinnerSelectedEvent = BaseDomainEvent<{
  sessionId: string;
  roundId: string;
  winnerStudentId: string;
  winnerStudentNameArabic: string;
  awardedPoints: number;
  isCorrectAnswer: boolean;
}>;

export type BuzzerRoundResetEvent = BaseDomainEvent<{
  sessionId: string;
  roundId: string;
  resetByTrainerId: string;
}>;

export type WheelSpinStartedEvent = BaseDomainEvent<{
  sessionId: string;
  wheelId: string;
  mode: string;
  spunByTrainerId: string;
}>;

export type WheelResultSelectedEvent = BaseDomainEvent<{
  sessionId: string;
  wheelId: string;
  selectedEntryId: string;
  selectedLabelArabic: string;
  associatedStudentId?: string;
  associatedTeamId?: string;
  awardedPoints: number;
}>;

export type HomeworkAssignedEvent = BaseDomainEvent<{
  homeworkId: string;
  sessionId: string;
  courseId: string;
  titleArabic: string;
  deadlineTimestamp: string;
}>;

export type HomeworkSubmittedEvent = BaseDomainEvent<{
  submissionId: string;
  homeworkId: string;
  studentId: string;
  isFirstFinisher: boolean;
  submissionRank: number;
}>;

export type HomeworkAIReviewedEvent = BaseDomainEvent<{
  submissionId: string;
  homeworkId: string;
  studentId: string;
  suggestedScore: number;
}>;

export type HomeworkTrainerReviewedEvent = BaseDomainEvent<{
  submissionId: string;
  homeworkId: string;
  studentId: string;
  authoritativeScore: number;
  trainerId: string;
}>;

export type PaymentDueEvent = BaseDomainEvent<{
  installmentId: string;
  studentId: string;
  amountDue: number;
  dueDate: string;
}>;

export type PaymentCreatedEvent = BaseDomainEvent<{
  paymentId: string;
  studentId: string;
  amountDue: number;
  installmentNumber: number;
}>;

export type PaymentConfirmedEvent = BaseDomainEvent<{
  paymentId: string;
  receiptId: string;
  studentId: string;
  amountPaid: number;
  paymentMethod: string;
}>;

export type DiscountAppliedEvent = BaseDomainEvent<{
  discountId: string;
  studentId: string;
  category: string;
  discountAmount: number;
  authorizedByUserId: string;
}>;

export type ScholarshipGrantedEvent = BaseDomainEvent<{
  scholarshipId: string;
  studentId: string;
  scholarshipTitleArabic: string;
  percentageOrAmount: number;
  authorizedByUserId: string;
}>;

export type ExemptionGrantedEvent = BaseDomainEvent<{
  exemptionId: string;
  studentId: string;
  reasonArabic: string;
  isFullExemption: boolean;
  authorizedByUserId: string;
}>;

export type FinancialPeriodClosedEvent = BaseDomainEvent<{
  settlementId: string;
  branchId: string;
  periodLabel: string;
  closingTreasuryBalance: number;
  authorizedManagerUserId: string;
}>;

export type TrainerPaymentCreatedEvent = BaseDomainEvent<{
  transactionId: string;
  trainerId: string;
  amount: number;
  paymentType: string;
}>;

export type ReceiptGeneratedEvent = BaseDomainEvent<{
  receiptId: string;
  receiptNumber: string;
  studentId: string;
  amountPaid: number;
  pdfUrl: string;
}>;

export type CertificateRequestedEvent = BaseDomainEvent<{
  requestId: string;
  studentId: string;
  courseId: string;
  category: string;
}>;

export type CertificateIssuedEvent = BaseDomainEvent<{
  certificateId: string;
  serialNumber: string;
  studentId: string;
  courseId: string;
  category: string;
}>;

export type CertificateVerifiedEvent = BaseDomainEvent<{
  serialNumber: string;
  verificationCode: string;
  isAuthentic: boolean;
  verifiedAt: string;
}>;

export type MeetingCreatedEvent = BaseDomainEvent<{
  meetingId: string;
  nagahSessionId: string;
  googleMeetUri: string;
}>;

export type MeetingStartedEvent = BaseDomainEvent<{
  meetingId: string;
  meetingCode: string;
  nagahSessionId?: string;
  hostUserId: string;
}>;

export type ParticipantJoinedEvent = BaseDomainEvent<{
  meetingId: string;
  userId: string;
  userRole: string;
  portalSource: string;
}>;

export type ParticipantLeftEvent = BaseDomainEvent<{
  meetingId: string;
  userId: string;
  durationSeconds: number;
}>;

export type MeetingEndedEvent = BaseDomainEvent<{
  meetingId: string;
  totalAttendees: number;
  duration: number;
}>;

export type MessageSentEvent = BaseDomainEvent<{
  messageId: string;
  scope: string;
  senderUserId: string;
  senderRole: string;
  sessionId?: string;
  hasAttachment: boolean;
}>;

export type NotificationCreatedEvent = BaseDomainEvent<{
  notificationId: string;
  recipientUserId: string;
  channel: string;
  titleArabic: string;
}>;

export type HelpRequestedEvent = BaseDomainEvent<{
  requestId: string;
  sessionId: string;
  studentId: string;
  studentNameArabic: string;
  deviceId: string;
  deviceNumber: number;
  activityTitleArabic?: string;
}>;

export type HelpAcknowledgedEvent = BaseDomainEvent<{
  requestId: string;
  trainerId: string;
  acknowledgedAtTimestamp: string;
  responseLatencySeconds: number;
}>;

export type HelpResolvedEvent = BaseDomainEvent<{
  requestId: string;
  trainerId: string;
  resolvedAtTimestamp: string;
  totalDurationSeconds: number;
  resolutionSummaryArabic?: string;
}>;

export type MissionAssignedEvent = BaseDomainEvent<{
  missionId: string;
  studentId: string;
  scope: string;
  titleArabic: string;
}>;

export type MissionStartedEvent = BaseDomainEvent<{
  missionId: string;
  studentId: string;
}>;

export type MissionCompletedEvent = BaseDomainEvent<{
  missionId: string;
  studentId: string;
  rewardPoints: number;
  rewardCoins: number;
}>;

export type LearningStreakUpdatedEvent = BaseDomainEvent<{
  studentId: string;
  streakType: 'ATTENDANCE' | 'HOMEWORK' | 'LEARNING' | 'CHALLENGE';
  currentCount: number;
}>;

export type SkillMasteredEvent = BaseDomainEvent<{
  studentId: string;
  skillId: string;
  skillNameArabic: string;
  rewardPoints: number;
}>;

export type ComboStartedEvent = BaseDomainEvent<{
  sessionId: string;
  studentId: string;
  streakCount: number;
}>;

export type ComboExtendedEvent = BaseDomainEvent<{
  sessionId: string;
  studentId: string;
  streakCount: number;
  newMultiplier: number;
  unlockedBadgeCode?: string;
}>;

export type TeamScoreUpdatedEvent = BaseDomainEvent<{
  sessionId: string;
  teamId: string;
  teamNameArabic: string;
  pointsDelta: number;
  newTotalTeamPoints: number;
  reasonArabic: string;
}>;

export type ClassEnergyUpdatedEvent = BaseDomainEvent<{
  sessionId: string;
  newEnergyScore: number;
  newEnergyLevel: string;
  attendanceContribution: number;
  participationContribution: number;
}>;

export type SessionCeremonyTriggeredEvent = BaseDomainEvent<{
  sessionId: string;
  topRankedStudents: Array<{
    studentId: string;
    studentName: string;
    points: number;
    rank: number;
  }>;
  totalPointsAwarded: number;
}>;

export type SessionEndingSoonEvent = BaseDomainEvent<{
  sessionId: string;
  remainingMinutes: number;
}>;

export type SessionCompletedEvent = BaseDomainEvent<{
  sessionId: string;
  attendanceCount: number;
  totalPointsDistributed: number;
}>;

export type DailyBriefGeneratedEvent = BaseDomainEvent<{
  briefId: string;
  targetRole: 'MANAGER' | 'TRAINER' | 'PARENT';
  targetUserId: string;
  date: string;
}>;

export type AIRecommendationCreatedEvent = BaseDomainEvent<{
  recommendationId: string;
  studentId: string;
  category: string;
  isApproved: boolean;
}>;

export type AIRecommendationApprovedEvent = BaseDomainEvent<{
  recommendationId: string;
  studentId: string;
  approvedByTrainerId: string;
}>;

export type ReportGeneratedEvent = BaseDomainEvent<{
  reportId: string;
  studentId: string;
  sessionId?: string;
  scope: string;
}>;

export type ReportApprovedEvent = BaseDomainEvent<{
  reportId: string;
  studentId: string;
  approvedByTrainerId: string;
}>;

export type ReportDeliveredEvent = BaseDomainEvent<{
  reportId: string;
  recipientParentId: string;
  channel: string;
}>;

export type CommunityPostCreatedEvent = BaseDomainEvent<{
  postId: string;
  authorUserId: string;
  postType: string;
  titleArabic: string;
}>;

export type CommunityPostApprovedEvent = BaseDomainEvent<{
  postId: string;
  moderatorUserId: string;
}>;

export type BotMessageReceivedEvent = BaseDomainEvent<{
  platformMessageId: string;
  channel: string;
  senderExternalId: string;
}>;

export type BotResponseSentEvent = BaseDomainEvent<{
  channel: string;
  recipientExternalId: string;
  matchedIntent: string;
}>;

export type BotHandoffRequestedEvent = BaseDomainEvent<{
  channel: string;
  senderExternalId: string;
  reasonArabic: string;
  assignedStaffId?: string;
}>;

export type BotConversationAuthenticatedEvent = BaseDomainEvent<{
  channel: string;
  senderExternalId: string;
  authenticatedUserId: string;
  userRole: string;
}>;

export type GlobalSearchPerformedEvent = BaseDomainEvent<{
  searchQuery: string;
  userId: string;
  resultsCount: number;
}>;

// ----------------------------------------------------------------------------
// Voice, AI Assistants & Executable Actions Payloads
// ----------------------------------------------------------------------------

export type VoiceCommandReceivedEvent = BaseDomainEvent<{
  interactionId: string;
  userId: string;
  transcriptArabic: string;
  detectedIntent: string;
  isActionRequest: boolean;
}>;

export type AIActionRequestedEvent = BaseDomainEvent<{
  commandId: string;
  initiatorUserId: string;
  actionName: string;
  targetDomain: string;
  isHighRiskAction: boolean;
}>;

export type AIActionApprovedEvent = BaseDomainEvent<{
  commandId: string;
  approvedByUserId: string;
  actionName: string;
}>;

export type AIActionRejectedEvent = BaseDomainEvent<{
  commandId: string;
  rejectedByUserId: string;
  reasonArabic: string;
}>;

export type StudentImageExplanationRequestedEvent = BaseDomainEvent<{
  queryId: string;
  studentId: string;
  imageUrl: string;
  preferredStyle: string;
}>;

export type StudentVoiceQuestionAskedEvent = BaseDomainEvent<{
  queryId: string;
  studentId: string;
  audioUrl: string;
  transcriptArabic: string;
}>;

export type StudentReportGeneratedEvent = BaseDomainEvent<{
  reportId: string;
  studentId: string;
  scope: string;
  dimensionsScoreAverage: number;
}>;

export type TrainerAssistantRequestedEvent = BaseDomainEvent<{
  taskId: string;
  trainerUserId: string;
  taskType: string;
}>;

export type ManagerAssistantRequestedEvent = BaseDomainEvent<{
  queryId: string;
  managerUserId: string;
  topicCategory: string;
}>;

// ----------------------------------------------------------------------------
// Lecture Recording Intelligence Payloads
// ----------------------------------------------------------------------------

export type LectureRecordingStartedEvent = BaseDomainEvent<{
  recordingId: string;
  sessionId: string;
  trainerId: string;
}>;

export type LectureRecordingStoppedEvent = BaseDomainEvent<{
  recordingId: string;
  sessionId: string;
  durationSeconds: number;
}>;

export type TranscriptGeneratedEvent = BaseDomainEvent<{
  recordingId: string;
  wordCount: number;
  speakerSegmentsCount: number;
}>;

export type LectureSummaryGeneratedEvent = BaseDomainEvent<{
  recordingId: string;
  sessionId: string;
  keyConceptsCount: number;
  homeworkSuggestionsCount: number;
}>;

// ----------------------------------------------------------------------------
// Developer Assistant Payloads
// ----------------------------------------------------------------------------

export type DeveloperChangeRequestedEvent = BaseDomainEvent<{
  proposalId: string;
  developerUserId: string;
  userRequestPrompt: string;
  affectedModulesCount: number;
}>;

export type DeveloperChangePreviewedEvent = BaseDomainEvent<{
  proposalId: string;
  diffBlocksCount: number;
  isSafeToApply: boolean;
}>;

export type DeveloperChangeApprovedEvent = BaseDomainEvent<{
  proposalId: string;
  authorizedUserId: string;
}>;

export type DeveloperChangeAppliedEvent = BaseDomainEvent<{
  proposalId: string;
  appliedByUserId: string;
  rollbackSnapshotId?: string;
}>;

export type DeveloperChangeRolledBackEvent = BaseDomainEvent<{
  proposalId: string;
  rollbackSnapshotId: string;
  rolledBackByUserId: string;
}>;

// ----------------------------------------------------------------------------
// View Preferences Payloads
// ----------------------------------------------------------------------------

export type ViewPreferenceChangedEvent = BaseDomainEvent<{
  configId: string;
  userId: string;
  componentTarget: string;
  sortField: string;
  sortDirection: string;
}>;

export type ViewPreferencePinnedEvent = BaseDomainEvent<{
  configId: string;
  userId: string;
  componentTarget: string;
}>;

export type SortPreferenceChangedEvent = BaseDomainEvent<{
  userId: string;
  componentTarget: string;
  sortField: string;
}>;

// ----------------------------------------------------------------------------
// Notifications, Sync & Backup Payloads
// ----------------------------------------------------------------------------

export type NotificationScheduledEvent = BaseDomainEvent<{
  notificationId: string;
  scheduledDeliveryTimestamp: string;
  recipientUserId: string;
  channel: string;
}>;

export type CalendarSyncRequestedEvent = BaseDomainEvent<{
  trainerId: string;
  provider: 'GOOGLE_CALENDAR' | 'OUTLOOK_CALENDAR';
}>;

export type CalendarSyncedEvent = BaseDomainEvent<{
  trainerId: string;
  syncedSlotsCount: number;
  provider: string;
}>;

export type ExternalIntegrationConnectedEvent = BaseDomainEvent<{
  providerName: string;
  connectedByUserId: string;
}>;

export type ExternalIntegrationSyncFailedEvent = BaseDomainEvent<{
  providerName: string;
  errorCode: string;
  errorMessageArabic: string;
}>;

export type BackupStartedEvent = BaseDomainEvent<{
  backupId: string;
  backupType: string;
  backupScope: string;
}>;

export type BackupCompletedEvent = BaseDomainEvent<{
  backupId: string;
  fileSizeBytes: number;
  sha256Checksum: string;
}>;

export type BackupFailedEvent = BaseDomainEvent<{
  backupId: string;
  errorMessageArabic: string;
}>;

export type FinancialPeriodReopenedEvent = BaseDomainEvent<{
  settlementId: string;
  reopenedByDirectorUserId: string;
  reasonArabic: string;
}>;

export type TrainerScheduleConflictDetectedEvent = BaseDomainEvent<{
  conflictId: string;
  trainerId: string;
  conflictType: string;
  severity: 'WARNING' | 'BLOCKING_ERROR';
}>;

export type ReportExportedEvent = BaseDomainEvent<{
  reportId: string;
  format: string;
  exportedByUserId: string;
}>;

export type CertificateDownloadedEvent = BaseDomainEvent<{
  certificateId: string;
  studentId: string;
  format: 'PDF' | 'IMAGE';
}>;

export type CertificateSharedEvent = BaseDomainEvent<{
  certificateId: string;
  sharePlatform: 'WHATSAPP' | 'FACEBOOK' | 'DIRECT_LINK';
}>;

