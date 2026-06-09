import { SIGNAL_DEFS, type ECUState } from "./physics";
import { fleetEngines } from "./fleet-engine";
import { dataStore, type DataPoint } from "./datastore";
import { generateFrames } from "./protocol-frames";
import { faultInjector } from "./fault-injector";
import { wsClient } from "./websocket-client";
import type { Severity, ECUModule } from "../types";

export interface LiveSignal {
  name: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  normalMin: number;
  normalMax: number;
  trend: "up" | "down" | "stable";
  timestamp: number;
  deviation: number;
  healthy: boolean;
  module: ECUModule;
  vehicleId: string;
}

export interface StreamEvent {
  type: "signal" | "alert" | "dtc" | "frame";
  data: any;
}

type Listener = (event: StreamEvent) => void;

const SIGNAL_TO_MODULE: Record<string, ECUModule> = {
  "Engine RPM": "engine",
  "Coolant Temp": "thermal",
  "Battery Voltage": "battery",
  "Brake Pressure": "braking",
  "Throttle Position": "engine",
  "Battery Current": "battery",
  "Vehicle Speed": "transmission",
  "Oil Pressure": "engine",
  "Fuel Level": "diagnostics",
  "Exhaust Temp": "thermal",
};

class ReliableStream {
  private listeners: Listener[] = [];
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private lastValues: Map<string, Map<string, number>> = new Map();
  private lastAlertTime = 0;
  private frameIndex = 0;
  private tickCount = 0;
  private _vehicleName = "Vehicle 1";
  private _vehicleId = "v1";
  private _serverUrl = "";
  private _wsConnected = false;
  private _localMode = true;

  setVehicleName(name: string) {
    this._vehicleName = name;
    fleetEngines.setActive(this._vehicleId, true);
    wsClient.setVehicle(this._vehicleId, name);
  }

  setVehicleId(id: string) {
    this._vehicleId = id;
    const match = [{ id: "v1", name: "Tesla Model 3" }, { id: "v2", name: "Ford Transit 350" }, { id: "v3", name: "Chevy Bolt EV" }, { id: "v4", name: "Toyota Camry Hybrid" }, { id: "v5", name: "Peterbilt 579" }, { id: "v6", name: "VW ID.4" }, { id: "v7", name: "RAM 2500" }, { id: "v8", name: "BYD Dolphin" }].find((v) => v.id === id);
    if (match) { this._vehicleName = match.name; wsClient.setVehicle(id, match.name); }
  }

  getVehicleId() { return this._vehicleId; }
  getVehicleName() { return this._vehicleName; }

  connectToServer(url: string) {
    this._serverUrl = url;
    wsClient.onEvent((event) => {
      if (event.type === "signal" && event.data?._wsState) {
        this._wsConnected = event.data._wsState === "connected";
        this._localMode = !this._wsConnected;
      }
    });
    wsClient.connect(url);
  }

  disconnectFromServer() {
    wsClient.disconnect();
    this._wsConnected = false;
    this._localMode = true;
  }

  get isLocalMode() { return this._localMode; }
  get isWsConnected() { return this._wsConnected; }

  start() {
    if (this.intervalId) return;
    fleetEngines.init();
    this.intervalId = setInterval(() => this.tick(), 200);
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  onEvent(listener: Listener): () => void {
    this.listeners.push(listener);
    return () => { this.listeners = this.listeners.filter((l) => l !== listener); };
  }

  off(listener: Listener) {
    this.listeners = this.listeners.filter((l) => l !== listener);
  }

  getHistory(name: string, since?: number): DataPoint[] {
    return dataStore.getSignalHistory(name, since, this._vehicleId);
  }

  getPersistedAlerts(since?: number) {
    return dataStore.getAlerts(since);
  }

  getDtcLog() {
    return dataStore.getDtcLog();
  }

  private emit(type: StreamEvent["type"], data: any) {
    this.listeners.forEach((l) => l({ type, data }));
  }

  private processVehicle(vehicleId: string, state: ECUState) {
    if (!this.lastValues.has(vehicleId)) this.lastValues.set(vehicleId, new Map());
    const lastVals = this.lastValues.get(vehicleId)!;

    const stateMap: Record<string, number> = {
      "Engine RPM": state.rpm,
      "Coolant Temp": state.coolantTemp,
      "Battery Voltage": state.batteryVoltage,
      "Brake Pressure": state.brakePressure,
      "Throttle Position": state.throttlePos,
      "Battery Current": state.batteryCurrent,
      "Vehicle Speed": state.speed,
      "Oil Pressure": state.oilPressure,
      "Fuel Level": state.fuelLevel,
      "Exhaust Temp": state.exhaustTemp,
    };

    Object.entries(stateMap).forEach(([name, value]) => {
      const def = SIGNAL_DEFS[name as keyof typeof SIGNAL_DEFS];
      if (!def) return;

      const prev = lastVals.get(name) ?? value;
      const diff = value - prev;
      const trend: "up" | "down" | "stable" = diff > 1 ? "up" : diff < -1 ? "down" : "stable";
      lastVals.set(name, value);

      const deviation = def.normalMin !== def.normalMax
        ? value < def.normalMin ? ((value - def.normalMin) / def.normalMin) * 100
        : value > def.normalMax ? ((value - def.normalMax) / def.normalMax) * 100
        : 0
        : 0;
      const healthy = value >= def.min && value <= def.max && deviation === 0;

      const signal: LiveSignal = {
        name, value: Math.round(value * 100) / 100,
        unit: def.unit, min: def.min, max: def.max,
        normalMin: def.normalMin, normalMax: def.normalMax,
        trend, timestamp: Date.now(), deviation: Math.round(deviation * 10) / 10,
        healthy,
        module: SIGNAL_TO_MODULE[name] || "diagnostics",
        vehicleId,
      };

      dataStore.pushSignal(name, def.unit, value, Date.now(), vehicleId);
      this.emit("signal", signal);

      if (this._wsConnected) {
        wsClient.send("signals", { vehicleId, [name]: value });
      }

      if (signal.deviation !== 0 && !healthy && this.tickCount % 50 === 0) {
        const severity: Severity = Math.abs(deviation) > 20 ? "critical" : Math.abs(deviation) > 10 ? "warning" : "info";
        const code = `ANOM-${name.replace(/\s/g, "").slice(0, 4).toUpperCase()}`;
        const dtcLog = {
          code,
          description: `${name} deviation ${deviation > 0 ? "+" : ""}${deviation.toFixed(1)}% from normal range`,
          severity,
          firstSeen: Date.now(),
          lastSeen: Date.now(),
          count: 1,
          module: SIGNAL_TO_MODULE[name] || "diagnostics",
          probableCause: "Sensor reading outside expected parameters",
          recommendedAction: `Inspect ${name} sensor and wiring. Verify against known good value.`,
        };
        dataStore.logDtc(dtcLog);
        this.emit("dtc", dtcLog);
        if (this._wsConnected) wsClient.send("dtc", dtcLog);
      }
    });
  }

  private tick() {
    this.tickCount++;
    const dt = 200;
    const activeFaults = faultInjector.getActiveFaults();
    const allStates = fleetEngines.tick(dt);

    for (const [vehicleId, state] of allStates) {
      const engine = fleetEngines.getVehicleEngine(vehicleId);
      if (engine) {
        activeFaults.forEach((fault) => {
          Object.entries(fault.signalEffect).forEach(([signal, value]) => {
            if (value !== undefined) {
              engine.setFault(signal as any, value);
            }
          });
        });
      }
      this.processVehicle(vehicleId, state);
    }

    if (this.tickCount % 10 === 0) {
      const currentState = fleetEngines.getState(this._vehicleId);
      if (currentState) {
        const frames = generateFrames(
          { rpm: currentState.rpm, coolantTemp: currentState.coolantTemp, batteryVoltage: currentState.batteryVoltage,
            speed: currentState.speed, throttlePos: currentState.throttlePos, brakePressure: currentState.brakePressure,
            fuelLevel: currentState.fuelLevel },
          this.frameIndex++
        );
        frames.forEach((f) => this.emit("frame", f));
      }
    }

    if (this.tickCount % 100 === 0) {
      const activeFaultsList = faultInjector.getActiveFaults();
      if (activeFaultsList.length > 0) {
        const crit = activeFaultsList.find((f) => f.severity === "critical");
        if (crit) {
          dataStore.saveAlert({
            code: crit.code,
            description: crit.description,
            severity: crit.severity,
            module: crit.module,
            vehicle: this._vehicleName,
          });
          this.emit("alert", crit);
          if (this._wsConnected) wsClient.send("alert", crit);
        }
      }
    }
  }

  getSnapshotSignals(): Record<string, number> {
    const state = fleetEngines.getState(this._vehicleId);
    if (!state) return {};
    return {
      "Engine RPM": state.rpm,
      "Coolant Temp": state.coolantTemp,
      "Battery Voltage": state.batteryVoltage,
      "Brake Pressure": state.brakePressure,
      "Throttle Position": state.throttlePos,
      "Battery Current": state.batteryCurrent,
      "Vehicle Speed": state.speed,
      "Oil Pressure": state.oilPressure,
      "Fuel Level": state.fuelLevel,
      "Exhaust Temp": state.exhaustTemp,
    };
  }
}

export const stream = new ReliableStream();
