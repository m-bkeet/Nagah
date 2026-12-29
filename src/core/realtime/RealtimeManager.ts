// ============================================================================
// Nagah Realtime Connection Manager & Transport Layer
// Official System: Nagah (النجاح للتدريب والاستشارات)
// Resilient Multi-Transport: WebSocket | Supabase Realtime | REST Fallback
// ============================================================================

export type ConnectionState = 
  | 'CONNECTED' 
  | 'CONNECTING' 
  | 'DISCONNECTED' 
  | 'RECONNECTING' 
  | 'DEGRADED' 
  | 'NOT_CONFIGURED' 
  | 'ERROR';

export type TransportType = 'WEBSOCKET' | 'SUPABASE_REALTIME' | 'REST_FALLBACK';

export interface ServiceHealthStatus {
  frontend: { status: 'CONNECTED' | 'DEGRADED' | 'ERROR'; latencyMs: number };
  backend: { status: 'CONNECTED' | 'CONNECTING' | 'DISCONNECTED' | 'DEGRADED' | 'ERROR'; latencyMs: number; version?: string };
  database: { status: 'CONNECTED' | 'CONFIGURED' | 'DISCONNECTED' | 'ERROR'; type: string; latencyMs: number };
  realtime: { status: ConnectionState; transport: TransportType; lastHeartbeat?: string };
  auth: { status: 'CONNECTED' | 'CONFIGURED' | 'ERROR'; provider: string };
  aiGateway: { status: 'CONNECTED' | 'CONFIGURED' | 'DEGRADED' | 'ERROR'; provider: string; model: string };
  windowsAgent: { status: 'ONLINE' | 'OFFLINE' | 'HARDWARE_REQUIRED'; activeDevices: number };
}

export type RealtimeEventCallback = (payload: any) => void;

class RealtimeConnectionManager {
  private static instance: RealtimeConnectionManager;
  private state: ConnectionState = 'CONNECTING';
  private currentTransport: TransportType = 'REST_FALLBACK';
  private socket: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 3;
  private baseReconnectDelayMs = 2000;
  private maxReconnectDelayMs = 15000;
  private reconnectTimer: any = null;
  private pollingTimer: any = null;
  private listeners: Map<string, Set<RealtimeEventCallback>> = new Map();
  private stateChangeListeners: Set<(state: ConnectionState, transport: TransportType) => void> = new Set();
  private lastHeartbeat: Date | null = null;

  private constructor() {
    // Start initial connection attempt gracefully
    this.init();
  }

  public static getInstance(): RealtimeConnectionManager {
    if (!RealtimeConnectionManager.instance) {
      RealtimeConnectionManager.instance = new RealtimeConnectionManager();
    }
    return RealtimeConnectionManager.instance;
  }

  public init() {
    this.cleanup();
    this.setState('CONNECTING', 'WEBSOCKET');

    // Attempt WebSocket connection safely if available
    try {
      if (typeof window !== 'undefined') {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const host = window.location.host;
        const wsUrl = `${protocol}//${host}/ws/realtime`;

        // Check if we are in an environment that permits WebSocket
        this.attemptWebSocket(wsUrl);
      } else {
        this.fallbackToRest();
      }
    } catch (err) {
      console.warn('Realtime: WebSocket initialization exception, falling back to REST transport:', err);
      this.fallbackToRest();
    }
  }

  private attemptWebSocket(url: string) {
    try {
      // In sandboxed/preview environments or before server WS handler is open,
      // wrap WebSocket creation with comprehensive defensive guards
      const ws = new WebSocket(url);
      this.socket = ws;

      let connectionEstablished = false;

      ws.onopen = () => {
        connectionEstablished = true;
        this.reconnectAttempts = 0;
        this.lastHeartbeat = new Date();
        this.setState('CONNECTED', 'WEBSOCKET');
        this.dispatch('system:connected', { transport: 'WEBSOCKET', timestamp: new Date().toISOString() });
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          this.lastHeartbeat = new Date();
          if (data.event) {
            this.dispatch(data.event, data.payload);
          }
        } catch (e) {
          // Ignore parse errors on raw frames
        }
      };

      ws.onerror = (err) => {
        // Defensive: Do not trigger unhandled exceptions
        if (!connectionEstablished) {
          // Silent degradation on initial failed handshake
          this.handleSocketFailure();
        }
      };

      ws.onclose = () => {
        if (connectionEstablished) {
          this.scheduleReconnect();
        } else {
          this.handleSocketFailure();
        }
      };

      // Set a 3-second connection timeout guard
      setTimeout(() => {
        if (!connectionEstablished && this.socket === ws) {
          try {
            ws.close();
          } catch (e) {
            // ignore
          }
          this.handleSocketFailure();
        }
      }, 3000);

    } catch (e) {
      this.handleSocketFailure();
    }
  }

  private handleSocketFailure() {
    this.reconnectAttempts++;
    if (this.reconnectAttempts <= this.maxReconnectAttempts) {
      this.scheduleReconnect();
    } else {
      this.fallbackToRest();
    }
  }

  private scheduleReconnect() {
    this.setState('RECONNECTING', 'WEBSOCKET');
    const delay = Math.min(
      this.baseReconnectDelayMs * Math.pow(1.5, this.reconnectAttempts),
      this.maxReconnectDelayMs
    );

    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = setTimeout(() => {
      if (typeof window !== 'undefined') {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const host = window.location.host;
        this.attemptWebSocket(`${protocol}//${host}/ws/realtime`);
      }
    }, delay);
  }

  private fallbackToRest() {
    if (this.socket) {
      try {
        this.socket.close();
      } catch (e) {}
      this.socket = null;
    }
    // Set Degraded mode with active REST Fallback
    this.setState('DEGRADED', 'REST_FALLBACK');
    this.startRestPolling();
  }

  private startRestPolling() {
    if (this.pollingTimer) clearInterval(this.pollingTimer);

    // Initial check
    this.performRestPoll();

    // Poll every 12 seconds for fresh device & system events
    this.pollingTimer = setInterval(() => {
      this.performRestPoll();
    }, 12000);
  }

  private async performRestPoll() {
    try {
      const response = await fetch('/api/health', {
        headers: { 'Accept': 'application/json' },
        cache: 'no-store'
      });
      if (response.ok) {
        this.lastHeartbeat = new Date();
        this.dispatch('heartbeat:tick', {
          timestamp: new Date().toISOString(),
          transport: 'REST_FALLBACK',
          status: 'healthy'
        });
      }
    } catch (e) {
      // Backend is temporarily unreachable or offline
    }
  }

  private setState(newState: ConnectionState, transport: TransportType) {
    this.state = newState;
    this.currentTransport = transport;
    this.stateChangeListeners.forEach(listener => {
      try {
        listener(newState, transport);
      } catch (e) {
        console.error('Realtime: Error in state listener:', e);
      }
    });
  }

  public getState(): ConnectionState {
    return this.state;
  }

  public getTransport(): TransportType {
    return this.currentTransport;
  }

  public getLastHeartbeat(): Date | null {
    return this.lastHeartbeat;
  }

  public onStateChange(listener: (state: ConnectionState, transport: TransportType) => void): () => void {
    this.stateChangeListeners.add(listener);
    // Send immediate current state
    listener(this.state, this.currentTransport);
    return () => {
      this.stateChangeListeners.delete(listener);
    };
  }

  public subscribe(event: string, callback: RealtimeEventCallback): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);

    return () => {
      const set = this.listeners.get(event);
      if (set) {
        set.delete(callback);
        if (set.size === 0) {
          this.listeners.delete(event);
        }
      }
    };
  }

  public dispatch(event: string, payload: any) {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      callbacks.forEach(cb => {
        try {
          cb(payload);
        } catch (err) {
          console.error(`Realtime: Error dispatching event "${event}":`, err);
        }
      });
    }
  }

  public broadcast(event: string, payload: any): boolean {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      try {
        this.socket.send(JSON.stringify({ event, payload, timestamp: new Date().toISOString() }));
        return true;
      } catch (e) {
        console.warn('Realtime: Failed to send via WebSocket:', e);
      }
    }
    // Fallback: Dispatch locally
    this.dispatch(event, payload);
    return false;
  }

  public retryConnection() {
    this.reconnectAttempts = 0;
    this.init();
  }

  public cleanup() {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    if (this.pollingTimer) clearInterval(this.pollingTimer);
    if (this.socket) {
      try {
        this.socket.onopen = null;
        this.socket.onmessage = null;
        this.socket.onerror = null;
        this.socket.onclose = null;
        this.socket.close();
      } catch (e) {}
      this.socket = null;
    }
  }
}

export const realtimeManager = RealtimeConnectionManager.getInstance();
