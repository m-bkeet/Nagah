/**
 * Nagah Windows Lab Agent Protocol v3.2.0
 * Formal specification for real-time Agent <-> Cloud Platform communication.
 */

export type AgentMessageType = 
  | 'AGENT_REGISTER'
  | 'AGENT_HEARTBEAT'
  | 'AGENT_STATUS'
  | 'COMMAND_REQUEST'
  | 'COMMAND_ACK'
  | 'COMMAND_RESULT'
  | 'STUDENT_CHECKIN'
  | 'STUDENT_CHECKOUT'
  | 'SCREEN_FRAME'
  | 'SESSION_STARTED'
  | 'SESSION_ENDED'
  | 'AGENT_ERROR';

export type ProtocolCommandType = 
  | 'LOCK'
  | 'UNLOCK'
  | 'RESTART'
  | 'SHUTDOWN'
  | 'SIGN_OUT'
  | 'SEND_MESSAGE'
  | 'OPEN_URL'
  | 'OPEN_APPLICATION'
  | 'CLOSE_APPLICATION'
  | 'SCREENSHOT'
  | 'START_SCREEN_STREAM'
  | 'STOP_SCREEN_STREAM';

export interface DeviceCapabilities {
  remoteControl: boolean;
  screenStreaming: boolean;
  lock: boolean;
  openApplication: boolean;
  closeApplication: boolean;
  screenshot: boolean;
  restart: boolean;
  shutdown: boolean;
  webRtcSupported: boolean;
}

export interface AgentMessage<T = any> {
  messageId: string;
  type: AgentMessageType;
  deviceId: string;
  timestamp: string;
  payload: T;
  signature?: string;
}

export interface AgentRegisterPayload {
  computerName: string;
  deviceCode: string;
  macAddress: string;
  ipAddress: string;
  operatingSystem: string;
  agentVersion: string;
  branchId: string;
  labId: string;
  capabilities: DeviceCapabilities;
  hardwareFingerprint: string;
}

export interface AgentHeartbeatPayload {
  status: 'ONLINE' | 'OFFLINE' | 'BUSY' | 'LOCKED' | 'IN_SESSION' | 'UPDATING' | 'ERROR';
  lastSeen: string;
  currentStudentCode?: string;
  currentSessionId?: string;
  specs: {
    cpuUsage: number;
    ramUsageGb: number;
    ramTotalGb: number;
    diskUsageGb: number;
    diskTotalGb: number;
    tempFilesSizeMb: number;
    networkLatencyMs: number;
  };
  runningApps?: string[];
}

export interface CommandRequestPayload {
  commandId: string;
  command: ProtocolCommandType;
  actorId: string;
  actorRole: string;
  params?: Record<string, any>;
  issuedAt: string;
}

export interface CommandAckPayload {
  commandId: string;
  receivedAt: string;
  status: 'ACCEPTED' | 'REJECTED';
  reason?: string;
}

export interface CommandResultPayload {
  commandId: string;
  completedAt: string;
  success: boolean;
  output?: string;
  error?: string;
  metadata?: Record<string, any>;
}

export interface StudentCheckinPayload {
  studentCode: string;
  deviceCode: string;
  sessionId?: string;
  loginTime: string;
}

export interface StudentCheckoutPayload {
  studentCode: string;
  deviceCode: string;
  sessionId?: string;
  logoutTime: string;
  reason?: 'MANUAL' | 'SESSION_ENDED' | 'TIMEOUT' | 'LOCKOUT';
}

export interface AuditLogRecord {
  auditId: string;
  actorId: string;
  actorRole: string;
  action: string;
  deviceId: string;
  branchId: string;
  labId: string;
  commandId?: string;
  timestamp: string;
  result: 'SUCCESS' | 'FAILED' | 'PENDING';
  errorMessage?: string;
  ipAddress?: string;
}

export const DEFAULT_AGENT_CAPABILITIES: DeviceCapabilities = {
  remoteControl: true,
  screenStreaming: true,
  lock: true,
  openApplication: true,
  closeApplication: true,
  screenshot: true,
  restart: true,
  shutdown: true,
  webRtcSupported: false,
};
