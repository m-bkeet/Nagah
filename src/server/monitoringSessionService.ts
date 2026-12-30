/**
 * Nagah Live Lab Monitoring Session Manager
 * Server-side controller for on-demand live screen monitoring modes & profiles.
 * Preserves bandwidth & CPU by defaulting to IDLE mode when nobody is actively viewing.
 */

export type MonitoringMode = 'IDLE' | 'SCREEN_WALL' | 'FOCUS' | 'EXAM_RECORDING';

export interface MonitoringSession {
  sessionId: string;
  deviceId: string; // Specific device ID or '*' for lab-wide screen wall
  mode: MonitoringMode;
  initiatedBy: string; // actorId
  initiatedRole: string; // actorRole
  branchId?: string;
  labId?: string;
  targetFps: number; // 0 for IDLE, ~1 for SCREEN_WALL, 5-10 for FOCUS, 1-5 for EXAM_RECORDING
  targetWidth: number; // 640 for SCREEN_WALL, 1280 for FOCUS
  quality: number; // 65 for WALL, 85 for FOCUS
  startedAt: string;
  lastActivityAtMs: number;
  expiresAtMs: number;
  active: boolean;
}

class MonitoringSessionService {
  private activeSessions: Map<string, MonitoringSession> = new Map();
  private defaultTtlMs = 15 * 60 * 1000; // 15 minutes auto-expiration if idle

  constructor() {
    // Seed default global Screen Wall monitoring profile for demonstration
    this.startSession({
      deviceId: '*',
      mode: 'IDLE',
      initiatedBy: 'SYSTEM',
      initiatedRole: 'SUPER_ADMIN',
      ttlSeconds: 86400,
    });
  }

  public startSession(params: {
    deviceId: string;
    mode: MonitoringMode;
    initiatedBy: string;
    initiatedRole: string;
    branchId?: string;
    labId?: string;
    ttlSeconds?: number;
  }): MonitoringSession {
    const nowMs = Date.now();
    const ttlMs = (params.ttlSeconds || 900) * 1000;
    const sessionId = 'MON-' + Math.random().toString(36).substring(2, 9);

    let targetFps = 0;
    let targetWidth = 640;
    let quality = 65;

    switch (params.mode) {
      case 'SCREEN_WALL':
        targetFps = 1;
        targetWidth = 640;
        quality = 65;
        break;
      case 'FOCUS':
        targetFps = 8;
        targetWidth = 1280;
        quality = 85;
        break;
      case 'EXAM_RECORDING':
        targetFps = 5;
        targetWidth = 1280;
        quality = 80;
        break;
      case 'IDLE':
      default:
        targetFps = 0;
        targetWidth = 640;
        quality = 50;
        break;
    }

    const session: MonitoringSession = {
      sessionId,
      deviceId: params.deviceId,
      mode: params.mode,
      initiatedBy: params.initiatedBy,
      initiatedRole: params.initiatedRole,
      branchId: params.branchId,
      labId: params.labId,
      targetFps,
      targetWidth,
      quality,
      startedAt: new Date(nowMs).toISOString(),
      lastActivityAtMs: nowMs,
      expiresAtMs: nowMs + ttlMs,
      active: true,
    };

    this.activeSessions.set(params.deviceId, session);
    return session;
  }

  public stopSession(deviceId: string): boolean {
    const existing = this.activeSessions.get(deviceId);
    if (existing) {
      existing.active = false;
      existing.mode = 'IDLE';
      existing.targetFps = 0;
      this.activeSessions.set(deviceId, existing);
      return true;
    }
    return false;
  }

  public getDeviceMonitoringProfile(deviceId: string): {
    mode: MonitoringMode;
    targetFps: number;
    targetWidth: number;
    quality: number;
    active: boolean;
    sessionId?: string;
  } {
    const nowMs = Date.now();
    
    // Check device-specific active monitoring session first
    const deviceSession = this.activeSessions.get(deviceId);
    if (deviceSession && deviceSession.active && deviceSession.expiresAtMs > nowMs) {
      deviceSession.lastActivityAtMs = nowMs;
      return {
        mode: deviceSession.mode,
        targetFps: deviceSession.targetFps,
        targetWidth: deviceSession.targetWidth,
        quality: deviceSession.quality,
        active: deviceSession.mode !== 'IDLE',
        sessionId: deviceSession.sessionId,
      };
    }

    // Fall back to global lab-wide session ('*')
    const globalSession = this.activeSessions.get('*');
    if (globalSession && globalSession.active && globalSession.expiresAtMs > nowMs) {
      return {
        mode: globalSession.mode,
        targetFps: globalSession.targetFps,
        targetWidth: globalSession.targetWidth,
        quality: globalSession.quality,
        active: globalSession.mode !== 'IDLE',
        sessionId: globalSession.sessionId,
      };
    }

    // Default fallback: IDLE mode (0 FPS - no continuous transmission)
    return {
      mode: 'IDLE',
      targetFps: 0,
      targetWidth: 640,
      quality: 50,
      active: false,
    };
  }

  public getAllActiveSessions(): MonitoringSession[] {
    const nowMs = Date.now();
    const result: MonitoringSession[] = [];
    for (const session of this.activeSessions.values()) {
      if (session.active && session.expiresAtMs > nowMs) {
        result.push(session);
      }
    }
    return result;
  }

  public touchSession(deviceId: string): void {
    const session = this.activeSessions.get(deviceId) || this.activeSessions.get('*');
    if (session) {
      const nowMs = Date.now();
      session.lastActivityAtMs = nowMs;
      session.expiresAtMs = nowMs + this.defaultTtlMs;
    }
  }

  public cleanupExpiredSessions(): void {
    const nowMs = Date.now();
    for (const [key, session] of this.activeSessions.entries()) {
      if (session.expiresAtMs <= nowMs && key !== '*') {
        session.active = false;
        session.mode = 'IDLE';
        session.targetFps = 0;
      }
    }
  }
}

export const monitoringSessionService = new MonitoringSessionService();
