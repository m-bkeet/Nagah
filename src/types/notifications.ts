export type NotificationChannel = 'IN_APP' | 'PUSH' | 'SMS' | 'WHATSAPP' | 'EMAIL';

export type NotificationRecipientType = 'STUDENT' | 'PARENT' | 'TRAINER' | 'ADMIN';

export interface NotificationTemplate {
  id: string;
  code: string;
  titleTemplateArabic: string;
  bodyTemplateArabic: string;
  channel: NotificationChannel;
  targetRole: NotificationRecipientType;
}

export interface DispatchNotificationRequest {
  recipientUserId: string;
  recipientRole: NotificationRecipientType;
  channel: NotificationChannel;
  titleArabic: string;
  messageArabic: string;
  linkUrl?: string;
  metadata?: Record<string, unknown>;
}
