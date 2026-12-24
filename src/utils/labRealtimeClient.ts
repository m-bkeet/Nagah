// Zero-quota WebSocket client for instant Lab classroom sync (with automatic reconnect)

export type LabWsEventHandler = (data: any) => void;

export interface LabWsConnection {
  send: (event: string, data?: any) => boolean;
  isConnected: () => boolean;
  close: () => void;
}

export function connectLabWebSocket(options: {
  role: 'trainer' | 'student';
  token?: string;
  branchId?: string;
  studentCode?: string;
  studentName?: string;
  onStatusChange?: (connected: boolean) => void;
  onEvent: (event: string, data: any) => void;
}): LabWsConnection {
  let ws: WebSocket | null = null;
  let closedByCaller = false;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let pingTimer: ReturnType<typeof setInterval> | null = null;
  let retryDelay = 1500;
  let connected = false;

  const setConnected = (val: boolean) => {
    if (connected !== val) {
      connected = val;
      options.onStatusChange?.(val);
    }
  };

  const buildUrl = () => {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const qs = new URLSearchParams();
    qs.set('role', options.role);
    if (options.token) qs.set('token', options.token);
    if (options.branchId) qs.set('branchId', options.branchId);
    if (options.studentCode) qs.set('code', options.studentCode);
    if (options.studentName) qs.set('name', options.studentName);
    return `${proto}//${window.location.host}/ws/lab?${qs.toString()}`;
  };

  const isServerlessWsUnsupported =
    typeof window !== 'undefined' &&
    /(^|\.)vercel\.app$/i.test(window.location.hostname || '');

  if (isServerlessWsUnsupported) {
    options.onStatusChange?.(false);
    return {
      send: () => false,
      isConnected: () => false,
      close: () => {}
    };
  }

  const openSocket = () => {
    if (closedByCaller || typeof WebSocket === 'undefined') return;
    try {
      ws = new WebSocket(buildUrl());
    } catch {
      scheduleReconnect();
      return;
    }

    ws.onopen = () => {
      retryDelay = 1500;
      setConnected(true);
      if (pingTimer) clearInterval(pingTimer);
      pingTimer = setInterval(() => {
        if (ws && ws.readyState === WebSocket.OPEN) {
          try {
            ws.send(JSON.stringify({ event: 'ping' }));
          } catch {}
        }
      }, 25000);
    };

    ws.onmessage = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.data || '{}'));
        if (parsed?.event && parsed.event !== 'pong') {
          options.onEvent(parsed.event, parsed.data);
        }
      } catch {}
    };

    ws.onclose = () => {
      setConnected(false);
      if (pingTimer) {
        clearInterval(pingTimer);
        pingTimer = null;
      }
      if (!closedByCaller) {
        scheduleReconnect();
      }
    };

    ws.onerror = () => {
      try {
        ws?.close();
      } catch {}
    };
  };

  const scheduleReconnect = () => {
    if (closedByCaller) return;
    if (reconnectTimer) clearTimeout(reconnectTimer);
    reconnectTimer = setTimeout(() => {
      retryDelay = Math.min(retryDelay * 1.6, 15000);
      openSocket();
    }, retryDelay);
  };

  openSocket();

  return {
    send: (event: string, data?: any) => {
      if (ws && ws.readyState === WebSocket.OPEN) {
        try {
          ws.send(JSON.stringify({ event, data }));
          return true;
        } catch {
          return false;
        }
      }
      return false;
    },
    isConnected: () => connected,
    close: () => {
      closedByCaller = true;
      setConnected(false);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (pingTimer) clearInterval(pingTimer);
      try {
        ws?.close();
      } catch {}
    }
  };
}
