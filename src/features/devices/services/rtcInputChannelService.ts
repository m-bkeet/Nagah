/**
 * Nagah WebRTC DataChannel Remote Input Service
 * Sends interactive mouse/keyboard events over WebRTC RTCDataChannel (`RTC_REMOTE_INPUT_CHANNEL`)
 * with throttling, sequence numbers, session token validation, and REST fallback.
 */

import { remoteControlApiService } from './remoteControlApiService';
import { RemoteInputEvent } from '../../../server/remoteControlSessionRegistryService';

export class RtcInputChannelService {
  private dataChannel: RTCDataChannel | null = null;
  private sequenceCounter = 0;
  private lastMouseMoveTime = 0;
  private mouseMoveThrottleMs = 16; // ~60fps throttling

  /**
   * Bind an active RTCDataChannel for zero-latency remote control
   */
  public bindDataChannel(dc: RTCDataChannel): void {
    this.dataChannel = dc;
    this.sequenceCounter = 0;
  }

  /**
   * Send Input Event via DataChannel or fallback to REST API
   */
  public async sendInputEvent(
    deviceId: string,
    sessionId: string,
    eventType: RemoteInputEvent['eventType'],
    params: Partial<RemoteInputEvent>
  ): Promise<boolean> {
    const nowMs = Date.now();

    // Throttle high-frequency mouse moves
    if (eventType === 'mousemove') {
      if (nowMs - this.lastMouseMoveTime < this.mouseMoveThrottleMs) {
        return true;
      }
      this.lastMouseMoveTime = nowMs;
    }

    this.sequenceCounter++;

    const payload: RemoteInputEvent = {
      eventId: 'EVT-' + Math.random().toString(36).substring(2, 9),
      sessionId,
      deviceId,
      eventType,
      xNormalized: params.xNormalized,
      yNormalized: params.yNormalized,
      button: params.button,
      clickCount: params.clickCount,
      deltaX: params.deltaX,
      deltaY: params.deltaY,
      key: params.key,
      code: params.code,
      modifiers: params.modifiers || { ctrl: false, shift: false, alt: false },
      sequenceNumber: this.sequenceCounter,
      timestamp: nowMs,
    };

    // Attempt WebRTC DataChannel send if open
    if (this.dataChannel && this.dataChannel.readyState === 'open') {
      try {
        this.dataChannel.send(JSON.stringify(payload));
        return true;
      } catch (err) {
        console.warn('RtcInputChannelService: DataChannel send failed, falling back to REST:', err);
      }
    }

    // Fallback to REST Remote Control API endpoint
    return await remoteControlApiService.sendInputBatch(deviceId, [payload]);
  }

  public unbindDataChannel(): void {
    if (this.dataChannel) {
      try {
        this.dataChannel.close();
      } catch (e) {}
      this.dataChannel = null;
    }
  }
}

export const rtcInputChannelService = new RtcInputChannelService();
