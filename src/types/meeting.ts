// ============================================================================
// Nagah Domain: Live Meeting System
// ============================================================================

export type MeetingRole = 'HOST' | 'CO_HOST' | 'PRESENTER' | 'PARTICIPANT' | 'OBSERVER';

export type MeetingStatus = 'SCHEDULED' | 'WAITING_ROOM_OPEN' | 'IN_PROGRESS' | 'ENDED';

export interface MeetingParticipant {
  userId: string;
  userRole: MeetingRole;
  fullNameArabic: string;
  portalSource: 'ADMIN' | 'TRAINER' | 'STUDENT' | 'PARENT';
  joinedAt: string;
  leftAt?: string;
  isAudioMuted: boolean;
  isVideoEnabled: boolean;
  isHandRaised: boolean;
  isScreenSharing: boolean;
  currentBreakoutRoomId?: string;
}

export interface LiveMeetingSession {
  id: string;
  meetingCode: string;
  titleArabic: string;
  associatedNagahSessionId?: string; // Strictly linked with Nagah ClassSession
  hostUserId: string;
  status: MeetingStatus;
  scheduledStartTime: string;
  actualStartTime?: string;
  actualEndTime?: string;
  waitingRoomEnabled: boolean;
  allowStudentScreenShare: boolean;
  allowStudentChat: boolean;
  recordingStatus: 'OFF' | 'RECORDING' | 'PAUSED' | 'PROCESSING' | 'SAVED';
  activePollId?: string;
  breakoutRoomsCount?: number;
}

export interface MeetingAttendanceSync {
  meetingId: string;
  nagahSessionId: string;
  studentId: string;
  totalDurationSeconds: number;
  joinedAt: string;
  leftAt: string;
  participationScore: number;
  syncedToAcademicLedger: boolean;
}
