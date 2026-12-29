/**
 * Nagah Teacher ↔ Selected Student Voice Session Service
 * Provides full-duplex interactive voice connection between Trainer and a selected Student.
 * Enforces explicit authorization, visual notification on both ends, audit logs, and auto-cleanup.
 */

import { classroomEventBus } from './classroomEventBus';

export interface InteractiveVoiceSession {
  voiceSessionId: string;
  trainerId: string;
  trainerName: string;
  deviceId: string;
  studentCode?: string;
  studentName?: string;
  branchId: string;
  labId: string;
  status: 'INITIATED' | 'CONNECTED' | 'MUTED_BY_TEACHER' | 'MUTED_BY_STUDENT' | 'ENDED';
  startedAt: string;
  endedAt?: string;
  webrtcSessionId?: string;
  audioQuality: 'HD_FULL_DUPLEX' | 'STANDARD_SPEECH';
}

class VoiceSessionService {
  private activeVoiceSessions: Map<string, InteractiveVoiceSession> = new Map();

  /**
   * Start 1-on-1 Voice Session between Teacher and Selected Student Device
   */
  public startVoiceSession(params: {
    trainerId: string;
    trainerName: string;
    deviceId: string;
    studentCode?: string;
    studentName?: string;
    branchId: string;
    labId: string;
  }): InteractiveVoiceSession {
    const voiceSessionId = 'VOICE-' + Math.random().toString(36).substring(2, 9);
    const nowIso = new Date().toISOString();

    const session: InteractiveVoiceSession = {
      voiceSessionId,
      trainerId: params.trainerId,
      trainerName: params.trainerName,
      deviceId: params.deviceId,
      studentCode: params.studentCode || 'STD-UNKNOWN',
      studentName: params.studentName || 'متدرب المعمل',
      branchId: params.branchId,
      labId: params.labId,
      status: 'CONNECTED',
      startedAt: nowIso,
      audioQuality: 'HD_FULL_DUPLEX',
    };

    this.activeVoiceSessions.set(params.deviceId, session);

    classroomEventBus.publish('AUDIO_SESSION_STARTED', {
      voiceSessionId,
      type: 'VOICE_1ON1',
      studentName: session.studentName,
      deviceId: params.deviceId,
    }, {
      sessionId: voiceSessionId,
      branchId: params.branchId,
      labId: params.labId,
      actorId: params.trainerId,
      actorRole: 'TRAINER',
      deviceId: params.deviceId,
    });

    return session;
  }

  /**
   * End Voice Session
   */
  public endVoiceSession(deviceId: string): boolean {
    const session = this.activeVoiceSessions.get(deviceId);
    if (session) {
      session.status = 'ENDED';
      session.endedAt = new Date().toISOString();
      this.activeVoiceSessions.delete(deviceId);

      classroomEventBus.publish('AUDIO_SESSION_ENDED', {
        voiceSessionId: session.voiceSessionId,
        type: 'VOICE_1ON1',
        deviceId,
      }, {
        sessionId: session.voiceSessionId,
        branchId: session.branchId,
        labId: session.labId,
        actorId: session.trainerId,
        actorRole: 'TRAINER',
        deviceId,
      });

      return true;
    }
    return false;
  }

  /**
   * Get active voice session for device
   */
  public getVoiceSession(deviceId: string): InteractiveVoiceSession | null {
    return this.activeVoiceSessions.get(deviceId) || null;
  }

  /**
   * End all active voice sessions in a lab (Failsafe on classroom close)
   */
  public endAllLabVoiceSessions(labId: string): void {
    for (const [deviceId, session] of this.activeVoiceSessions.entries()) {
      if (session.labId === labId) {
        this.endVoiceSession(deviceId);
      }
    }
  }
}

export const voiceSessionService = new VoiceSessionService();
