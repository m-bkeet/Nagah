/**
 * Nagah Windows Agent & Backend Architecture Contracts
 * Real-time API, WebSocket heartbeat, WebRTC streaming, and Authentication specification.
 */

export * from './agentProtocol';

export const AGENT_API_CONTRACTS = {
  version: '3.2.0',
  protocol: 'WSS / TLS 1.3 / gRPC',
  
  endpoints: {
    // Device Enrollment
    enrollDevice: {
      method: 'POST',
      path: '/api/v1/agent/enroll',
      headers: {
        'X-Enrollment-Token': 'string',
        'X-Hardware-Fingerprint': 'SHA256(MAC+MotherboardUUID)',
      },
      requestBody: {
        computerName: 'NAGAH-PC-A01',
        macAddress: '00:1A:2B:3C:4D:5E',
        ipAddress: '192.168.1.101',
        osName: 'Windows 11 Pro 64-bit',
        agentVersion: '3.2.0',
      },
      responseBody: {
        deviceId: 'LAB-A-01',
        deviceSecretToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        assignedBranchId: 'BRANCH_NAGAH',
        assignedLabId: 'LAB-1',
        heartbeatIntervalSec: 5,
        webSocketUrl: 'wss://agent.nagah.academy/ws/v1/device',
      },
    },

    // Agent Heartbeat (Every 5 seconds)
    heartbeat: {
      method: 'POST',
      path: '/api/v1/agent/heartbeat',
      headers: {
        'Authorization': 'Bearer <deviceSecretToken>',
      },
      payload: {
        deviceId: 'LAB-A-01',
        timestamp: 1787788800,
        status: 'ONLINE',
        activeStudentCode: 'A001',
        specs: {
          cpuUsage: 24,
          ramUsageGb: 3.8,
          ramTotalGb: 8.0,
          diskUsageGb: 120,
          diskTotalGb: 512,
          tempFilesSizeMb: 450,
          networkLatencyMs: 12,
        },
        runningApps: ['code.exe', 'python.exe', 'chrome.exe'],
      },
      responseBody: {
        acknowledged: true,
        pendingCommandsCount: 0,
        sessionLockActive: true,
      },
    },

    // Student Login & Attendance Verification (Kiosk Flow)
    studentLogin: {
      method: 'POST',
      path: '/api/v1/agent/kiosk/student-login',
      headers: {
        'Authorization': 'Bearer <deviceSecretToken>',
      },
      requestBody: {
        deviceId: 'LAB-A-01',
        studentCode: 'A001', // Pattern: ^[A-Z][0-9]{3}$
        loginTime: '2026-08-27T05:00:00Z',
      },
      responseBody: {
        success: true,
        student: {
          studentCode: 'A001',
          studentName: 'محمد أحمد فتحي',
          parentPhone: '+201001234567',
          courseName: 'دورة البرمجة بلغة Python',
          groupName: 'المجموعة الأولى - A',
          trainerName: 'د. طارق العشري',
          sessionId: 'SES-9921',
        },
        attendanceStatus: 'PRESENT',
        parentNotificationSent: true,
        sessionUnlockToken: 'SESSION-TOK-982103',
      },
    },

    // Session Recovery & Clean Execution
    sessionCleanup: {
      method: 'POST',
      path: '/api/v1/agent/session/cleanup',
      headers: {
        'Authorization': 'Bearer <deviceSecretToken>',
      },
      requestBody: {
        deviceId: 'LAB-A-01',
        sessionId: 'SES-9921',
        scope: ['TEMP_FILES', 'DOWNLOADS_DIR', 'BROWSER_CACHE', 'WORKSPACE_TEMP'],
        preserveSystemFiles: true,
      },
      responseBody: {
        cleanedBytesMb: 850,
        freedStorageGb: 0.83,
        status: 'SUCCESS',
        auditLogId: 'AUDIT-882109',
      },
    },
  },

  webSocketProtocol: {
    channel: 'wss://agent.nagah.academy/ws/v1/device',
    heartbeatRateMs: 5000,
    commandTypes: [
      'LOCK',
      'UNLOCK',
      'RESTART',
      'SHUTDOWN',
      'WAKE_ON_LAN',
      'OPEN_APP',
      'CLOSE_APP',
      'SEND_MESSAGE',
      'CLEAN_SESSION',
      'ENTER_EXAM_MODE',
      'EXIT_EXAM_MODE',
      'EMERGENCY_LOCK'
    ],
    ackLifecycle: ['REQUESTED', 'AUTHORIZED', 'SENT', 'ACKNOWLEDGED', 'EXECUTED', 'FAILED'],
  },

  webRtcStreamingSpec: {
    videoCodec: 'VP8 / H.264',
    fpsLimit: 15, // Optimized for lab screen monitoring without excessive network load
    maxBitrateKbps: 800,
    turnServers: ['turn:turn.nagah.academy:3478'],
    iceTransportPolicy: 'all',
  },
};
