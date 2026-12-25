import type { WebSocketMessage } from '../types/jarvis';

export type WsConnectionState = 'disconnected' | 'connecting' | 'connected';

interface WsClientOptions {
  url: string;
  onMessage: (msg: WebSocketMessage) => void;
  onStateChange: (state: WsConnectionState) => void;
}

/**
 * Resilient WebSocket client for real-time JARVIS backend communication.
 * Gracefully stays silent when the Python WebSocket endpoint is not yet running.
 */
export class JarvisWebSocketClient {
  private socket: WebSocket | null = null;
  private reconnectTimer: number | null = null;
  private closedByUser = false;
  private attempt = 0;
  private readonly options: WsClientOptions;

  constructor(options: WsClientOptions) {
    this.options = options;
  }

  connect(): void {
    if (this.closedByUser) return;
    const url = this.options.url.trim();
    if (!url.startsWith('ws://') && !url.startsWith('wss://')) {
      this.options.onStateChange('disconnected');
      return;
    }

    this.options.onStateChange('connecting');
    try {
      this.socket = new WebSocket(url);
    } catch {
      this.options.onStateChange('disconnected');
      this.scheduleReconnect();
      return;
    }

    this.socket.onopen = () => {
      this.attempt = 0;
      this.options.onStateChange('connected');
    };

    this.socket.onmessage = (event) => {
      try {
        const parsed = JSON.parse(String(event.data)) as WebSocketMessage;
        this.options.onMessage(parsed);
      } catch {
        // ignore malformed frames
      }
    };

    this.socket.onerror = () => {
      // handled in onclose
    };

    this.socket.onclose = () => {
      this.socket = null;
      this.options.onStateChange('disconnected');
      if (!this.closedByUser && this.attempt < 5) {
        this.scheduleReconnect();
      }
    };
  }

  send(data: unknown): boolean {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(data));
      return true;
    }
    return false;
  }

  disconnect(): void {
    this.closedByUser = true;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
    this.options.onStateChange('disconnected');
  }

  private scheduleReconnect(): void {
    this.attempt += 1;
    const delay = Math.min(15000, 1500 * Math.pow(1.6, this.attempt));
    this.reconnectTimer = window.setTimeout(() => {
      this.connect();
    }, delay);
  }
}
