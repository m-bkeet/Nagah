/**
 * Nagah Local Lab Relay & Media Path Resolver Service
 * Determines whether media streams (WebRTC screen, audio, data channel) should route
 * directly via Local P2P, Local Lab Relay, or Cloud TURN Fallback.
 * Ensures minimum cloud bandwidth consumption for local classrooms.
 */

export type MediaPathMode = 'LOCAL_P2P' | 'LOCAL_LAB_RELAY' | 'CLOUD_RELAY' | 'FALLBACK';

export interface LabRelayNode {
  relayId: string;
  branchId: string;
  labId: string;
  localIp: string;
  port: number;
  status: 'ACTIVE' | 'STANDBY' | 'OFFLINE';
  activeStreams: number;
  lastHeartbeatMs: number;
}

export interface MediaPathResolution {
  sessionId: string;
  preferredMode: MediaPathMode;
  targetAddress?: string;
  iceServers: Array<{ urls: string | string[]; username?: string; credential?: string }>;
  localRelayAvailable: boolean;
  relayId?: string;
  notes: string;
}

class LabRelayService {
  private registeredRelays: Map<string, LabRelayNode> = new Map();

  constructor() {
    // Seed standard default Local Lab Relay for demonstration labs
    this.registerRelay({
      relayId: 'RELAY-LAB-01',
      branchId: 'BRANCH-RIYADH-01',
      labId: 'LAB-101',
      localIp: '192.168.1.100',
      port: 8443,
      status: 'ACTIVE',
      activeStreams: 0,
      lastHeartbeatMs: Date.now(),
    });
  }

  public registerRelay(relay: LabRelayNode): void {
    this.registeredRelays.set(relay.labId, relay);
  }

  public resolvePath(params: {
    sessionId: string;
    branchId: string;
    labId: string;
    clientIp?: string;
    agentIp?: string;
  }): MediaPathResolution {
    const relay = this.registeredRelays.get(params.labId);
    const nowMs = Date.now();
    const isRelayActive = relay && relay.status === 'ACTIVE' && (nowMs - relay.lastHeartbeatMs < 60000);

    // Standard STUN servers for local P2P NAT traversal
    const defaultStunServers = [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' }
    ];

    if (isRelayActive && relay) {
      return {
        sessionId: params.sessionId,
        preferredMode: 'LOCAL_LAB_RELAY',
        targetAddress: `http://${relay.localIp}:${relay.port}`,
        iceServers: [
          { urls: `stun:${relay.localIp}:3478` },
          ...defaultStunServers
        ],
        localRelayAvailable: true,
        relayId: relay.relayId,
        notes: 'مسار محلي مباشر عالي السرعة موجه عبر سيرفر المعمل (Local Lab Relay) لتقليل استهلاك الباندويث.'
      };
    }

    return {
      sessionId: params.sessionId,
      preferredMode: 'LOCAL_P2P',
      iceServers: defaultStunServers,
      localRelayAvailable: false,
      notes: 'مسار P2P مباشر بين جهاز المدرب وجهاز المتدرب عبر الشبكة المحلية.'
    };
  }

  public updateHeartbeat(labId: string, activeStreams: number): void {
    const relay = this.registeredRelays.get(labId);
    if (relay) {
      relay.lastHeartbeatMs = Date.now();
      relay.activeStreams = activeStreams;
      relay.status = 'ACTIVE';
    }
  }

  public getRelayStatus(labId: string): LabRelayNode | null {
    return this.registeredRelays.get(labId) || null;
  }
}

export const labRelayService = new LabRelayService();
