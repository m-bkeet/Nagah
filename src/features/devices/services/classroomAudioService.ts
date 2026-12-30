/**
 * Nagah Trainer Classroom Audio Service
 * Manages trainer audio capture (MediaStream), device selection, push-to-talk,
 * audio broadcast, and 1-on-1 voice sessions with students.
 */

export interface ClassroomAudioStatus {
  isBroadcasting: boolean;
  isVoice1on1Active: boolean;
  activeDeviceId?: string;
  studentName?: string;
  isMuted: boolean;
  isPushToTalk: boolean;
  isPushToTalkActive: boolean;
  selectedInputDevice: string;
}

export class ClassroomAudioService {
  private mediaStream: MediaStream | null = null;
  private audioContext: AudioContext | null = null;
  private currentStatus: ClassroomAudioStatus = {
    isBroadcasting: false,
    isVoice1on1Active: false,
    isMuted: false,
    isPushToTalk: false,
    isPushToTalkActive: false,
    selectedInputDevice: 'default',
  };

  /**
   * Start Trainer Audio Broadcast to All or Selected Students
   */
  public async startAudioBroadcast(params: {
    labId: string;
    branchId: string;
    trainerId: string;
    mode: 'ALL_STUDENTS' | 'SELECTED_STUDENTS' | 'GROUP' | 'ENTIRE_LAB';
    targetDeviceIds?: string[];
    inputDeviceId?: string;
  }): Promise<boolean> {
    try {
      const res = await fetch('/api/audio/session/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      const data = await res.json();
      if (data.success) {
        this.currentStatus.isBroadcasting = true;
        this.currentStatus.selectedInputDevice = params.inputDeviceId || 'default';
        return true;
      }
      return false;
    } catch (err) {
      console.warn('ClassroomAudioService: startAudioBroadcast error:', err);
      return false;
    }
  }

  /**
   * Stop Audio Broadcast
   */
  public async stopAudioBroadcast(labId: string): Promise<boolean> {
    try {
      const res = await fetch('/api/audio/session/stop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ labId }),
      });
      const data = await res.json();
      if (data.success) {
        this.currentStatus.isBroadcasting = false;
        return true;
      }
      return false;
    } catch (err) {
      console.warn('ClassroomAudioService: stopAudioBroadcast error:', err);
      return false;
    }
  }

  /**
   * Start 1-on-1 Voice Session with Selected Student
   */
  public async startVoiceSession(params: {
    trainerId: string;
    trainerName: string;
    deviceId: string;
    studentName?: string;
    branchId: string;
    labId: string;
  }): Promise<boolean> {
    try {
      const res = await fetch('/api/audio/voice-session/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      const data = await res.json();
      if (data.success) {
        this.currentStatus.isVoice1on1Active = true;
        this.currentStatus.activeDeviceId = params.deviceId;
        this.currentStatus.studentName = params.studentName;
        return true;
      }
      return false;
    } catch (err) {
      console.warn('ClassroomAudioService: startVoiceSession error:', err);
      return false;
    }
  }

  /**
   * Stop 1-on-1 Voice Session
   */
  public async stopVoiceSession(deviceId: string): Promise<boolean> {
    try {
      const res = await fetch('/api/audio/voice-session/stop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deviceId }),
      });
      const data = await res.json();
      if (data.success) {
        this.currentStatus.isVoice1on1Active = false;
        this.currentStatus.activeDeviceId = undefined;
        this.currentStatus.studentName = undefined;
        return true;
      }
      return false;
    } catch (err) {
      console.warn('ClassroomAudioService: stopVoiceSession error:', err);
      return false;
    }
  }

  public getStatus(): ClassroomAudioStatus {
    return { ...this.currentStatus };
  }
}

export const classroomAudioService = new ClassroomAudioService();
