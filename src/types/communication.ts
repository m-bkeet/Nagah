// ============================================================================
// Nagah Domain: Communication Hub & Multi-Channel Messaging
// ============================================================================

export type ChatScopeType = 
  | 'STUDENT_TO_AI'
  | 'STUDENT_TO_TRAINER'
  | 'PARENT_TO_TRAINER'
  | 'PARENT_TO_ADMIN'
  | 'STUDENT_TO_ADMIN'
  | 'SESSION_LIVE_CHAT'
  | 'GENERAL_ANNOUNCEMENT'
  | 'TECHNICAL_SUPPORT';

export type ChatMessageContentType = 'TEXT' | 'CODE_SNIPPET' | 'IMAGE' | 'AUDIO' | 'SYSTEM_ALERT';

export interface ChatMessage {
  id: string;
  scope: ChatScopeType;
  channelThreadId: string;
  sessionId?: string; // If within classroom or meeting
  senderUserId: string;
  senderRole: 'ADMIN' | 'TRAINER' | 'STUDENT' | 'PARENT' | 'AI_COPILOT' | 'SYSTEM';
  senderDisplayNameArabic: string;
  contentType: ChatMessageContentType;
  content: string;
  codeLanguage?: string;
  attachmentUrl?: string;
  sentAtTimestamp: string;
  isAudited: boolean;
  moderationFlag?: 'SAFE' | 'FLAGGED_INAPPROPRIATE' | 'UNDER_REVIEW';
  readByRecipientUserIds: string[];
}

export interface ChatThread {
  id: string;
  scope: ChatScopeType;
  participantUserIds: string[];
  associatedStudentId?: string;
  associatedSessionId?: string;
  lastMessagePreview?: string;
  lastMessageTimestamp?: string;
  unreadCountForCurrentUser: number;
  isArchived: boolean;
}
