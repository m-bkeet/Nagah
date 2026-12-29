/**
 * Nagah Device Registry & Command Pipeline Service
 * Manages device presence, heartbeat tracking, command queues, check-ins, and audit logs.
 */

import crypto from 'crypto';
import { 
  DeviceCapabilities, 
  DEFAULT_AGENT_CAPABILITIES, 
  AuditLogRecord,
  ProtocolCommandType 
} from '../features/devices/contracts/agentProtocol';

export type DeviceStatusType = 
  | 'ONLINE' 
  | 'OFFLINE' 
  | 'BUSY' 
  | 'LOCKED' 
  | 'IN_SESSION' 
  | 'UPDATING' 
  | 'ERROR' 
  | 'UNKNOWN';

export interface StudentSessionDetails {
  studentCode: string;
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

export interface DeviceRecord {
  deviceId: string;
  deviceCode: string;
  deviceName: string;
  branchId: string;
  branchName: string;
  labId: string;
  labName: string;
  seatNumber: number;
  deviceType: 'STUDENT_PC' | 'TRAINER_PC' | 'SMART_TV' | 'PROJECTOR' | 'PRINTER';
  operatingSystem: string;
  agentVersion: string;
  status: DeviceStatusType;
  lastSeen: string;
  lastSeenMs: number;
  ipAddress: string;
  macAddress: string;
  currentStudentCode?: string;
  currentStudent?: StudentSessionDetails;
  currentSessionId?: string;
  capabilities: DeviceCapabilities;
  specs: {
    cpuUsage: number;
    ramUsageGb: number;
    ramTotalGb: number;
    diskUsageGb: number;
    diskTotalGb: number;
    tempFilesSizeMb: number;
    networkLatencyMs: number;
  };
  apps: Array<{
    id: string;
    name: string;
    executable: string;
    category: 'IDE' | 'BROWSER' | 'OFFICE' | 'TOOL';
    isRunning: boolean;
    isAllowedInExam: boolean;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface CommandRecord {
  commandId: string;
  deviceId: string;
  deviceName: string;
  command: ProtocolCommandType;
  params: Record<string, any>;
  actorId: string;
  actorRole: string;
  status: 'REQUESTED' | 'AUTHORIZED' | 'SENT' | 'ACKNOWLEDGED' | 'EXECUTED' | 'FAILED';
  requestedAt: string;
  acknowledgedAt?: string;
  executedAt?: string;
  result?: any;
  error?: string;
}

class DeviceRegistryService {
  private devices: Map<string, DeviceRecord> = new Map();
  private commandQueue: Map<string, CommandRecord> = new Map();
  private auditLogs: AuditLogRecord[] = [];
  private heartbeatTimeoutMs: number = 45000; // 45 seconds timeout before marking OFFLINE

  constructor() {
    this.seedDefaultDevices();
  }

  private seedDefaultDevices() {
    const nowIso = new Date().toISOString();
    const nowMs = Date.now();

    const initialList: Partial<DeviceRecord>[] = [
      {
        deviceId: 'LAB-A-TRAINER',
        deviceCode: 'TR-A01',
        deviceName: 'جهاز المدرب الرئيسي (معمل A)',
        branchId: 'BRANCH_NAGAH',
        branchName: 'فرع النجاح الرئيسي',
        labId: 'LAB-A',
        labName: 'معمل الأكواد الرئيسي (A)',
        seatNumber: 0,
        deviceType: 'TRAINER_PC',
        operatingSystem: 'Windows 11 Pro 64-bit',
        agentVersion: '3.2.0',
        status: 'BUSY',
        ipAddress: '192.168.1.100',
        macAddress: '00:1A:2B:00:10:00',
        currentStudentCode: 'TR001',
        currentStudent: {
          studentCode: 'TR001',
          studentName: 'د. طارق العشري (كبير المدربين)',
          courseName: 'دورة الذكاء الاصطناعي وبناء التطبيقات',
          groupName: 'المجموعة المتقدمة - A',
          trainerName: 'د. طارق العشري',
          entryTime: '04:30 م',
          attendanceStatus: 'PRESENT',
          parentNotified: false,
        },
        currentSessionId: 'SES-NAGAH-A1',
      },
      {
        deviceId: 'LAB-A-01',
        deviceCode: 'A01',
        deviceName: 'جهاز الطالب 01 (معمل A)',
        branchId: 'BRANCH_NAGAH',
        branchName: 'فرع النجاح الرئيسي',
        labId: 'LAB-A',
        labName: 'معمل الأكواد الرئيسي (A)',
        seatNumber: 1,
        deviceType: 'STUDENT_PC',
        operatingSystem: 'Windows 11 Pro 64-bit',
        agentVersion: '3.2.0',
        status: 'ONLINE',
        ipAddress: '192.168.1.101',
        macAddress: '00:1A:2B:00:10:01',
        currentStudentCode: 'A001',
        currentStudent: {
          studentCode: 'A001',
          studentName: 'محمد أحمد فتحي',
          parentPhone: '+201001234567',
          courseName: 'دورة البرمجة بلغة Python',
          groupName: 'المجموعة الأولى - A',
          trainerName: 'د. طارق العشري',
          entryTime: '05:00 م',
          attendanceStatus: 'PRESENT',
          parentNotified: true,
          notificationTimestamp: '05:01 م',
        },
        currentSessionId: 'SES-NAGAH-A1',
      },
      {
        deviceId: 'LAB-A-02',
        deviceCode: 'A02',
        deviceName: 'جهاز الطالب 02 (معمل A)',
        branchId: 'BRANCH_NAGAH',
        branchName: 'فرع النجاح الرئيسي',
        labId: 'LAB-A',
        labName: 'معمل الأكواد الرئيسي (A)',
        seatNumber: 2,
        deviceType: 'STUDENT_PC',
        operatingSystem: 'Windows 11 Pro 64-bit',
        agentVersion: '3.2.0',
        status: 'ONLINE',
        ipAddress: '192.168.1.102',
        macAddress: '00:1A:2B:00:10:02',
        currentStudentCode: 'A002',
        currentStudent: {
          studentCode: 'A002',
          studentName: 'سارة محمود السيد',
          parentPhone: '+201009876543',
          courseName: 'دورة البرمجة بلغة Python',
          groupName: 'المجموعة الأولى - A',
          trainerName: 'د. طارق العشري',
          entryTime: '05:02 م',
          attendanceStatus: 'PRESENT',
          parentNotified: true,
          notificationTimestamp: '05:02 م',
        },
        currentSessionId: 'SES-NAGAH-A1',
      },
      {
        deviceId: 'LAB-BADR-01',
        deviceCode: 'B01',
        deviceName: 'جهاز الطالب 01 (فرع بدر)',
        branchId: 'BRANCH_BADR',
        branchName: 'فرع بدر الجديد',
        labId: 'LAB-BADR-1',
        labName: 'معمل الحاسب الذكي (بدر)',
        seatNumber: 1,
        deviceType: 'STUDENT_PC',
        operatingSystem: 'Windows 10 Pro 64-bit',
        agentVersion: '3.2.0',
        status: 'ONLINE',
        ipAddress: '192.168.2.101',
        macAddress: '00:1A:2B:00:20:01',
      }
    ];

    for (const d of initialList) {
      const fullRecord: DeviceRecord = {
        deviceId: d.deviceId!,
        deviceCode: d.deviceCode || d.deviceId!,
        deviceName: d.deviceName || d.deviceId!,
        branchId: d.branchId || 'BRANCH_NAGAH',
        branchName: d.branchName || 'فرع النجاح الرئيسي',
        labId: d.labId || 'LAB-A',
        labName: d.labName || 'معمل الرئيسي',
        seatNumber: d.seatNumber || 1,
        deviceType: d.deviceType || 'STUDENT_PC',
        operatingSystem: d.operatingSystem || 'Windows 11 Pro 64-bit',
        agentVersion: d.agentVersion || '3.2.0',
        status: d.status || 'ONLINE',
        lastSeen: 'الآن',
        lastSeenMs: nowMs,
        ipAddress: d.ipAddress || '192.168.1.100',
        macAddress: d.macAddress || '00:1A:2B:00:00:00',
        currentStudentCode: d.currentStudentCode,
        currentStudent: d.currentStudent,
        currentSessionId: d.currentSessionId,
        capabilities: { ...DEFAULT_AGENT_CAPABILITIES },
        specs: {
          cpuUsage: Math.floor(15 + Math.random() * 20),
          ramUsageGb: 3.8,
          ramTotalGb: 8.0,
          diskUsageGb: 120,
          diskTotalGb: 512,
          tempFilesSizeMb: 150,
          networkLatencyMs: 10,
        },
        apps: [
          { id: 'app-1', name: 'VS Code', executable: 'code.exe', category: 'IDE', isRunning: true, isAllowedInExam: true },
          { id: 'app-2', name: 'Python 3.11', executable: 'python.exe', category: 'IDE', isRunning: true, isAllowedInExam: true },
          { id: 'app-3', name: 'Google Chrome', executable: 'chrome.exe', category: 'BROWSER', isRunning: true, isAllowedInExam: true },
        ],
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      this.devices.set(fullRecord.deviceId, fullRecord);
    }

    // Add initial system audit entry
    this.auditLogs.push({
      auditId: 'AUD-' + Date.now(),
      actorId: 'SYSTEM',
      actorRole: 'SUPER_ADMIN',
      action: 'DEVICE_REGISTRY_INITIALIZED',
      deviceId: 'ALL_DEVICES',
      branchId: 'ALL_BRANCHES',
      labId: 'ALL_LABS',
      timestamp: nowIso,
      result: 'SUCCESS',
      ipAddress: '127.0.0.1',
    });
  }

  /**
   * Get all registered devices with dynamic presence evaluation
   */
  public getAllDevices(filters?: { branchId?: string; labId?: string; status?: string }): DeviceRecord[] {
    const nowMs = Date.now();
    const result: DeviceRecord[] = [];

    for (const device of this.devices.values()) {
      // Re-evaluate offline status if heartbeat timed out
      if (device.status !== 'OFFLINE' && nowMs - device.lastSeenMs > this.heartbeatTimeoutMs) {
        device.status = 'OFFLINE';
        device.lastSeen = 'غير متصل';
        device.updatedAt = new Date().toISOString();
      }

      if (filters?.branchId && device.branchId !== filters.branchId) continue;
      if (filters?.labId && device.labId !== filters.labId) continue;
      if (filters?.status && device.status !== filters.status) continue;

      result.push(device);
    }

    return result;
  }

  /**
   * Get aggregated status summary of all devices
   */
  public getStatusSummary() {
    const devices = this.getAllDevices();
    const summary = {
      total: devices.length,
      online: 0,
      offline: 0,
      busy: 0,
      locked: 0,
      inSession: 0,
      updating: 0,
      error: 0,
      unknown: 0,
    };

    for (const d of devices) {
      switch (d.status) {
        case 'ONLINE': summary.online++; break;
        case 'OFFLINE': summary.offline++; break;
        case 'BUSY': summary.busy++; break;
        case 'LOCKED': summary.locked++; break;
        case 'IN_SESSION': summary.inSession++; break;
        case 'UPDATING': summary.updating++; break;
        case 'ERROR': summary.error++; break;
        default: summary.unknown++; break;
      }
    }

    return summary;
  }

  /**
   * Get a single device by ID or Computer Name / Code
   */
  public getDeviceById(idOrCode: string): DeviceRecord | null {
    const device = this.devices.get(idOrCode);
    if (device) return device;

    for (const d of this.devices.values()) {
      if (d.deviceCode === idOrCode || d.deviceName === idOrCode) return d;
    }

    return null;
  }

  /**
   * Register or Update Device Agent Registration
   */
  public registerDevice(payload: {
    deviceId: string;
    deviceName?: string;
    branchId?: string;
    branchName?: string;
    labId?: string;
    labName?: string;
    ipAddress?: string;
    macAddress?: string;
    operatingSystem?: string;
    agentVersion?: string;
    capabilities?: Partial<DeviceCapabilities>;
  }): DeviceRecord {
    const existing = this.devices.get(payload.deviceId);
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();

    const updatedRecord: DeviceRecord = {
      deviceId: payload.deviceId,
      deviceCode: existing?.deviceCode || payload.deviceId,
      deviceName: payload.deviceName || existing?.deviceName || payload.deviceId,
      branchId: payload.branchId || existing?.branchId || 'BRANCH_NAGAH',
      branchName: payload.branchName || existing?.branchName || 'فرع النجاح الرئيسي',
      labId: payload.labId || existing?.labId || 'LAB-A',
      labName: payload.labName || existing?.labName || 'معمل الرئيسي',
      seatNumber: existing?.seatNumber || 1,
      deviceType: existing?.deviceType || 'STUDENT_PC',
      operatingSystem: payload.operatingSystem || existing?.operatingSystem || 'Windows 11 Pro 64-bit',
      agentVersion: payload.agentVersion || existing?.agentVersion || '3.2.0',
      status: 'ONLINE',
      lastSeen: 'الآن',
      lastSeenMs: nowMs,
      ipAddress: payload.ipAddress || existing?.ipAddress || '192.168.1.100',
      macAddress: payload.macAddress || existing?.macAddress || '00:1A:2B:00:00:00',
      currentStudentCode: existing?.currentStudentCode,
      currentStudent: existing?.currentStudent,
      currentSessionId: existing?.currentSessionId,
      capabilities: { ...DEFAULT_AGENT_CAPABILITIES, ...(payload.capabilities || {}) },
      specs: existing?.specs || {
        cpuUsage: 20,
        ramUsageGb: 4.0,
        ramTotalGb: 8.0,
        diskUsageGb: 100,
        diskTotalGb: 512,
        tempFilesSizeMb: 100,
        networkLatencyMs: 10,
      },
      apps: existing?.apps || [],
      createdAt: existing?.createdAt || nowIso,
      updatedAt: nowIso,
    };

    this.devices.set(payload.deviceId, updatedRecord);

    this.addAuditLog({
      actorId: 'AGENT',
      actorRole: 'TECHNICIAN',
      action: 'AGENT_REGISTERED',
      deviceId: payload.deviceId,
      branchId: updatedRecord.branchId,
      labId: updatedRecord.labId,
      result: 'SUCCESS',
    });

    return updatedRecord;
  }

  /**
   * Process Heartbeat from Agent
   */
  public processHeartbeat(deviceId: string, heartbeatData?: {
    status?: DeviceStatusType;
    currentStudentCode?: string;
    currentSessionId?: string;
    specs?: Partial<DeviceRecord['specs']>;
  }) {
    const device = this.getDeviceById(deviceId);
    if (!device) return null;

    const nowMs = Date.now();
    device.lastSeenMs = nowMs;
    device.lastSeen = 'الآن';
    device.updatedAt = new Date(nowMs).toISOString();

    if (heartbeatData?.status) {
      device.status = heartbeatData.status;
    } else if (device.status === 'OFFLINE') {
      device.status = device.currentStudentCode ? 'IN_SESSION' : 'ONLINE';
    }

    if (heartbeatData?.specs) {
      device.specs = { ...device.specs, ...heartbeatData.specs };
    }

    if (heartbeatData?.currentStudentCode) {
      device.currentStudentCode = heartbeatData.currentStudentCode;
    }

    // Get pending commands for this device
    const pendingCmds = Array.from(this.commandQueue.values()).filter(
      cmd => cmd.deviceId === device.deviceId && (cmd.status === 'REQUESTED' || cmd.status === 'AUTHORIZED')
    );

    for (const cmd of pendingCmds) {
      cmd.status = 'SENT';
    }

    return {
      deviceId: device.deviceId,
      status: device.status,
      lastSeen: device.lastSeen,
      pendingCommands: pendingCmds,
      serverTime: device.updatedAt,
    };
  }

  /**
   * Queue and Dispatch Protocol Command
   */
  public dispatchCommand(cmdInput: {
    deviceId: string;
    command: ProtocolCommandType;
    actorId?: string;
    actorRole?: string;
    params?: Record<string, any>;
  }): CommandRecord {
    const device = this.getDeviceById(cmdInput.deviceId);
    if (!device) {
      throw new Error(`Device '${cmdInput.deviceId}' not found in registry.`);
    }

    const commandId = 'CMD-' + crypto.randomBytes(6).toString('hex').toUpperCase();
    const nowIso = new Date().toISOString();

    const cmdRecord: CommandRecord = {
      commandId,
      deviceId: device.deviceId,
      deviceName: device.deviceName,
      command: cmdInput.command,
      params: cmdInput.params || {},
      actorId: cmdInput.actorId || 'SUPER_ADMIN_CENTRAL',
      actorRole: cmdInput.actorRole || 'SUPER_ADMIN',
      status: 'AUTHORIZED',
      requestedAt: nowIso,
    };

    this.commandQueue.set(commandId, cmdRecord);

    // Immediate optimistic state update for lock/unlock
    if (cmdInput.command === 'LOCK') {
      device.status = 'LOCKED';
    } else if (cmdInput.command === 'UNLOCK') {
      device.status = device.currentStudentCode ? 'IN_SESSION' : 'ONLINE';
    }

    // Log command creation audit entry
    this.addAuditLog({
      actorId: cmdRecord.actorId,
      actorRole: cmdRecord.actorRole,
      action: `COMMAND_${cmdInput.command}`,
      deviceId: device.deviceId,
      branchId: device.branchId,
      labId: device.labId,
      commandId,
      result: 'SUCCESS',
    });

    return cmdRecord;
  }

  /**
   * Get Command details by ID
   */
  public getCommandById(commandId: string): CommandRecord | null {
    return this.commandQueue.get(commandId) || null;
  }

  /**
   * Student Lab Check-in Engine
   */
  public studentCheckIn(payload: {
    studentCode: string;
    deviceId: string;
    sessionId?: string;
  }) {
    const device = this.getDeviceById(payload.deviceId);
    if (!device) {
      throw new Error(`Device '${payload.deviceId}' not found in lab registry.`);
    }

    // Validate Student Code format (e.g. A001, B102, TR001)
    const codeClean = payload.studentCode.trim().toUpperCase();
    if (!codeClean || codeClean.length < 3) {
      throw new Error("Student Code must be at least 3 characters long (e.g. A001).");
    }

    const nowIso = new Date().toISOString();
    const entryTimeString = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });

    // Mock/Resolved student info
    const studentInfo: StudentSessionDetails = {
      studentCode: codeClean,
      studentName: codeClean === 'A001' ? 'محمد أحمد فتحي' : codeClean === 'A002' ? 'سارة محمود السيد' : `الطالب (${codeClean})`,
      parentPhone: '+201001234567',
      courseName: 'دورة البرمجة وتطوير الأنظمة',
      groupName: 'المجموعة المعتمدة',
      trainerName: 'د. طارق العشري',
      entryTime: entryTimeString,
      attendanceStatus: 'PRESENT',
      parentNotified: true,
      notificationTimestamp: entryTimeString,
    };

    device.currentStudentCode = codeClean;
    device.currentStudent = studentInfo;
    device.currentSessionId = payload.sessionId || `SES-${device.labId}-${Date.now()}`;
    device.status = 'IN_SESSION';
    device.updatedAt = nowIso;

    // Log Check-in Audit
    this.addAuditLog({
      actorId: codeClean,
      actorRole: 'STUDENT',
      action: 'STUDENT_LAB_CHECKIN',
      deviceId: device.deviceId,
      branchId: device.branchId,
      labId: device.labId,
      result: 'SUCCESS',
    });

    return {
      success: true,
      event: 'STUDENT_LAB_CHECKIN',
      device: {
        deviceId: device.deviceId,
        deviceName: device.deviceName,
        branchId: device.branchId,
        labId: device.labId,
      },
      student: studentInfo,
      sessionId: device.currentSessionId,
      parentNotified: true,
      timestamp: nowIso,
    };
  }

  /**
   * Student Lab Check-out Engine
   */
  public studentCheckOut(payload: {
    deviceId: string;
    studentCode?: string;
    reason?: string;
  }) {
    const device = this.getDeviceById(payload.deviceId);
    if (!device) {
      throw new Error(`Device '${payload.deviceId}' not found in lab registry.`);
    }

    const prevStudent = device.currentStudentCode;
    const nowIso = new Date().toISOString();

    device.currentStudentCode = undefined;
    device.currentStudent = undefined;
    device.currentSessionId = undefined;
    device.status = 'ONLINE';
    device.updatedAt = nowIso;

    this.addAuditLog({
      actorId: prevStudent || 'SYSTEM',
      actorRole: 'STUDENT',
      action: 'STUDENT_LAB_CHECKOUT',
      deviceId: device.deviceId,
      branchId: device.branchId,
      labId: device.labId,
      result: 'SUCCESS',
    });

    return {
      success: true,
      event: 'STUDENT_LAB_CHECKOUT',
      deviceId: device.deviceId,
      previousStudentCode: prevStudent,
      reason: payload.reason || 'MANUAL_CHECKOUT',
      timestamp: nowIso,
    };
  }

  /**
   * Add Audit Log Entry
   */
  public addAuditLog(entry: {
    actorId: string;
    actorRole: string;
    action: string;
    deviceId: string;
    branchId: string;
    labId: string;
    commandId?: string;
    result: 'SUCCESS' | 'FAILED' | 'PENDING';
    errorMessage?: string;
    ipAddress?: string;
  }): AuditLogRecord {
    const record: AuditLogRecord = {
      auditId: 'AUD-' + crypto.randomBytes(6).toString('hex').toUpperCase(),
      actorId: entry.actorId,
      actorRole: entry.actorRole,
      action: entry.action,
      deviceId: entry.deviceId,
      branchId: entry.branchId,
      labId: entry.labId,
      commandId: entry.commandId,
      timestamp: new Date().toISOString(),
      result: entry.result,
      errorMessage: entry.errorMessage,
      ipAddress: entry.ipAddress || '127.0.0.1',
    };

    this.auditLogs.unshift(record);
    if (this.auditLogs.length > 500) {
      this.auditLogs.pop(); // Keep last 500 logs
    }

    return record;
  }

  /**
   * Get Audit Logs for a device or overall
   */
  public getAuditLogs(deviceId?: string): AuditLogRecord[] {
    if (deviceId) {
      return this.auditLogs.filter(log => log.deviceId === deviceId || log.deviceId === 'ALL_DEVICES');
    }
    return this.auditLogs;
  }
}

export const deviceRegistryService = new DeviceRegistryService();
