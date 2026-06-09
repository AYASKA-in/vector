export interface CANConfig {
  mode: "CAN 2.0B (Extended)" | "CAN 2.0A (Standard)" | "CAN FD";
  baudRate: "500 kbit/s" | "250 kbit/s" | "125 kbit/s";
}

export interface LINConfig {
  schedule: "20 ms frame" | "10 ms frame" | "5 ms frame";
  checksum: "Classic" | "Enhanced";
}

export interface OBD2Config {
  mode: "Mode 01 (Current Data)" | "Mode 02 (Freeze Frame)" | "Mode 09 (Vehicle Info)";
  protocol: "ISO 15765-4 (CAN)" | "ISO 9141-2" | "ISO 14230 (KWP)";
}

export interface UARTConfig {
  baudRate: "115200" | "57600" | "9600";
  parity: "None" | "Even" | "Odd";
}

export interface ProtocolConfig {
  CAN: CANConfig;
  LIN: LINConfig;
  "OBD-II": OBD2Config;
  UART: UARTConfig;
}

const DEFAULT_CONFIG: ProtocolConfig = {
  CAN: { mode: "CAN 2.0B (Extended)", baudRate: "500 kbit/s" },
  LIN: { schedule: "20 ms frame", checksum: "Classic" },
  "OBD-II": { mode: "Mode 01 (Current Data)", protocol: "ISO 15765-4 (CAN)" },
  UART: { baudRate: "115200", parity: "None" },
};

class ProtocolConfigStore {
  private config: ProtocolConfig = this.load();

  private load(): ProtocolConfig {
    try {
      const raw = localStorage.getItem("vector_protocol_config");
      if (raw) return { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
    } catch {}
    return { ...DEFAULT_CONFIG };
  }

  private save() {
    try {
      localStorage.setItem("vector_protocol_config", JSON.stringify(this.config));
    } catch {}
  }

  getConfig(): ProtocolConfig {
    return { ...this.config };
  }

  updateConfig(update: Partial<ProtocolConfig>) {
    this.config = { ...this.config, ...update };
    this.save();
  }

  updateProtocol<P extends keyof ProtocolConfig>(protocol: P, update: Partial<ProtocolConfig[P]>) {
    this.config[protocol] = { ...this.config[protocol], ...update };
    this.save();
  }

  reset() {
    this.config = { ...DEFAULT_CONFIG };
    this.save();
  }
}

export const protocolConfig = new ProtocolConfigStore();
