export type ECUModule = "engine" | "battery" | "braking" | "thermal" | "transmission" | "diagnostics";

export type Protocol = "CAN" | "LIN" | "OBD-II" | "UART";

export type Severity = "critical" | "warning" | "info";

export type ConnectionStatus = "online" | "offline" | "degraded";

export interface SignalData {
  id: string;
  name: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  module: ECUModule;
  timestamp: Date;
  trend: "up" | "down" | "stable";
}

export interface ProtocolStatus {
  protocol: Protocol;
  status: ConnectionStatus;
  latency: number;
  busLoad: number;
}

export interface DTC {
  code: string;
  description: string;
  severity: Severity;
  count: number;
  firstSeen: Date;
  lastSeen: Date;
  probableCause: string;
  recommendedAction: string;
  module: ECUModule;
  freezeFrame?: Partial<Record<string, number>>;
}

export interface Alert {
  id: string;
  timestamp: Date;
  vehicle: string;
  module: ECUModule;
  code: string;
  description: string;
  severity: Severity;
  acknowledged: boolean;
}

export interface Vehicle {
  id: string;
  name: string;
  vin: string;
  make: string;
  model: string;
  year: number;
  health: number;
  status: ConnectionStatus;
  lastConnected: Date;
}

export interface Anomaly {
  id: string;
  signalName: string;
  currentValue: number;
  baselineValue: number;
  deviation: number;
  severity: Severity;
  firstDetected: Date;
  module: ECUModule;
}

export interface TrendWarning {
  id: string;
  message: string;
  severity: Severity;
  signalName: string;
  changePercent: number;
  module: ECUModule;
}

export interface RiskAssessment {
  id: string;
  component: string;
  riskScore: number;
  estimatedRemaining: string;
  module: ECUModule;
}

export interface ECUNode {
  id: string;
  name: string;
  type: ECUModule;
  health: number;
  signalCount: number;
  activeDTCs: number;
  firmware: string;
  protocols: Protocol[];
}

export interface FleetHealthSnapshot {
  totalVehicles: number;
  healthy: number;
  warning: number;
  critical: number;
  offline: number;
}
