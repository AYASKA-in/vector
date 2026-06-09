import { protocolConfig } from "./protocol-config";

export type FrameProtocol = "CAN" | "LIN" | "OBD-II" | "UART";

export interface CanFrame {
  id: number;
  idType: "standard" | "extended";
  dlc: number;
  data: number[];
  timestamp: number;
}

export interface LinFrame {
  frameId: number;
  data: number[];
  checksum: number;
  timestamp: number;
}

export interface ObdFrame {
  mode: number;
  pid: number;
  data: number[];
  service: string;
  timestamp: number;
}

export interface UartFrame {
  baud: number;
  data: number[];
  parity: "none" | "even" | "odd";
  timestamp: number;
}

export type ProtocolFrame = { protocol: FrameProtocol; frame: CanFrame | LinFrame | ObdFrame | UartFrame; raw: string };

function toHex(v: number, w = 2): string {
  return v.toString(16).padStart(w, "0").toUpperCase();
}

const OBD_PIDS: Record<number, { name: string; unit: string; formula: string }> = {
  0x0C: { name: "Engine RPM", unit: "rpm", formula: "((A*256)+B)/4" },
  0x05: { name: "Coolant Temp", unit: "°C", formula: "A-40" },
  0x42: { name: "Battery Voltage", unit: "V", formula: "A*0.0793" }, // control module voltage
  0x0D: { name: "Vehicle Speed", unit: "km/h", formula: "A" },
  0x11: { name: "Throttle Position", unit: "%", formula: "A*100/255" },
  0x0B: { name: "Intake Pressure", unit: "kPa", formula: "A" },
  0x0F: { name: "Intake Temp", unit: "°C", formula: "A-40" },
};

function generateCanFrame(rpm: number, coolant: number, batteryV: number, speed: number, throttle: number, brake: number): CanFrame {
  const rpmHigh = Math.floor(rpm / 256);
  const rpmLow = Math.round(rpm % 256);
  const coolantInt = Math.round(coolant + 40);
  const batteryInt = Math.round(batteryV * 10);
  const speedInt = Math.round(speed);
  const throttleInt = Math.round(throttle * 255 / 100);
  const brakeHigh = Math.floor(brake / 256);
  const brakeLow = Math.round(brake % 256);
  const cfg = protocolConfig.getConfig().CAN;
  const isExtended = cfg.mode === "CAN 2.0B (Extended)" || cfg.mode === "CAN FD";

  return {
    id: isExtended ? 0x18DAF100 : 0x7DF,
    idType: isExtended ? "extended" : "standard",
    dlc: cfg.mode === "CAN FD" ? 64 : 8,
    data: [rpmHigh, rpmLow, coolantInt, batteryInt, speedInt, throttleInt, brakeHigh, brakeLow],
    timestamp: Date.now(),
  };
}

function generateLinFrame(signalIndex: number, value: number): LinFrame {
  const intVal = Math.round(Math.abs(value));
  const data = [intVal & 0xFF, (intVal >> 8) & 0xFF, signalIndex & 0xFF, 0x00, 0x00, 0x00, 0x00, 0x00];
  const cfg = protocolConfig.getConfig().LIN;
  let checksum = data.reduce((a, b) => a + b, 0) & 0xFF;
  if (cfg.checksum === "Enhanced") {
    checksum = ((checksum ^ 0xFF) + 1) & 0xFF;
  }
  return { frameId: 0x20 + signalIndex, data, checksum, timestamp: Date.now() };
}

function generateObdFrame(mode: number, pid: number, value: number): ObdFrame {
  let data: number[];
  const cfg = protocolConfig.getConfig()["OBD-II"];
  const obdModeMap: Record<string, number> = { "Mode 01 (Current Data)": 1, "Mode 02 (Freeze Frame)": 2, "Mode 09 (Vehicle Info)": 9 };
  const effectiveMode = obdModeMap[cfg.mode] || mode;
  const serviceNames: Record<number, string> = { 1: "Current Data", 2: "Freeze Frame", 3: "DTCs", 9: "Vehicle Info" };

  if (pid === 0x0C) {
    const rpmEncoded = Math.round(value * 4);
    data = [(rpmEncoded >> 8) & 0xFF, rpmEncoded & 0xFF];
  } else if (pid === 0x05) {
    data = [Math.round(value + 40)];
  } else if (pid === 0x42) {
    data = [Math.round(value / 0.0793)];
  } else if (pid === 0x0D) {
    data = [Math.round(value)];
  } else if (pid === 0x11) {
    data = [Math.round(value * 255 / 100)];
  } else {
    data = [Math.round(value)];
  }

  return {
    mode: effectiveMode,
    pid,
    data,
    service: serviceNames[effectiveMode] || "Custom",
    timestamp: Date.now(),
  };
}

function generateUartFrame(signal: string, value: number): UartFrame {
  const str = `${signal}=${value.toFixed(1)};`;
  const data = [...new TextEncoder().encode(str)];
  const cfg = protocolConfig.getConfig().UART;
  return { baud: parseInt(cfg.baudRate), data, parity: cfg.parity.toLowerCase() as "none" | "even" | "odd", timestamp: Date.now() };
}

export function generateFrames(state: {
  rpm: number; coolantTemp: number; batteryVoltage: number; speed: number;
  throttlePos: number; brakePressure: number; fuelLevel: number;
}, signalIndex: number): ProtocolFrame[] {
  const can = generateCanFrame(state.rpm, state.coolantTemp, state.batteryVoltage, state.speed, state.throttlePos, state.brakePressure);
  const lin = generateLinFrame(signalIndex, state.coolantTemp);
  const obd = generateObdFrame(1, 0x0C, state.rpm);
  const uart = generateUartFrame("RPM", state.rpm);

  const canRaw = `${can.idType === "extended" ? toHex(can.id, 8) : toHex(can.id, 3)}#${can.data.map((b) => toHex(b)).join("")}`;
  const linRaw = `${toHex(lin.frameId, 2)}#${toHex(lin.checksum, 2)}`;
  const obdRaw = `01 ${toHex(obd.pid)} ${obd.data.map((b) => toHex(b)).join(" ")}`;
  const uartRaw = `U${toHex(uart.baud >> 8, 2)}${toHex(uart.baud & 0xFF, 2)}:${uart.data.map((b) => toHex(b)).join("")}`;

  return [
    { protocol: "CAN", frame: can, raw: canRaw },
    { protocol: "LIN", frame: lin, raw: linRaw },
    { protocol: "OBD-II", frame: obd, raw: obdRaw },
    { protocol: "UART", frame: uart, raw: uartRaw },
  ];
}

export const obdPids = OBD_PIDS;
