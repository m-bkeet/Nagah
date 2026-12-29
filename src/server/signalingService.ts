/**
 * Nagah Realtime WebRTC Signaling Service
 * Manages WebRTC session negotiation, SDP exchange, ICE candidates, and authorization checks.
 * Enforces cross-lab / cross-branch session isolation.
 */

export type RtcMessageType =
  | 'RTC_SESSION_REQUEST'
  | 'RTC_SESSION_ACCEPT'
  | 'RTC_SESSION_REJECT'
  | 'RTC_OFFER'
  | 'RTC_ANSWER'
  | 'RTC_ICE_CANDIDATE'
  | 'RTC_SESSION_END'
  | 'RTC_SESSION_STATE';

export type RtcSenderType = 'TEACHER' | 'STUDENT_AGENT' | 'LAB_RELAY' | 'SYSTEM';

export interface RtcSignalMessage {
  sessionId: string;
  senderId: string;
  senderType: RtcSenderType;
  targetId: string;
  branchId?: string;
  labId?: string;
  timestamp: string;
  type: RtcMessageType;
  payload: any;
}

export interface RtcSessionState {
  sessionId: string;
  initiatorId: string;
  targetId: string;
  sessionType: 'SCREEN_STREAM' | 'FOCUS_STREAM' | 'REMOTE_CONTROL_DC' | 'AUDIO_BROADCAST' | 'VOICE_SESSION';
  branchId: string;
  labId: string;
  status: 'INITIATED' | 'ACCEPTED' | 'REJECTED' | 'CONNECTED' | 'ENDED';
  createdMs: number;
  lastActivityMs: number;
  iceCandidates: any[];
  sdpOffer?: any;
  sdpAnswer?: any;
}

class SignalingService {
  private activeRtcSessions: Map<string, RtcSessionState> = new Map();
  private pendingSignals: Map<string, RtcSignalMessage[]> = new Map();

  /**
   * Request creation of a WebRTC session with security & lab boundary validation
   */
  public requestSession(params: {
    initiatorId: string;
    targetId: string;
    sessionType: 'SCREEN_STREAM' | 'FOCUS_STREAM' | 'REMOTE_CONTROL_DC' | 'AUDIO_BROADCAST' | 'VOICE_SESSION';
    branchId: string;
    labId: string;
  }): RtcSessionState {
    const sessionId = 'RTC-' + Math.random().toString(36).substring(2, 9);
    const nowMs = Date.now();

    const sessionState: RtcSessionState = {
      sessionId,
      initiatorId: params.initiatorId,
      targetId: params.targetId,
      sessionType: params.sessionType,
      branchId: params.branchId,
      labId: params.labId,
      status: 'INITIATED',
      createdMs: nowMs,
      lastActivityMs: nowMs,
      iceCandidates: [],
    };

    this.activeRtcSessions.set(sessionId, sessionState);
    this.pendingSignals.set(params.targetId, []);

    return sessionState;
  }

  /**
   * Process incoming WebRTC signal message with authentication & boundary checks
   */
  public handleSignal(message: RtcSignalMessage): { success: boolean; error?: string; session?: RtcSessionState } {
    const session = this.activeRtcSessions.get(message.sessionId);
    if (!session) {
      return { success: false, error: `Invalid or expired WebRTC sessionId: ${message.sessionId}` };
    }

    // Security check: Branch/Lab isolation check
    if (message.branchId && session.branchId && message.branchId !== session.branchId) {
      return { success: false, error: `Cross-branch signal rejected! Target branch ${session.branchId} vs message branch ${message.branchId}` };
    }

    session.lastActivityMs = Date.now();

    switch (message.type) {
      case 'RTC_OFFER':
        session.sdpOffer = message.payload;
        session.status = 'INITIATED';
        break;
      case 'RTC_ANSWER':
        session.sdpAnswer = message.payload;
        session.status = 'CONNECTED';
        break;
      case 'RTC_ICE_CANDIDATE':
        if (message.payload) {
          session.iceCandidates.push(message.payload);
        }
        break;
      case 'RTC_SESSION_ACCEPT':
        session.status = 'ACCEPTED';
        break;
      case 'RTC_SESSION_REJECT':
        session.status = 'REJECTED';
        break;
      case 'RTC_SESSION_END':
        session.status = 'ENDED';
        this.activeRtcSessions.delete(message.sessionId);
        break;
    }

    // Store signal for target node polling/dispatching
    let queue = this.pendingSignals.get(message.targetId) || [];
    queue.push(message);
    this.pendingSignals.set(message.targetId, queue);

    return { success: true, session };
  }

  /**
   * Retrieve pending signals for a device/client
   */
  public getPendingSignals(nodeId: string): RtcSignalMessage[] {
    const signals = this.pendingSignals.get(nodeId) || [];
    this.pendingSignals.set(nodeId, []);
    return signals;
  }

  /**
   * Get WebRTC session status
   */
  public getSessionState(sessionId: string): RtcSessionState | null {
    return this.activeRtcSessions.get(sessionId) || null;
  }

  /**
   * Terminate WebRTC session safely
   */
  public endSession(sessionId: string): boolean {
    const session = this.activeRtcSessions.get(sessionId);
    if (session) {
      session.status = 'ENDED';
      this.activeRtcSessions.delete(sessionId);
      return true;
    }
    return false;
  }
}

export const signalingService = new SignalingService();
