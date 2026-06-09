import type { StreamEvent } from "./stream";

type Listener = (event: StreamEvent) => void;

type ConnectionState = "disconnected" | "connecting" | "connected";

class WebSocketClient {
  private ws: WebSocket | null = null;
  private url = "";
  private listeners: Listener[] = [];
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private reconnectAttempts = 0;
  private maxReconnectDelay = 30000;
  private _state: ConnectionState = "disconnected";
  private vehicleId = "v1";
  private vehicleName = "Vehicle 1";

  onEvent(listener: Listener): () => void {
    this.listeners.push(listener);
    return () => { this.listeners = this.listeners.filter((l) => l !== listener); };
  }

  off(listener: Listener) {
    this.listeners = this.listeners.filter((l) => l !== listener);
  }

  get state(): ConnectionState {
    return this._state;
  }

  setVehicle(id: string, name: string) {
    this.vehicleId = id;
    this.vehicleName = name;
  }

  connect(serverUrl: string) {
    this.url = serverUrl;
    this.reconnectAttempts = 0;
    this.doConnect();
  }

  disconnect() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this._state = "disconnected";
  }

  send(type: string, data?: any) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type, data, vehicleId: this.vehicleId, vehicleName: this.vehicleName }));
    }
  }

  private doConnect() {
    if (!this.url || this._state === "connecting") return;
    this._state = "connecting";
    this.notify("signal", { _wsState: "connecting" });

    try {
      this.ws = new WebSocket(this.url);
    } catch {
      this.scheduleReconnect();
      return;
    }

    this.ws.onopen = () => {
      this._state = "connected";
      this.reconnectAttempts = 0;
      this.notify("signal", { _wsState: "connected" });
      this.send("register", { vehicleId: this.vehicleId, vehicleName: this.vehicleName });
    };

    this.ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === "pong" || msg.type === "connected" || msg.type === "registered") return;
        if (msg.type === "alert" || msg.type === "dtc" || msg.type === "frame") {
          this.notify(msg.type, msg.data || msg);
        }
      } catch {
        // ignore
      }
    };

    this.ws.onclose = () => {
      this._state = "disconnected";
      this.notify("signal", { _wsState: "disconnected" });
      this.scheduleReconnect();
    };

    this.ws.onerror = () => {
      this.ws?.close();
    };
  }

  private scheduleReconnect() {
    if (this.reconnectTimer) return;
    const delay = Math.min(1000 * 2 ** this.reconnectAttempts, this.maxReconnectDelay);
    this.reconnectAttempts++;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.doConnect();
    }, delay);
  }

  private notify(type: string, data?: any) {
    this.listeners.forEach((l) => l({ type, data } as StreamEvent));
  }
}

export const wsClient = new WebSocketClient();
