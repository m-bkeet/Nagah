export type AttendanceStatus = 
  | 'SCHEDULED'
  | 'CHECKED_IN'
  | 'ACTIVE'
  | 'IDLE'
  | 'COMPLETED'
  | 'CHECKED_OUT'
  | 'EXCUSED'
  | 'ABSENT';

export type CheckInMethod = 
  | 'LAB_KIOSK_CODE'
  | 'QR_SCAN'
  | 'TRAINER_MANUAL'
  | 'BIOMETRIC_OR_CARD';

export interface SessionAttendanceRecord {
  id: string;
  sessionId: string;
  studentId: string;
  status: AttendanceStatus;
  checkInMethod?: CheckInMethod;
  checkInTime?: string;
  checkOutTime?: string;
  labDeviceId?: string;
  totalActiveMinutes: number;
  totalIdleMinutes: number;
  trainerNotes?: string;
  awardedAttendancePoints: number;
}
