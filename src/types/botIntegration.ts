// ============================================================================
// Nagah Domain: Social Communication Bots & WhatsApp Business Adapter
// STRICT DATA BOUNDARY: Adapters are clients ONLY, PostgreSQL SOT is authoritative
// ============================================================================

export type BotPlatformChannel = 'FACEBOOK_MESSENGER' | 'WHATSAPP_BUSINESS' | 'IN_APP_CHATBOT';

export type BotIntentCategory = 
  | 'CENTER_FAQS'
  | 'COURSES_INQUIRY'
  | 'SCHEDULE_LOOKUP'
  | 'AUTHENTICATED_NEXT_SESSION'
  | 'AUTHENTICATED_HOMEWORK_INQUIRY'
  | 'AUTHENTICATED_ATTENDANCE_SUMMARY'
  | 'AUTHENTICATED_LATEST_REPORT'
  | 'AUTHENTICATED_OUTSTANDING_BALANCE'
  | 'REQUEST_CONTACT_TRAINER';

export interface BotIncomingMessage {
  platformMessageId: string;
  channel: BotPlatformChannel;
  senderExternalIdentifier: string; // e.g. Phone Number or Facebook PSID
  messageText: string;
  receivedAtTimestamp: string;
}

export interface BotAuthorizedContext {
  isAuthenticated: boolean;
  userRole?: 'PARENT' | 'STUDENT' | 'PUBLIC';
  userId?: string;
  studentIds?: string[];
  sessionToken?: string;
}

export interface BotOutgoingResponse {
  channel: BotPlatformChannel;
  recipientExternalIdentifier: string;
  matchedIntent: BotIntentCategory;
  responseTextArabic: string;
  attachedMediaUrls?: string[];
  interactiveQuickReplies?: Array<{ titleArabic: string; payloadCode: string }>;
  isDataMaskedForPrivacy: boolean;
}

export interface WhatsAppNotificationPayload {
  recipientPhoneNumber: string;
  templateCode: 
    | 'STUDENT_ARRIVED_ALERT' 
    | 'SESSION_CONCLUDED_SUMMARY' 
    | 'PAYMENT_RECEIPT_ISSUED' 
    | 'UPCOMING_PAYMENT_REMINDER' 
    | 'CERTIFICATE_ISSUED_ALERT' 
    | 'UPCOMING_SESSION_REMINDER';
  templateParameters: Record<string, string>;
  sentAtTimestamp: string;
}
