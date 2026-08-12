/// <reference types="vite/client" />

// Minimal STOMP 1.2 client over the browser's native WebSocket.
// Connects to the Spring STOMP endpoint (/ws-raw) using a JWT Bearer token
// and subscribes to the user queue (/user/queue/notifications).

export interface StompNotification {
  id: number;
  title: string;
  message: string;
  read: boolean;
  createdAt?: string;
}

const WS_BASE: string = (() => {
  const apiBase: string = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080/api/v1';
  const wsBase = apiBase.replace(/^https?:\/\//, (proto) => (proto.startsWith('https') ? 'wss://' : 'ws://'));
  return wsBase.replace(/\/api\/v1\/?$/, '');
})();

function buildFrame(command: string, headers: Record<string, string> = {}, body = ''): string {
  let frame = command + '\n';
  for (const [key, value] of Object.entries(headers)) frame += `${key}:${value}\n`;
  frame += '\n';
  if (body) frame += body;
  return frame + '\x00';
}

interface ParsedFrame {
  command: string;
  headers: Record<string, string>;
  body: string;
}

function parseFrame(raw: string): ParsedFrame {
  const end = raw.indexOf('\x00');
  const head = end >= 0 ? raw.slice(0, end) : raw;
  const bodyStart = head.indexOf('\n\n');
  const headerPart = bodyStart >= 0 ? head.slice(0, bodyStart) : head;
  const body = bodyStart >= 0 ? head.slice(bodyStart + 2) : '';

  const lines = headerPart.split('\n');
  const command = lines[0] ?? '';
  const headers: Record<string, string> = {};
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;
    const colon = line.indexOf(':');
    if (colon > 0) headers[line.slice(0, colon)] = line.slice(colon + 1);
  }
  return { command, headers, body };
}

export class StompNotificationClient {
  private ws: WebSocket | null = null;
  private token: string | null = null;
  private shouldReconnect = false;
  private reconnectAttempt = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private buffer = '';

  onNotification: ((notification: StompNotification) => void) | null = null;
  onStatusChange: ((connected: boolean) => void) | null = null;

  connect(token: string): void {
    this.token = token;
    this.shouldReconnect = true;
    this.open();
  }

  disconnect(): void {
    this.shouldReconnect = false;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      try {
        this.ws.send(buildFrame('DISCONNECT'));
      } catch {
        // ignore
      }
      this.ws.close();
      this.ws = null;
    }
  }

  private open(): void {
    if (!this.token) return;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    let ws: WebSocket;
    try {
      ws = new WebSocket(`${WS_BASE}/ws-raw`, 'v12.stomp');
    } catch {
      this.scheduleReconnect();
      return;
    }
    this.ws = ws;
    this.buffer = '';

    ws.addEventListener('open', () => {
      this.reconnectAttempt = 0;
      ws.send(
        buildFrame('CONNECT', {
          'accept-version': '1.2',
          host: 'localhost',
          'heart-beat': '0,0',
          Authorization: `Bearer ${this.token}`,
        })
      );
    });

    ws.addEventListener('message', (event: MessageEvent) => {
      this.buffer += typeof event.data === 'string' ? event.data : String(event.data);
      this.drainFrames(ws);
    });

    ws.addEventListener('close', () => {
      this.onStatusChange?.(false);
      if (this.shouldReconnect) this.scheduleReconnect();
    });

    ws.addEventListener('error', () => {
      ws.close();
    });
  }

  private drainFrames(ws: WebSocket): void {
    let index = this.buffer.indexOf('\x00');
    while (index >= 0) {
      const raw = this.buffer.slice(0, index + 1);
      this.buffer = this.buffer.slice(index + 1);
      this.handleFrame(ws, parseFrame(raw));
      index = this.buffer.indexOf('\x00');
    }
  }

  private handleFrame(ws: WebSocket, frame: ParsedFrame): void {
    if (frame.command === 'CONNECTED') {
      this.onStatusChange?.(true);
      ws.send(
        buildFrame('SUBSCRIBE', {
          id: 'sub-notifications',
          destination: '/user/queue/notifications',
        })
      );
      return;
    }
    if (frame.command === 'MESSAGE') {
      try {
        const payload = JSON.parse(frame.body) as StompNotification;
        this.onNotification?.(payload);
      } catch {
        // Malformed payload, ignore
      }
      return;
    }
    if (frame.command === 'ERROR') {
      // Auth failures close the socket; the reconnect loop will retry with the latest token.
      this.onStatusChange?.(false);
      return;
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer) return;
    const delay = Math.min(15000, 1000 * 2 ** this.reconnectAttempt);
    this.reconnectAttempt += 1;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.open();
    }, delay);
  }
}

export const stompClient = new StompNotificationClient();
