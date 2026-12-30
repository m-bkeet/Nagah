// Lightweight stub for 'ws' WebSocketServer on Cloudflare Workers (Lab WebSockets run on local LAN only).
export class WebSocketServer {
  clients = new Set();
  on() { return this; }
  close(cb) { if (typeof cb === 'function') cb(); }
  handleUpgrade() {}
}
export class WebSocket {
  static OPEN = 1;
  static CLOSED = 3;
}
export default WebSocket;
