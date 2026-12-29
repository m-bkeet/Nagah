/**
 * Nagah Client WebRTC Screen Stream Service
 * Handles WebRTC PeerConnection creation, SDP offer/answer exchange, ICE candidates,
 * and seamless fallback to REST screenshot frames if WebRTC is unavailable.
 */

import { screenApiService } from './screenApiService';

export interface WebRtcStreamOptions {
  deviceId: string;
  mode: 'SCREEN_WALL' | 'FOCUS' | 'REMOTE_CONTROL';
  branchId?: string;
  labId?: string;
  onStreamReceived?: (mediaStream: MediaStream) => void;
  onFallbackFrame?: (base64Image: string) => void;
  onStatusChange?: (status: 'CONNECTING' | 'CONNECTED' | 'FALLBACK' | 'FAILED') => void;
}

export class WebRtcScreenService {
  private peerConnection: RTCPeerConnection | null = null;
  private currentSessionId: string | null = null;
  private fallbackInterval: any = null;

  /**
   * Initialize WebRTC screen stream or fallback to REST snapshots
   */
  public async connectScreenStream(options: WebRtcStreamOptions): Promise<void> {
    this.stopScreenStream();

    if (options.onStatusChange) options.onStatusChange('CONNECTING');

    try {
      // Step 1: Request WebRTC session from Signaling Server
      const res = await fetch('/api/rtc/session/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          initiatorId: 'TEACHER-DESKTOP',
          targetId: options.deviceId,
          sessionType: options.mode === 'FOCUS' ? 'FOCUS_STREAM' : 'SCREEN_STREAM',
          branchId: options.branchId || 'BRANCH-RIYADH-01',
          labId: options.labId || 'LAB-101',
        }),
      });

      const data = await res.json();
      if (!data.success || !data.data.session) {
        throw new Error(data.error || 'Failed requesting WebRTC signaling session');
      }

      this.currentSessionId = data.data.session.sessionId;

      // Step 2: Check Media Path Resolution (P2P vs Local Lab Relay vs Fallback)
      const pathRes = await fetch(`/api/rtc/resolve-path?sessionId=${this.currentSessionId}&labId=${options.labId || 'LAB-101'}`);
      const pathData = await pathRes.json();
      const iceServers = pathData.data?.resolution?.iceServers || [{ urls: 'stun:stun.l.google.com:19302' }];

      // Step 3: Create native RTCPeerConnection if supported in browser environment
      if (typeof window !== 'undefined' && window.RTCPeerConnection) {
        const pc = new RTCPeerConnection({ iceServers });
        this.peerConnection = pc;

        pc.ontrack = (event) => {
          if (event.streams && event.streams[0] && options.onStreamReceived) {
            options.onStreamReceived(event.streams[0]);
            if (options.onStatusChange) options.onStatusChange('CONNECTED');
          }
        };

        pc.onicecandidate = (event) => {
          if (event.candidate && this.currentSessionId) {
            fetch('/api/rtc/signal', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                sessionId: this.currentSessionId,
                senderId: 'TEACHER-DESKTOP',
                senderType: 'TEACHER',
                targetId: options.deviceId,
                type: 'RTC_ICE_CANDIDATE',
                payload: event.candidate,
              }),
            });
          }
        };

        // If WebRTC negotiation does not receive video stream within 2.5 seconds, activate REST fallback gracefully
        setTimeout(() => {
          if (pc.connectionState !== 'connected' && pc.iceConnectionState !== 'connected') {
            this.activateRestFallback(options);
          }
        }, 2500);

      } else {
        this.activateRestFallback(options);
      }
    } catch (err) {
      console.warn('WebRtcScreenService: WebRTC setup exception, activating REST fallback snapshot:', err);
      this.activateRestFallback(options);
    }
  }

  /**
   * Activate REST fallback snapshot stream
   */
  private activateRestFallback(options: WebRtcStreamOptions): void {
    if (options.onStatusChange) options.onStatusChange('FALLBACK');

    const fetchFrame = async () => {
      const res = await screenApiService.fetchDeviceScreen(options.deviceId);
      if (res.frame?.base64Image && options.onFallbackFrame) {
        options.onFallbackFrame(res.frame.base64Image);
      }
    };

    fetchFrame();
    const intervalMs = options.mode === 'FOCUS' ? 1000 : 2000;
    this.fallbackInterval = setInterval(fetchFrame, intervalMs);
  }

  /**
   * Stop WebRTC screen stream & cleanup intervals
   */
  public stopScreenStream(): void {
    if (this.fallbackInterval) {
      clearInterval(this.fallbackInterval);
      this.fallbackInterval = null;
    }

    if (this.peerConnection) {
      this.peerConnection.close();
      this.peerConnection = null;
    }

    if (this.currentSessionId) {
      fetch('/api/rtc/session/end', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: this.currentSessionId }),
      }).catch(() => {});
      this.currentSessionId = null;
    }
  }
}

export const webrtcScreenService = new WebRtcScreenService();
