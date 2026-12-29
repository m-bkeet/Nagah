/**
 * Nagah Remote Control Session & Input Registry Service (Server-side)
 * Manages active remote control sessions, role authorization, event queueing,
 * replay protection, inactivity timeouts, and telemetry audit.
 */

export interface RemoteControlSession {
  sessionId: string;
  deviceId: string;
  controllerUserId: string;
  controllerRole: 'SUPER_ADMIN' | 'ADMIN' | 'AUTHORIZED_TRAINER';
  studentId?: string;
  studentCode?: string;
  branchId?: string;
  labId?: string;
  status: 'REQUESTED' | 'ACTIVE' | 'PAUSED' | 'ENDED' | 'TIMED_OUT' | 'DISCONNECTED' | 'DENIED';
  startedAt: string;
  lastActivityAt: number;
  endedAt?: string;
  mouseEventsCount: number;
  keyboardEventsCount: number;
  lastSequenceNumber: number;
}

export interface RemoteInputEvent {
  eventId: string;
  sessionId: string;
  deviceId: string;
  eventType: 'mousemove' | 'mousedown' | 'mouseup' | 'click' | 'dblclick' | 'wheel' | 'keydown' | 'keyup';
  xNormalized?: number; // 0.0 to 1.0
  yNormalized?: number; // 0.0 to 1.0
  button?: 'left' | 'right' | 'middle';
  clickCount?: number;
  deltaX?: number;
  deltaY?: number;
  key?: string;
  code?: string;
  modifiers?: {
    ctrl: boolean;
    shift: boolean;
    alt: boolean;
  };
  sequenceNumber: number;
  timestamp: number;
}

export class RemoteControlSessionRegistryService {
  private sessions: Map<string, RemoteControlSession> = new Map(); // deviceId -> Session
  private eventQueues: Map<string, RemoteInputEvent[]> = new Map(); // deviceId -> pending events for agent
  private inactivityTimeoutMs = 5 * 60 * 1000; // 5 minutes inactivity timeout

  constructor() {
    // Background cleanup timer for stale sessions & inactivity
    setInterval(() => {
      this.checkTimeouts();
    }, 30000);
  }

  /**
   * Request a new remote control session for a device with strict role and scope authorization
   */
  requestSession(params: {
    deviceId: string;
    controllerUserId: string;
    controllerRole: string;
    branchId?: string;
    labId?: string;
    deviceBranchId?: string;
    deviceLabId?: string;
  }): { success: boolean; session?: RemoteControlSession; error?: string } {
    // Validate role security
    const allowedRoles = ['SUPER_ADMIN', 'ADMIN', 'AUTHORIZED_TRAINER'];
    if (!allowedRoles.includes(params.controllerRole)) {
      return {
        success: false,
        error: `Unauthorized role '${params.controllerRole}'. Remote control requires SUPER_ADMIN, ADMIN, or AUTHORIZED_TRAINER.`
      };
    }

    // Branch / Lab scope authorization check
    if (params.controllerRole === 'AUTHORIZED_TRAINER' && params.branchId && params.deviceBranchId) {
      if (params.branchId !== params.deviceBranchId) {
        return {
          success: false,
          error: `Authorization denied: Trainer branch scope (${params.branchId}) does not match device branch (${params.deviceBranchId}).`
        };
      }
    }

    // Check if device already has active session
    const existing = this.sessions.get(params.deviceId);
    if (existing && (existing.status === 'ACTIVE' || existing.status === 'PAUSED')) {
      // If same controller, resume or return existing
      if (existing.controllerUserId === params.controllerUserId) {
        existing.status = 'ACTIVE';
        existing.lastActivityAt = Date.now();
        return { success: true, session: existing };
      }
      return {
        success: false,
        error: `Device '${params.deviceId}' is already under remote control by another controller (${existing.controllerUserId}).`
      };
    }

    const sessionId = `RC-SES-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;
    const newSession: RemoteControlSession = {
      sessionId,
      deviceId: params.deviceId,
      controllerUserId: params.controllerUserId,
      controllerRole: params.controllerRole as any,
      branchId: params.branchId,
      labId: params.labId,
      status: 'ACTIVE',
      startedAt: new Date().toISOString(),
      lastActivityAt: Date.now(),
      mouseEventsCount: 0,
      keyboardEventsCount: 0,
      lastSequenceNumber: 0
    };

    this.sessions.set(params.deviceId, newSession);
    this.eventQueues.set(params.deviceId, []);

    return { success: true, session: newSession };
  }

  getSession(deviceId: string): RemoteControlSession | null {
    const session = this.sessions.get(deviceId);
    if (!session) return null;

    // Check inactivity timeout
    if (Date.now() - session.lastActivityAt > this.inactivityTimeoutMs) {
      session.status = 'TIMED_OUT';
      session.endedAt = new Date().toISOString();
      return null;
    }

    return session;
  }

  updateSessionStatus(deviceId: string, status: RemoteControlSession['status']): boolean {
    const session = this.sessions.get(deviceId);
    if (!session) return false;
    session.status = status;
    if (status === 'ENDED' || status === 'TIMED_OUT' || status === 'DISCONNECTED') {
      session.endedAt = new Date().toISOString();
    }
    return true;
  }

  endSession(deviceId: string): boolean {
    const session = this.sessions.get(deviceId);
    if (!session) return false;
    session.status = 'ENDED';
    session.endedAt = new Date().toISOString();
    this.sessions.delete(deviceId);
    this.eventQueues.delete(deviceId);
    return true;
  }

  queueInputEvents(deviceId: string, events: RemoteInputEvent[]): { success: boolean; error?: string } {
    const session = this.getSession(deviceId);
    if (!session || session.status !== 'ACTIVE') {
      return { success: false, error: 'No active remote control session found for this device.' };
    }

    session.lastActivityAt = Date.now();
    let queue = this.eventQueues.get(deviceId);
    if (!queue) {
      queue = [];
      this.eventQueues.set(deviceId, queue);
    }

    for (const ev of events) {
      // Replay protection check
      if (ev.sequenceNumber <= session.lastSequenceNumber && ev.eventType !== 'mousemove') {
        continue; // skip outdated/replayed event
      }
      session.lastSequenceNumber = Math.max(session.lastSequenceNumber, ev.sequenceNumber);

      if (ev.eventType === 'mousemove' || ev.eventType === 'mousedown' || ev.eventType === 'mouseup' || ev.eventType === 'click' || ev.eventType === 'dblclick' || ev.eventType === 'wheel') {
        session.mouseEventsCount++;
      } else if (ev.eventType === 'keydown' || ev.eventType === 'keyup') {
        session.keyboardEventsCount++;
      }

      queue.push(ev);
    }

    // Keep queue bounded to last 200 events
    if (queue.length > 200) {
      queue.splice(0, queue.length - 200);
    }

    return { success: true };
  }

  pullPendingEvents(deviceId: string): RemoteInputEvent[] {
    const queue = this.eventQueues.get(deviceId);
    if (!queue || queue.length === 0) return [];
    
    // Take all pending events and clear queue
    const events = [...queue];
    queue.length = 0;
    return events;
  }

  private checkTimeouts() {
    const now = Date.now();
    for (const [deviceId, session] of this.sessions.entries()) {
      if (session.status === 'ACTIVE' && now - session.lastActivityAt > this.inactivityTimeoutMs) {
        session.status = 'TIMED_OUT';
        session.endedAt = new Date().toISOString();
        this.sessions.delete(deviceId);
        this.eventQueues.delete(deviceId);
      }
    }
  }
}

export const remoteControlSessionRegistry = new RemoteControlSessionRegistryService();
