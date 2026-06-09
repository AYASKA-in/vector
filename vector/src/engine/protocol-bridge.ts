import { stream, type LiveSignal } from "./stream";
import { protocolConfig } from "./protocol-config";
import type { FrameProtocol } from "./protocol-frames";

export interface ProtocolSignalSource {
  signalName: string;
  currentProtocol: FrameProtocol;
  availableProtocols: FrameProtocol[];
  id: string;
  raw: string;
  healthy: boolean;
}

type ProtocolPriority = FrameProtocol[];

const SIGNAL_PROTOCOL_MAP: Record<string, { pid?: number; canId?: number; linIndex?: number }> = {
  "Engine RPM": { pid: 0x0C, canId: 0x7DF, linIndex: 1 },
  "Coolant Temp": { pid: 0x05, canId: 0x7DF, linIndex: 2 },
  "Battery Voltage": { pid: 0x42, canId: 0x7DF, linIndex: 3 },
  "Vehicle Speed": { pid: 0x0D, canId: 0x7DF, linIndex: 4 },
  "Throttle Position": { pid: 0x11, canId: 0x7DF, linIndex: 5 },
  "Brake Pressure": { pid: undefined, canId: 0x7E0, linIndex: 6 },
  "Battery Current": { pid: undefined, canId: 0x7E0, linIndex: 7 },
  "Oil Pressure": { pid: undefined, canId: 0x7E0, linIndex: 8 },
  "Fuel Level": { pid: 0x2F, canId: 0x7E0, linIndex: 9 },
  "Exhaust Temp": { pid: undefined, canId: 0x7E0, linIndex: 10 },
};

const DEFAULT_PRIORITY: ProtocolPriority = ["CAN", "OBD-II", "LIN", "UART"];

class ProtocolBridge {
  private signalSources: Map<string, ProtocolSignalSource> = new Map();
  private protocolHealth: Record<FrameProtocol, boolean> = {
    CAN: true,
    LIN: true,
    "OBD-II": true,
    UART: true,
  };
  private priority: ProtocolPriority = [...DEFAULT_PRIORITY];
  private listeners: Array<(sources: ProtocolSignalSource[]) => void> = [];
  private initialized = false;
  private cleanupFns: Array<() => void> = [];

  init() {
    if (this.initialized) return;
    this.initialized = true;
    const unsub = stream.onEvent((event) => {
      if (event.type === "signal") {
        const s = event.data as LiveSignal;
        this.resolveSignalSource(s);
      }
      if (event.type === "frame") {
        const frame = event.data;
        this.protocolHealth[frame.protocol as FrameProtocol] = true;
      }
    });
    this.cleanupFns.push(unsub);
  }

  private resolveSignalSource(signal: LiveSignal) {
    const meta = SIGNAL_PROTOCOL_MAP[signal.name];
    if (!meta) return;

    const available: FrameProtocol[] = [];
    this.priority.forEach((p) => {
      if (this.protocolHealth[p] && this.canProtocolProvide(p, signal.name)) {
        available.push(p);
      }
    });

    const currentProtocol = available.length > 0 ? available[0] : this.priority.find((p) => this.protocolHealth[p]) || this.priority[0];
    const canId = meta.canId;
    const pid = meta.pid;
    const linIndex = meta.linIndex;
    let raw = "";

    switch (currentProtocol) {
      case "CAN":
        raw = `${canId ? "0x" + canId.toString(16).toUpperCase() : ""}#${Math.round(signal.value).toString(16)}`;
        break;
      case "OBD-II":
        raw = `01 ${pid ? "0x" + pid.toString(16).toUpperCase() : ""} ${Math.round(signal.value)}`;
        break;
      case "LIN":
        raw = `ID:${linIndex || 0} VAL:${Math.round(signal.value)}`;
        break;
      case "UART":
        raw = `${signal.name}=${signal.value.toFixed(1)}`;
        break;
    }

    const id = currentProtocol === "CAN" ? (canId ? `0x${canId.toString(16).toUpperCase()}` : "N/A")
      : currentProtocol === "OBD-II" ? (pid ? `PID 0x${pid.toString(16).toUpperCase()}` : "N/A")
      : currentProtocol === "LIN" ? `Frame ${linIndex || 0}`
      : `UART`;

    const source: ProtocolSignalSource = {
      signalName: signal.name,
      currentProtocol,
      availableProtocols: available,
      id,
      raw,
      healthy: signal.healthy,
    };

    this.signalSources.set(signal.name, source);
    this.notify();
  }

  private canProtocolProvide(protocol: FrameProtocol, signalName: string): boolean {
    const meta = SIGNAL_PROTOCOL_MAP[signalName];
    if (!meta) return false;
    switch (protocol) {
      case "CAN": return meta.canId !== undefined;
      case "OBD-II": return meta.pid !== undefined;
      case "LIN": return meta.linIndex !== undefined;
      case "UART": return true;
    }
  }

  degradeProtocol(protocol: FrameProtocol) {
    this.protocolHealth[protocol] = false;
    this.notify();
  }

  restoreProtocol(protocol: FrameProtocol) {
    this.protocolHealth[protocol] = true;
    this.notify();
  }

  setPriority(priority: ProtocolPriority) {
    this.priority = priority;
    this.notify();
  }

  getSignalSource(signalName: string): ProtocolSignalSource | undefined {
    return this.signalSources.get(signalName);
  }

  getAllSources(): ProtocolSignalSource[] {
    return Array.from(this.signalSources.values());
  }

  getProtocolHealth(): Record<FrameProtocol, boolean> {
    return { ...this.protocolHealth };
  }

  onChange(listener: (sources: ProtocolSignalSource[]) => void): () => void {
    this.listeners.push(listener);
    return () => { this.listeners = this.listeners.filter((l) => l !== listener); };
  }

  off(listener: (sources: ProtocolSignalSource[]) => void) {
    this.listeners = this.listeners.filter((l) => l !== listener);
  }

  destroy() {
    this.cleanupFns.forEach((fn) => fn());
    this.cleanupFns = [];
    this.listeners = [];
    this.initialized = false;
  }

  private notify() {
    const sources = this.getAllSources();
    this.listeners.forEach((l) => l(sources));
  }
}

export const protocolBridge = new ProtocolBridge();
