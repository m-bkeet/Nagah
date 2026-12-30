export type DeviceConnectionState = 
  | 'ONLINE'
  | 'OFFLINE'
  | 'CONNECTING'
  | 'RESTRICTED'
  | 'ATTENTION_REQUIRED';

export type LabDeviceLockState = 
  | 'UNLOCKED'
  | 'KIOSK_LOGIN_LOCKED'
  | 'TRAINER_BROADCAST_LOCKED'
  | 'EMERGENCY_LOCKED'
  | 'INPUT_FROZEN';

export type LabRemoteCapability = 
  | 'VIEW_SCREEN'
  | 'REMOTE_INPUT'
  | 'LOCK_DEVICE'
  | 'UNLOCK_DEVICE'
  | 'RESTART_DEVICE'
  | 'SHUTDOWN_DEVICE'
  | 'SEND_FILE'
  | 'BROADCAST_SCREEN'
  | 'TEACHER_POINTER'
  | 'OPEN_APP'
  | 'RESTRICT_WEB'
  | 'CONFIGURE_KIOSK';

export interface LabWorkstation {
  id: string; // e.g. "PC-LAB-01"
  hostname: string;
  ipAddress: string;
  macAddress: string;
  labRoomId: string;
  gridRow: number;
  gridColumn: number;
  connectionState: DeviceConnectionState;
  lockState: LabDeviceLockState;
  activeStudentId?: string;
  activeStudentName?: string;
  activeStudentAvatar?: string;
  lastHeartbeat: string;
  activeWindowTitle?: string;
  idleDurationSeconds: number;
  networkLatencyMs: number;
  agentVersion: string;
  isPointerActive?: boolean;
}

export interface LabControlCommand {
  commandId: string;
  targetType: 'SINGLE' | 'SELECTION' | 'ALL_IN_ROOM';
  targetDeviceIds: string[];
  capability: LabRemoteCapability;
  parameters: Record<string, unknown>;
  issuedByTrainerId: string;
  issuedAt: string;
  status: 'PENDING' | 'SENT_TO_GATEWAY' | 'EXECUTED' | 'FAILED';
}

export interface LabAuditLogEntry {
  id: string;
  timestamp: string;
  action: LabRemoteCapability;
  targetDeviceId: string;
  operatorUserId: string;
  details: string;
  ipAddress: string;
}
