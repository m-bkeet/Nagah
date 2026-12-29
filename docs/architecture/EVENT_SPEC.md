# Nagah Master Domain Events & State Machine Specifications v3

---

## 1. Domain Event Architecture Overview

All business state transitions in Nagah produce strongly-typed Domain Events dispatched onto the decoupled Domain Event Bus.

```
                           [ Event Producers ]
  (Profiles, Sessions, Kiosk, Buzzer, Wheel, Radar, Homework, Vault, Finance, Certificates, Bots)
                                   │
                                   ▼
                       [ Nagah Domain Event Bus ]
                                   │
  ┌──────────────────┬─────────────┼─────────────┬─────────────────┬────────────────┬──────────────┐
  ▼                  ▼             ▼             ▼                 ▼                ▼              ▼
[ Gamification ] [ Notifications ] [ Radar ]  [ Audit Logger ]  [ Lab Gateway ] [ AI Brain ] [ Secret Vault ]
 (Points ledger)  (Push, WA, Email)(Matrix)   (Immutable trail) (LAN Sync)      (Insights)   (Settlements)
```

---

## 2. Complete Domain Events Catalog (70+ Domain Events)

| Event Name | Aggregate | Trigger Context | Primary Payload Fields | Subscribers |
| :--- | :--- | :--- | :--- | :--- |
| `ProfileUpdated` | USER_PROFILE | User updates display name or bio | `userId, updatedFields` | Identity SOT, Audit Logger |
| `ProfilePhotoChanged` | USER_PROFILE | User uploads or crops avatar | `userId, newAvatarUrl` | User Wall, Community |
| `ParentLinkedToStudent` | PARENT | Parent account connected to child | `parentId, studentId, relationship` | Family Dashboard, Permissions |
| `NotificationPreferenceChanged`| USER_PROFILE | User toggles notification channel | `userId, channel, enabled` | Notification Router |
| `StudentWallPostCreated`| STUDENT | Student creates post on learning wall | `postId, studentId, titleArabic` | Moderation Queue, Wall |
| `TrainerWallPostCreated`| TRAINER | Trainer publishes educational resource | `postId, trainerId, titleArabic` | Trainer Wall, Feed |
| `SessionPrepared` | SESSION | Trainer schedules/prepares session agenda | `sessionId, courseId, groupId, trainerId` | Scheduler, Kiosk |
| `SessionStarted` | SESSION | Trainer clicks start in Live Studio | `sessionId, groupId, startTime, roomName` | Notifications, Lab Gateway |
| `StudentCheckedIn` | STUDENT | Student logs in on Kiosk or QR scanned | `sessionId, studentId, permanentCode, method` | Attendance, Gamification, Parent Alert |
| `StudentCheckedOut` | STUDENT | Student departs or session completes | `sessionId, studentId, durationMinutes` | Attendance SOT, Parent Alert |
| `AttentionAlertTriggered` | DEVICE | Idle threshold or repeated error detected | `studentId, deviceId, idleSeconds, reason` | Radar, Attention Engine |
| `ActivityStarted` | ACTIVITY | Practical activity or code challenge initiated | `activityId, sessionId, durationSeconds` | Lab Agents, Studio Timer |
| `ActivitySubmitted` | ACTIVITY | Student submits practical exercise solution | `activityId, studentId, isFirstFinisher, score` | Radar, First Finisher Engine |
| `ActivityCompleted` | ACTIVITY | Trainer closes practical activity | `activityId, totalSubmissions, averageScore` | Learning Profile |
| `ChallengeGenerated` | CHALLENGE | AI Co-Trainer generates adaptive challenge | `challengeId, lessonId, difficulty, format` | Curriculum Manager |
| `ChallengeStarted` | CHALLENGE | Live group challenge starts | `challengeId, groupId, timeLimitSeconds` | Studio Overlay, Lab Agents |
| `ChallengeCompleted` | CHALLENGE | Challenge timer expires and ranks finalized | `challengeId, topScorers, teamRankings` | Points Ledger, Class Energy |
| `MissionAssigned` | MISSION | Trainer or System assigns mission to student | `missionId, studentId, scope, title` | Student Smart Home |
| `MissionStarted` | MISSION | Student activates daily/weekly mission | `missionId, studentId, deadline` | Student Wall |
| `MissionCompleted` | MISSION | Student finishes mission steps | `missionId, studentId, awardedPoints, coins` | Achievement Passport, Store |
| `LearningStreakUpdated` | STUDENT | Streak counter extended or milestone reached | `studentId, streakType, currentCount` | Passport, Parent Alert |
| `SkillMastered` | SKILL | Student masters a skill tree node | `studentId, skillId, skillNameArabic` | Skill Tree, Points Ledger |
| `HomeworkAssigned` | HOMEWORK | Trainer assigns homework assignment | `homeworkId, sessionId, courseId, deadline` | Student Wall, Parent Hub |
| `HomeworkSubmitted` | HOMEWORK | Student uploads homework solution | `submissionId, homeworkId, studentId, rank` | AI Reviewer, Radar |
| `HomeworkAIReviewed` | HOMEWORK | AI analyzes errors and drafts preliminary score | `submissionId, homeworkId, suggestedScore` | Trainer Review Queue |
| `HomeworkTrainerReviewed`| HOMEWORK | Trainer validates or overrides final score | `submissionId, homeworkId, authoritativeScore`| Points Ledger, Parent Alert |
| `BuzzerRoundStarted` | BUZZER | Trainer starts fast buzzer competition | `sessionId, roundId, triggerKey, maxWinners` | Lab Agents, Sound FX |
| `BuzzerPressed` | BUZZER | Student presses key/mouse on PC | `sessionId, roundId, studentId, serverTimestamp` | Trainer Live Board, Sound FX |
| `BuzzerWinnerSelected` | BUZZER | Trainer confirms answer correctness | `sessionId, roundId, winnerStudentId, points` | Gamification, Class Energy |
| `BuzzerRoundReset` | BUZZER | Trainer clears round for re-press | `sessionId, roundId, resetByTrainerId` | Lab Agents |
| `WheelSpinStarted` | WHEEL | Trainer spins Smart Wheel | `sessionId, wheelId, mode, spunByTrainerId` | Live Canvas, Audio FX |
| `WheelResultSelected` | WHEEL | Wheel stops on chosen slice | `sessionId, wheelId, selectedEntryId, points` | Gamification, Live Overlay |
| `StudentAwarded` | STUDENT | Direct points or star addition | `studentId, pointsDelta, reason` | Points Ledger, Kiosk |
| `PointsAwarded` | STUDENT | Points added to ledger | `studentId, pointsDelta, sourceCategory` | Leaderboard |
| `CoinsAwarded` | STUDENT | Reward coins added for store/passport | `studentId, coinsDelta, reason` | Achievement Passport, Store |
| `BadgeAwarded` | STUDENT | Digital badge unlocked | `studentId, badgeCode, rarity` | Passport, Wall, Parent Alert |
| `ComboStarted` | STUDENT | 3 consecutive correct answers reached | `sessionId, studentId, streakCount` | Student PC Glow, Audio FX |
| `ComboExtended` | STUDENT | 5x or 10x multiplier milestone reached | `sessionId, studentId, streakCount, multiplier` | Live Ticker, Badge Engine |
| `AchievementUnlocked` | STUDENT | Special milestone reached | `studentId, achievementCode, bonusPoints` | Passport, Honor Board |
| `TeamScoreUpdated` | TEAM | Points awarded in team battle | `sessionId, teamId, pointsDelta, newTotal` | Team Leaderboard |
| `ClassEnergyUpdated` | SESSION | Aggregate classroom engagement changes | `sessionId, newEnergyScore, newLevel` | Energy Gauge, Fever Mode |
| `RewardRedemptionRequested`| REWARD | Student redeems coins for item | `redemptionId, studentId, itemId, coins` | Reward Store Queue |
| `RewardRedemptionDelivered`| REWARD | Trainer fulfills digital/physical reward | `redemptionId, studentId, deliveredBy` | Passport, Audit Trail |
| `DeviceConnected` | DEVICE | Lab Agent connects to Local Gateway | `deviceId, deviceNumber, ipAddress, mac` | Teacher Radar |
| `DeviceDisconnected` | DEVICE | Lab Agent loses heartbeat | `deviceId, lastSeenTimestamp` | Teacher Radar Alert |
| `DeviceLocked` | DEVICE | Kiosk lock screen engaged | `deviceId, lockMessage, allowEmergency` | Windows Agent |
| `DeviceUnlocked` | DEVICE | Device unlocked for free usage | `deviceId, unlockedByUserId` | Windows Agent |
| `ScreenBroadcastStarted`| DEVICE | Trainer broadcasts screen to workstations | `trainerId, targetDevices, streamUrl` | WebRTC Stream |
| `ScreenBroadcastStopped`| DEVICE | Trainer stops screen broadcast | `trainerId` | WebRTC Stream |
| `MeetingCreated` | MEETING | Google Meet session linked to Nagah | `meetingId, nagahSessionId, googleMeetUri` | Portals |
| `MeetingStarted` | MEETING | Live video meeting host connects | `meetingId, meetingCode, hostUserId` | Waiting Room |
| `ParticipantJoined` | MEETING | User enters meeting room | `meetingId, userId, role, portalSource` | Attendance Sync |
| `ParticipantLeft` | MEETING | User disconnects from meeting | `meetingId, userId, durationSeconds` | Attendance Sync |
| `MeetingEnded` | MEETING | Host closes meeting room | `meetingId, totalAttendees, duration` | Session SOT |
| `MessageSent` | CHAT | Audited message sent in Communication Hub | `messageId, scope, senderId, sessionId` | Chat Hub, Moderation |
| `NotificationCreated` | NOTIFICATION | System generates notification intent | `notificationId, recipientId, channel, title` | Channel Adapters |
| `NotificationDelivered`| NOTIFICATION | Adapter confirms successful dispatch | `notificationId, deliveryTimestamp` | Dispatch Log |
| `NotificationFailed` | NOTIFICATION | Adapter returns delivery error | `notificationId, errorCode, retryCount` | Retry Queue |
| `ParentNotified` | NOTIFICATION | Specific parent alert dispatched | `parentId, studentId, notificationType` | Parent Hub |
| `BotMessageReceived` | BOT_INTERACTION| Inbound message from Facebook or WhatsApp | `platformMessageId, channel, senderExternalId`| Bot Intent Engine |
| `BotResponseSent` | BOT_INTERACTION| Outbound authorized bot answer | `channel, recipientExternalId, matchedIntent` | Meta API / WhatsApp |
| `BotHandoffRequested`| BOT_INTERACTION| AI bot transfers chat to human staff | `channel, senderExternalId, reasonArabic` | Staff Inbox |
| `BotConversationAuthenticated`| BOT_INTERACTION| User verifies phone for secure lookup | `channel, senderExternalId, userId, role` | Session Security Context |
| `HelpRequested` | HELP_REQUEST | Student presses SOS Help Beacon | `requestId, sessionId, studentId, deviceId` | Teacher Radar (Red Alert) |
| `HelpAcknowledged` | HELP_REQUEST | Trainer accepts help request | `requestId, trainerId, responseLatency` | Student PC Toast |
| `HelpResolved` | HELP_REQUEST | Trainer completes assistance | `requestId, trainerId, resolutionDuration` | Radar, Learning Profile |
| `PaymentDue` | PAYMENT | Installment payment date arrives | `installmentId, studentId, amountDue` | Parent Alert, Financial Timeline |
| `PaymentCreated` | PAYMENT | Installment invoice generated | `paymentId, studentId, amountDue, dueDate` | Financial Timeline, Parent Hub |
| `PaymentConfirmed` | PAYMENT | Treasury or online gateway confirms payment | `paymentId, receiptId, amountPaid, method` | Financial SOT |
| `DiscountApplied` | PAYMENT | Sibling/promotional discount calculated | `discountId, studentId, category, amount` | Financial SOT, Audit Log |
| `ScholarshipGranted` | PAYMENT | Scholarship approved for student | `scholarshipId, studentId, title, amount` | Financial SOT, Audit Log |
| `ExemptionGranted` | PAYMENT | Family/owner exemption authorized | `exemptionId, studentId, reason, isFull` | Manager Secret Vault |
| `FinancialPeriodClosed`| FINANCIAL_PERIOD| Manager closes settlement period | `settlementId, branchId, closingBalance` | Manager Secret Vault |
| `TrainerPaymentCreated`| PAYMENT | Trainer compensation payout issued | `transactionId, trainerId, amount, type` | Trainer Accounting |
| `ReceiptGenerated` | RECEIPT | Official PDF/image receipt created | `receiptId, receiptNumber, studentId, pdfUrl` | Parent Hub, WhatsApp Adapter |
| `CertificateRequested`| CERTIFICATE | Appreciation or completion cert requested | `requestId, studentId, courseId, category` | Certificate Queue |
| `CertificateIssued` | CERTIFICATE | Official certificate generated with QR code | `certificateId, serialNumber, studentId` | Certificate SOT, Parent Hub |
| `CertificateVerified` | CERTIFICATE | Public QR verification lookup executed | `serialNumber, verificationCode, isAuthentic` | Audit Trail |
| `DailyBriefGenerated` | REPORT | AI compiles daily brief for manager/trainer | `briefId, targetRole, targetUserId, date` | Command Center |
| `AIRecommendationCreated`| REPORT | AI suggests personalized remedial task | `recommendationId, studentId, category` | Co-Trainer Queue |
| `AIRecommendationApproved`| REPORT | Trainer endorses AI recommendation | `recommendationId, studentId, trainerId` | Student Mission Engine |
| `SessionEndingSoon` | SESSION | 5-minute and 1-minute countdowns hit | `sessionId, remainingMinutes` | Studio Alert, Warning Bell |
| `SessionCeremonyTriggered`| SESSION| Closing ceremony with fireworks triggered | `sessionId, topRankedStudents, totalPoints`| Confetti Engine, Audio FX |
| `SessionCompleted` | SESSION | Final grades saved and session archived | `sessionId, attendanceCount, auditHash` | PostgreSQL Cloud SOT |
| `ReportGenerated` | REPORT | AI draft session/monthly report created | `reportId, studentId, sessionId, dimensions`| Trainer Approval Queue |
| `ReportApproved` | REPORT | Trainer confirms and authorizes report | `reportId, studentId, approvedByTrainerId` | Parent Delivery Adapter |
| `ReportDelivered` | REPORT | Report delivered to parent portal/WhatsApp | `reportId, recipientParentId, channel` | Notification Ledger |
| `CommunityPostCreated`| COMMUNITY_POST| User shares project or achievement | `postId, authorUserId, postType, title` | Moderation Queue |
| `CommunityPostApproved`| COMMUNITY_POST| Moderator approves post for feed | `postId, moderatorUserId` | Community Feed |
| `CommunityCommentCreated`| COMMUNITY_POST| User comments on approved post | `commentId, postId, authorUserId` | Community Feed, Moderation |
| `GlobalSearchPerformed`| GLOBAL_SEARCH | User searches across center entities | `searchQuery, userId, resultsCount` | Search Audit Log |
| `VoiceCommandReceived` | VOICE_INTERACTION | User issues voice command/question | `interactionId, userId, transcriptArabic, detectedIntent` | Speech-To-Intent Engine, Voice Router |
| `AIActionRequested` | AI_COMMAND | User requests executable AI action | `commandId, initiatorUserId, actionName, targetDomain` | Security Gate, Approval Matrix |
| `AIActionApproved` | AI_COMMAND | Manager/Trainer authorizes AI execution | `commandId, approvedByUserId, actionName` | Command Executor, Audit Trail |
| `AIActionRejected` | AI_COMMAND | Action denied due to policy or risk | `commandId, rejectedByUserId, reasonArabic` | Initiator Alert, Audit Trail |
| `StudentHelpRequested` | HELP_REQUEST | Student asks AI "ساعدني" / "مش فاهم" | `queryId, studentId, preferredStyle, isRetry` | Student AI Assistant, Adaptive Tutor |
| `StudentImageExplanationRequested` | STUDENT | Student uploads picture/screenshot of problem | `queryId, studentId, imageUrl, preferredStyle` | AI Vision & OCR Engine |
| `StudentVoiceQuestionAsked` | STUDENT | Student asks voice question to assistant | `queryId, studentId, audioUrl, transcriptArabic` | Voice Question Router |
| `StudentReportGenerated` | REPORT | AI compiles student academic growth report | `reportId, studentId, scope, dimensionsAverage` | Trainer Review, Parent Hub |
| `TrainerAssistantRequested` | TRAINER | Trainer asks AI for lesson plan/questions | `taskId, trainerUserId, taskType` | AI Co-Trainer Engine |
| `ManagerAssistantRequested` | USER_PROFILE | Manager requests AI financial/branch brief | `queryId, managerUserId, topicCategory` | Executive AI Assistant |
| `LectureRecordingStarted` | LECTURE_RECORDING | Live session audio capture begins | `recordingId, sessionId, trainerId` | Live Audio Pipeline |
| `LectureRecordingStopped` | LECTURE_RECORDING | Audio recording session ends | `recordingId, sessionId, durationSeconds` | Speech-To-Text Worker |
| `TranscriptGenerated` | LECTURE_RECORDING | Diarized Arabic transcript generated | `recordingId, wordCount, speakerSegmentsCount` | AI Summarizer |
| `LectureSummaryGenerated` | LECTURE_RECORDING | Multi-audience summaries prepared | `recordingId, sessionId, keyConceptsCount` | Trainer Approval, Portal Feeds |
| `DeveloperChangeRequested` | DEVELOPER_PROPOSAL | Developer initiates change request | `proposalId, developerUserId, userRequestPrompt` | Architecture Doctor |
| `DeveloperChangePreviewed` | DEVELOPER_PROPOSAL | Diff block preview and validation completed | `proposalId, diffBlocksCount, isSafeToApply` | Developer Sandbox Portal |
| `DeveloperChangeApproved` | DEVELOPER_PROPOSAL | Authorized lead approves change | `proposalId, authorizedUserId` | Deployment Pipeline |
| `DeveloperChangeApplied` | DEVELOPER_PROPOSAL | Code changes committed to runtime | `proposalId, appliedByUserId, rollbackSnapshotId` | Runtime Hot Reloader, Audit SOT |
| `DeveloperChangeRolledBack` | DEVELOPER_PROPOSAL | 1-click rollback executed | `proposalId, rollbackSnapshotId, rolledBackBy` | Snapshot Restorer, Audit SOT |
| `ViewPreferenceChanged` | VIEW_PREFERENCE | User changes sort, filter, or layout | `configId, userId, componentTarget, sortField` | Client Local State |
| `ViewPreferencePinned` | VIEW_PREFERENCE | User saves view preference permanently | `configId, userId, componentTarget` | User Profile DB SOT |
| `SortPreferenceChanged` | VIEW_PREFERENCE | Dynamic sort order changed | `userId, componentTarget, sortField` | View Preference Engine |
| `NotificationScheduled` | NOTIFICATION | Future notification queued | `notificationId, scheduledDeliveryTimestamp` | Job Scheduler |
| `CalendarSyncRequested` | TRAINER | Trainer requests calendar synchronization | `trainerId, provider` | Google/Outlook Sync Worker |
| `CalendarSynced` | TRAINER | Calendar sync successfully completed | `trainerId, syncedSlotsCount, provider` | Trainer Schedule Matrix |
| `ExternalIntegrationConnected` | USER_PROFILE | External OAuth/API service connected | `providerName, connectedByUserId` | Integration Vault |
| `ExternalIntegrationSyncFailed` | USER_PROFILE | Provider sync error encountered | `providerName, errorCode, errorMessageArabic` | Admin Alert, Error Queue |
| `BackupStarted` | BACKUP | Snapshot or archive job initiated | `backupId, backupType, backupScope` | Backup Engine |
| `BackupCompleted` | BACKUP | Backup encrypted, stored & verified | `backupId, fileSizeBytes, sha256Checksum` | Disaster Recovery Registry |
| `BackupFailed` | BACKUP | Backup process failed | `backupId, errorMessageArabic` | Emergency Admin Alert |
| `FinancialPeriodReopened` | FINANCIAL_PERIOD | Manager authorizes period reopening | `settlementId, reopenedByDirectorUserId, reason` | Manager Secret Vault Audit |
| `TrainerScheduleConflictDetected` | TRAINER | Trainer double-booking or transit conflict | `conflictId, trainerId, conflictType, severity` | Scheduling Safety Radar |
| `ReportExported` | REPORT | Report downloaded or exported | `reportId, format, exportedByUserId` | Report Factory Audit |
| `CertificateDownloaded` | CERTIFICATE | Student/Parent downloads certificate PDF | `certificateId, studentId, format` | Analytics Tracker |
| `CertificateShared` | CERTIFICATE | Certificate shared on social media | `certificateId, sharePlatform` | Marketing & Honor Radar |

