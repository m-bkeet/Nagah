import { BranchId } from '../../../types/identity';

export type DeviceType = 'STUDENT_PC' | 'TRAINER_PC' | 'SMART_TV' | 'PROJECTOR' | 'PRINTER';

export type DeviceStatus = 
  | 'ONLINE' 
  | 'OFFLINE' 
  | 'BUSY' 
  | 'AVAILABLE' 
  | 'LOCKED' 
  | 'NEEDS_UPDATE' 
  | 'MAINTENANCE' 
  | 'ISSUE';

export type DeviceHealth = 'HEALTHY' | 'WARNING' | 'CRITICAL';

export type CommandType = 
  | 'LOCK' 
  | 'UNLOCK' 
  | 'RESTART' 
  | 'SHUTDOWN' 
  | 'WAKE_ON_LAN' 
  | 'OPEN_APP' 
  | 'CLOSE_APP' 
  | 'OPEN_URL'
  | 'OPEN_APPLICATION'
  | 'CLOSE_APPLICATION'
  | 'SEND_MESSAGE' 
  | 'CLEAN_SESSION' 
  | 'TRIGGER_UPDATE' 
  | 'ENTER_EXAM_MODE' 
  | 'EXIT_EXAM_MODE' 
  | 'EMERGENCY_LOCK';

export type CommandStatus = 'REQUESTED' | 'AUTHORIZED' | 'SENT' | 'ACKNOWLEDGED' | 'EXECUTED' | 'FAILED';

export type UserRoleType = 'SUPER_ADMIN' | 'ADMIN' | 'BRANCH_MANAGER' | 'TRAINER' | 'TECHNICIAN' | 'STUDENT' | 'PARENT';

export interface StudentSessionInfo {
  studentCode: string; // e.g. A001, A002, Z999
  studentName: string;
  avatarUrl?: string;
  parentPhone?: string;
  courseName: string;
  groupName: string;
  trainerName: string;
  entryTime: string;
  attendanceStatus: 'PRESENT' | 'LATE' | 'ABSENT' | 'EXCUSED';
  parentNotified: boolean;
  notificationTimestamp?: string;
}

export interface DeviceSpecs {
  cpuUsage: number; // 0-100%
  ramUsageGb: number;
  ramTotalGb: number;
  diskUsageGb: number;
  diskTotalGb: number;
  tempFilesSizeMb: number;
  networkLatencyMs: number;
  osName: string; // e.g. "Windows 11 Pro 64-bit"
  agentVersion: string; // e.g. "3.2.0"
}

export interface WhitelistedApp {
  id: string;
  name: string;
  executable: string;
  category: 'IDE' | 'BROWSER' | 'OFFICE' | 'TOOL';
  isRunning: boolean;
  isAllowedInExam: boolean;
}

export interface LabDevice {
  id: string; // e.g. LAB-A-01
  name: string;
  type: DeviceType;
  branchId: BranchId;
  branchName: string;
  labId: string; // e.g. LAB-1
  labName: string;
  seatNumber: number; // Position in lab grid
  computerName: string; // e.g. NAGAH-PC-A01
  ipAddress: string;
  macAddress: string;
  status: DeviceStatus;
  health: DeviceHealth;
  lastSeen: string;
  isSharingScreen: boolean;
  examModeActive: boolean;
  sessionLockActive: boolean;
  currentStudent?: StudentSessionInfo;
  currentSessionId?: string;
  specs: DeviceSpecs;
  apps: WhitelistedApp[];
  lastCleanedAt: string;
  codeSnippet?: string;
}

export interface DeviceCommand {
  id: string;
  deviceId: string;
  deviceName: string;
  commandType: CommandType;
  params?: Record<string, any>;
  status: CommandStatus;
  requestedBy: string;
  requestedRole: UserRoleType;
  timestamp: string;
  ackTimestamp?: string;
  executionDetails?: string;
  errorCode?: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  userRole: UserRoleType;
  deviceId: string;
  deviceLab: string;
  action: string;
  status: 'SUCCESS' | 'FAILED' | 'PENDING';
  details: string;
  ipAddress: string;
}

export interface RestorePointBenchmark {
  id: string; // rst-3
  title: string;
  timestamp: string;
  creator: string;
  hash: string;
  isRestorePoint3: boolean;
  description: string;
  configPayload: Record<string, any>;
}

export interface EnrollmentToken {
  id: string;
  token: string;
  branchId: BranchId;
  labId: string;
  labName: string;
  createdAt: string;
  expiresAt: string;
  status: 'ACTIVE' | 'USED' | 'EXPIRED';
  generatedBy: string;
}
