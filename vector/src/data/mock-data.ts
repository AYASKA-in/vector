import type { Vehicle, FleetHealthSnapshot, ProtocolStatus, DTC, Alert, ECUNode, Anomaly, TrendWarning, RiskAssessment } from "../types";

export const mockVehicles: Vehicle[] = [
  { id: "v1", name: "Tesla Model 3", vin: "5YJ3E1EAXKF000001", make: "Tesla", model: "Model 3", year: 2025, health: 92, status: "online", lastConnected: new Date() },
  { id: "v2", name: "Ford Transit 350", vin: "1FTBW3XG7PKA12345", make: "Ford", model: "Transit 350", year: 2024, health: 78, status: "online", lastConnected: new Date() },
  { id: "v3", name: "Chevy Bolt EV", vin: "1G1FY6S08P4123456", make: "Chevrolet", model: "Bolt EV", year: 2024, health: 88, status: "online", lastConnected: new Date() },
  { id: "v4", name: "Toyota Camry Hybrid", vin: "4T1BBACKXNU123456", make: "Toyota", model: "Camry", year: 2023, health: 45, status: "degraded", lastConnected: new Date(Date.now() - 3600000) },
  { id: "v5", name: "Peterbilt 579", vin: "1XPBDP9X7KD123456", make: "Peterbilt", model: "579", year: 2024, health: 72, status: "online", lastConnected: new Date() },
  { id: "v6", name: "VW ID.4", vin: "WVGZZZE1ZMP123456", make: "Volkswagen", model: "ID.4", year: 2025, health: 95, status: "online", lastConnected: new Date() },
  { id: "v7", name: "RAM 2500", vin: "3C6UR5JJ6NG123456", make: "RAM", model: "2500", year: 2024, health: 0, status: "offline", lastConnected: new Date(Date.now() - 86400000) },
  { id: "v8", name: "BYD Dolphin", vin: "LC0E14X4PK1234567", make: "BYD", model: "Dolphin", year: 2025, health: 81, status: "online", lastConnected: new Date() },
];

export const fleetHealth: FleetHealthSnapshot = {
  totalVehicles: 8,
  healthy: 5,
  warning: 2,
  critical: 1,
  offline: 1,
};

export const mockProtocols: ProtocolStatus[] = [
  { protocol: "CAN", status: "online", latency: 2, busLoad: 42 },
  { protocol: "LIN", status: "online", latency: 8, busLoad: 18 },
  { protocol: "OBD-II", status: "online", latency: 14, busLoad: 6 },
  { protocol: "UART", status: "degraded", latency: 87, busLoad: 3 },
];

export const mockDTCs: DTC[] = [
  { code: "P0101", description: "Mass Air Flow Circuit Range/Performance", severity: "warning", count: 3, firstSeen: new Date(Date.now() - 259200000), lastSeen: new Date(Date.now() - 720000), probableCause: "Clogged air filter or MAF sensor contamination", recommendedAction: "Inspect air filter and clean MAF sensor with MAF cleaner spray. Verify voltage at MAF signal pin.", module: "engine", freezeFrame: { rpm: 1850, coolantTemp: 92, throttle: 34 } },
  { code: "P0302", description: "Cylinder 2 Misfire Detected", severity: "critical", count: 12, firstSeen: new Date(Date.now() - 604800000), lastSeen: new Date(Date.now() - 600000), probableCause: "Faulty spark plug or ignition coil on cylinder 2", recommendedAction: "Replace spark plug cylinder 2. Test ignition coil resistance. Check fuel injector pulse.", module: "engine", freezeFrame: { rpm: 2200, coolantTemp: 88, throttle: 28 } },
  { code: "U0100", description: "Lost Communication with ECM", severity: "critical", count: 1, firstSeen: new Date(Date.now() - 3600000), lastSeen: new Date(Date.now() - 3600000), probableCause: "CAN bus disruption or ECM power loss", recommendedAction: "Inspect CAN bus wiring for shorts. Verify ECM ground and power at pins B10 and C15.", module: "diagnostics", freezeFrame: { batteryVoltage: 11.2, canBusLoad: 94 } },
  { code: "P0562", description: "System Voltage Low", severity: "warning", count: 5, firstSeen: new Date(Date.now() - 432000000), lastSeen: new Date(Date.now() - 1800000), probableCause: "Alternator output below threshold", recommendedAction: "Test alternator output at idle (min 13.5V). Check serpentine belt tension.", module: "battery", freezeFrame: { batteryVoltage: 11.8, rpm: 750 } },
  { code: "P0420", description: "Catalyst System Efficiency Below Threshold", severity: "warning", count: 2, firstSeen: new Date(Date.now() - 864000000), lastSeen: new Date(Date.now() - 86400000), probableCause: "Degraded catalytic converter or oxygen sensor", recommendedAction: "Perform catalytic converter efficiency test. Check O2 sensor readings bank 1.", module: "engine", freezeFrame: { rpm: 1600, coolantTemp: 95 } },
  { code: "C0035", description: "Left Front Wheel Speed Sensor Circuit", severity: "critical", count: 8, firstSeen: new Date(Date.now() - 1209600000), lastSeen: new Date(Date.now() - 300000), probableCause: "Wheel speed sensor failure or wiring damage", recommendedAction: "Test left front wheel speed sensor resistance (1.2-1.8kΩ). Inspect wiring harness for damage near strut.", module: "braking", freezeFrame: { speed: 45, brakePressure: 2800 } },
  { code: "P1A00", description: "Battery Pack Voltage Imbalance", severity: "warning", count: 4, firstSeen: new Date(Date.now() - 345600000), lastSeen: new Date(Date.now() - 900000), probableCause: "Cell imbalance in battery module 3", recommendedAction: "Run battery cell balancing cycle. Check individual cell voltages in module 3.", module: "battery", freezeFrame: { batteryVoltage: 396, current: -120 } },
  { code: "P0480", description: "Cooling Fan Relay Control Circuit", severity: "info", count: 1, firstSeen: new Date(Date.now() - 7200000), lastSeen: new Date(Date.now() - 7200000), probableCause: "Relay contact wear or control signal fault", recommendedAction: "Test cooling fan relay coil resistance. Verify PWM signal at ECU pin.", module: "thermal", freezeFrame: { coolantTemp: 101, acPressure: 180 } },
];

export const mockAlerts: Alert[] = [
  { id: "a1", timestamp: new Date(Date.now() - 60000), vehicle: "Toyota Camry Hybrid", module: "engine", code: "P0302", description: "Cylinder 2 Misfire Detected", severity: "critical", acknowledged: false },
  { id: "a2", timestamp: new Date(Date.now() - 300000), vehicle: "Tesla Model 3", module: "battery", code: "P1A00", description: "Battery Pack Voltage Imbalance", severity: "warning", acknowledged: false },
  { id: "a3", timestamp: new Date(Date.now() - 600000), vehicle: "Ford Transit 350", module: "braking", code: "C0035", description: "Left Front Wheel Speed Sensor Circuit", severity: "critical", acknowledged: false },
  { id: "a4", timestamp: new Date(Date.now() - 1800000), vehicle: "Chevy Bolt EV", module: "thermal", code: "P0480", description: "Cooling Fan Relay Control Circuit", severity: "info", acknowledged: true },
  { id: "a5", timestamp: new Date(Date.now() - 3600000), vehicle: "Peterbilt 579", module: "diagnostics", code: "U0100", description: "Lost Communication with ECM", severity: "critical", acknowledged: false },
];

export const mockECUNodes: ECUNode[] = [
  { id: "ecm", name: "Engine Control Module", type: "engine", health: 72, signalCount: 64, activeDTCs: 3, firmware: "ECM-2.4.1", protocols: ["CAN", "LIN"] },
  { id: "bms", name: "Battery Management System", type: "battery", health: 88, signalCount: 42, activeDTCs: 1, firmware: "BMS-3.1.0", protocols: ["CAN"] },
  { id: "abs", name: "ABS Control Module", type: "braking", health: 45, signalCount: 28, activeDTCs: 1, firmware: "ABS-1.9.8", protocols: ["CAN", "LIN"] },
  { id: "tcu", name: "Thermal Control Unit", type: "thermal", health: 91, signalCount: 18, activeDTCs: 1, firmware: "TCU-2.0.3", protocols: ["LIN", "UART"] },
  { id: "tcm", name: "Transmission Control Module", type: "transmission", health: 96, signalCount: 36, activeDTCs: 0, firmware: "TCM-4.2.2", protocols: ["CAN"] },
  { id: "gwy", name: "Gateway Module", type: "diagnostics", health: 100, signalCount: 12, activeDTCs: 0, firmware: "GWY-1.5.0", protocols: ["CAN", "LIN", "OBD-II", "UART"] },
];

export const mockAnomalies: Anomaly[] = [
  { id: "an1", signalName: "Coolant Temperature", currentValue: 101, baselineValue: 87, deviation: 16.1, severity: "warning", firstDetected: new Date(Date.now() - 86400000), module: "thermal" },
  { id: "an2", signalName: "Battery Voltage (Idle)", currentValue: 11.8, baselineValue: 12.6, deviation: -6.3, severity: "warning", firstDetected: new Date(Date.now() - 43200000), module: "battery" },
  { id: "an3", signalName: "CAN Bus Error Frames", currentValue: 147, baselineValue: 12, deviation: 1125, severity: "critical", firstDetected: new Date(Date.now() - 7200000), module: "diagnostics" },
  { id: "an4", signalName: "Brake Pedal Travel", currentValue: 68, baselineValue: 45, deviation: 51.1, severity: "critical", firstDetected: new Date(Date.now() - 14400000), module: "braking" },
];

export const mockTrendWarnings: TrendWarning[] = [
  { id: "tw1", message: "Coolant temperature rising 4.2% above 7-day rolling average", severity: "warning", signalName: "Coolant Temp", changePercent: 4.2, module: "thermal" },
  { id: "tw2", message: "Idle RPM variance increasing — possible intake leak", severity: "warning", signalName: "Idle RPM", changePercent: 8.1, module: "engine" },
  { id: "tw3", message: "Battery discharge rate accelerating during parked state", severity: "critical", signalName: "Standby Current", changePercent: 34.5, module: "battery" },
];

export const mockRiskAssessments: RiskAssessment[] = [
  { id: "r1", component: "Cooling System", riskScore: 72, estimatedRemaining: "~500 hours", module: "thermal" },
  { id: "r2", component: "12V Battery", riskScore: 58, estimatedRemaining: "~3 months", module: "battery" },
  { id: "r3", component: "Front Brake Pads", riskScore: 81, estimatedRemaining: "~200 hours", module: "braking" },
  { id: "r4", component: "Ignition Coils", riskScore: 34, estimatedRemaining: "~12 months", module: "engine" },
];
