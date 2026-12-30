/**
 * Nagah Smart Lab Audio & Broadcast Session Manager
 * Handles audio stream state, audio broadcast target modes (ALL, SELECTED, GROUP, LAB),
 * Push-To-Talk state, audio device discovery, and audio privacy / failsafes.
 */

import { classroomEventBus } from './classroomEventBus';

export type AudioBroadcastMode = 'ALL_STUDENTS' | 'SELECTED_STUDENTS' | 'GROUP' | 'ENTIRE_LAB';

export interface AudioInputDevice {
  deviceId: string;
  label: string;
  kind: 'audioinput';
  isDefault: boolean;
  sampleRate: number;
  channels: number;
}

export interface AudioSessionState {
  audioSessionId: string;
  labId: string;
  branchId: string;
  initiatedBy: string;
  mode: AudioBroadcastMode;
  targetDeviceIds: string[];
  inputDeviceId: string;
  isMuted: boolean;
  isPushToTalk: boolean;
  isPushToTalkActive: boolean;
  status: 'ACTIVE' | 'MUTED' | 'ENDED';
  startedAt: string;
  sampleRate: number;
}

class AudioSessionService {
  private activeAudioSessions: Map<string, AudioSessionState> = new Map();

  /**
   * Available input devices discovered on trainer machine / browser
   */
  public getAvailableAudioInputDevices(): AudioInputDevice[] {
    return [
      { deviceId: 'default', label: 'ميكروفون النظام الافتراضي (System Default Microphone)', kind: 'audioinput', isDefault: true, sampleRate: 48000, channels: 2 },
      { deviceId: 'mic-usb-headset', label: 'سماعة الرأس USB Professional Headset', kind: 'audioinput', isDefault: false, sampleRate: 48000, channels: 1 },
      { deviceId: 'mic-airpods', label: 'سماعات بلوتوث Wireless Bluetooth AirPods', kind: 'audioinput', isDefault: false, sampleRate: 16000, channels: 1 },
      { deviceId: 'mic-array-laptop', label: 'الميكروفون الداخلي للجهاز (Realtek High Definition Audio)', kind: 'audioinput', isDefault: false, sampleRate: 48000, channels: 2 },
    ];
  }

  /**
   * Start Live Audio Broadcast
   */
  public startAudioBroadcast(params: {
    labId: string;
    branchId: string;
    initiatedBy: string;
    mode: AudioBroadcastMode;
    targetDeviceIds?: string[];
    inputDeviceId?: string;
    isPushToTalk?: boolean;
  }): AudioSessionState {
    const audioSessionId = 'AUDIO-' + Math.random().toString(36).substring(2, 9);
    const nowIso = new Date().toISOString();

    const session: AudioSessionState = {
      audioSessionId,
      labId: params.labId,
      branchId: params.branchId,
      initiatedBy: params.initiatedBy,
      mode: params.mode,
      targetDeviceIds: params.targetDeviceIds || [],
      inputDeviceId: params.inputDeviceId || 'default',
      isMuted: false,
      isPushToTalk: params.isPushToTalk || false,
      isPushToTalkActive: !params.isPushToTalk,
      status: 'ACTIVE',
      startedAt: nowIso,
      sampleRate: 48000,
    };

    this.activeAudioSessions.set(params.labId, session);

    classroomEventBus.publish('AUDIO_SESSION_STARTED', {
      audioSessionId,
      mode: params.mode,
      inputDeviceId: session.inputDeviceId,
      targetCount: session.targetDeviceIds.length,
    }, {
      sessionId: audioSessionId,
      branchId: params.branchId,
      labId: params.labId,
      actorId: params.initiatedBy,
      actorRole: 'TRAINER',
    });

    return session;
  }

  /**
   * Toggle Mute / Push-to-Talk state
   */
  public setAudioMute(labId: string, isMuted: boolean): AudioSessionState | null {
    const session = this.activeAudioSessions.get(labId);
    if (session) {
      session.isMuted = isMuted;
      session.status = isMuted ? 'MUTED' : 'ACTIVE';
      return session;
    }
    return null;
  }

  /**
   * Handle Push-to-Talk Press / Release
   */
  public setPushToTalkActive(labId: string, isActive: boolean): AudioSessionState | null {
    const session = this.activeAudioSessions.get(labId);
    if (session && session.isPushToTalk) {
      session.isPushToTalkActive = isActive;
      session.isMuted = !isActive;
      session.status = isActive ? 'ACTIVE' : 'MUTED';
      return session;
    }
    return null;
  }

  /**
   * Stop Live Audio Broadcast (Failsafe trigger)
   */
  public stopAudioBroadcast(labId: string): boolean {
    const session = this.activeAudioSessions.get(labId);
    if (session) {
      session.status = 'ENDED';
      this.activeAudioSessions.delete(labId);

      classroomEventBus.publish('AUDIO_SESSION_ENDED', {
        audioSessionId: session.audioSessionId,
      }, {
        sessionId: session.audioSessionId,
        branchId: session.branchId,
        labId: session.labId,
        actorId: session.initiatedBy,
        actorRole: 'TRAINER',
      });

      return true;
    }
    return false;
  }

  /**
   * Get current active audio broadcast state for lab
   */
  public getActiveAudioSession(labId: string): AudioSessionState | null {
    return this.activeAudioSessions.get(labId) || null;
  }
}

export const audioSessionService = new AudioSessionService();
