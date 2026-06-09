import type { Severity, ECUModule } from "../types";

export interface InjectableFault {
  id: string;
  code: string;
  description: string;
  severity: Severity;
  module: ECUModule;
  probableCause: string;
  recommendedAction: string;
  signalEffect: Partial<Record<string, number>>;
  active: boolean;
}

const predefinedFaults: InjectableFault[] = [
  { id: "f1", code: "P0101", description: "Mass Air Flow Circuit Range/Performance", severity: "warning", module: "engine", probableCause: "Clogged air filter or MAF sensor contamination", recommendedAction: "Inspect air filter and clean MAF sensor", signalEffect: { "Engine RPM": 1800 }, active: false },
  { id: "f2", code: "P0302", description: "Cylinder 2 Misfire Detected", severity: "critical", module: "engine", probableCause: "Faulty spark plug or ignition coil on cylinder 2", recommendedAction: "Replace spark plug cylinder 2. Test ignition coil resistance.", signalEffect: { "Engine RPM": 2200, "Exhaust Temp": 850 }, active: false },
  { id: "f3", code: "P0562", description: "System Voltage Low", severity: "warning", module: "battery", probableCause: "Alternator output below threshold", recommendedAction: "Test alternator output at idle (min 13.5V)", signalEffect: { "Battery Voltage": 11.4 }, active: false },
  { id: "f4", code: "P0480", description: "Cooling Fan Relay Control Circuit", severity: "info", module: "thermal", probableCause: "Relay contact wear or control signal fault", recommendedAction: "Test cooling fan relay coil resistance", signalEffect: { "Coolant Temp": 104 }, active: false },
  { id: "f5", code: "C0035", description: "Left Front Wheel Speed Sensor Circuit", severity: "critical", module: "braking", probableCause: "Wheel speed sensor failure or wiring damage", recommendedAction: "Test left front wheel speed sensor resistance (1.2-1.8kΩ)", signalEffect: { "Brake Pressure": 4200 }, active: false },
  { id: "f6", code: "P1A00", description: "Battery Pack Voltage Imbalance", severity: "warning", module: "battery", probableCause: "Cell imbalance in battery module 3", recommendedAction: "Run battery cell balancing cycle", signalEffect: { "Battery Voltage": 12.0, "Battery Current": -160 }, active: false },
  { id: "f7", code: "U0100", description: "Lost Communication with ECM", severity: "critical", module: "diagnostics", probableCause: "CAN bus disruption or ECM power loss", recommendedAction: "Inspect CAN bus wiring for shorts. Verify ECM ground.", signalEffect: { "Battery Voltage": 11.0 }, active: false },
  { id: "f8", code: "P0420", description: "Catalyst System Efficiency Below Threshold", severity: "warning", module: "engine", probableCause: "Degraded catalytic converter or oxygen sensor", recommendedAction: "Perform catalytic converter efficiency test", signalEffect: { "Exhaust Temp": 780 }, active: false },
];

class FaultInjector {
  private faults: InjectableFault[] = [...predefinedFaults];
  private listeners: Array<(faults: InjectableFault[]) => void> = [];

  getFaults(): InjectableFault[] {
    return [...this.faults];
  }

  getActiveFaults(): InjectableFault[] {
    return this.faults.filter((f) => f.active);
  }

  toggleFault(id: string): InjectableFault {
    const fault = this.faults.find((f) => f.id === id);
    if (fault) {
      fault.active = !fault.active;
      this.notify();
    }
    return fault!;
  }

  activateFault(id: string) {
    const fault = this.faults.find((f) => f.id === id);
    if (fault && !fault.active) {
      fault.active = true;
      this.notify();
    }
  }

  deactivateFault(id: string) {
    const fault = this.faults.find((f) => f.id === id);
    if (fault && fault.active) {
      fault.active = false;
      this.notify();
    }
  }

  deactivateAll() {
    this.faults.forEach((f) => (f.active = false));
    this.notify();
  }

  onChange(listener: (faults: InjectableFault[]) => void) {
    this.listeners.push(listener);
  }

  private notify() {
    const snapshot = this.getFaults();
    this.listeners.forEach((l) => l(snapshot));
  }
}

export const faultInjector = new FaultInjector();
