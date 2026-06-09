import { PhysicsEngine, type ECUState } from "./physics";
import { mockVehicles } from "../data/mock-data";

interface VehicleEngine {
  engine: PhysicsEngine;
  active: boolean;
  health: number;
  status: "online" | "offline" | "degraded";
  lastConnected: number;
}

type FleetState = Map<string, ECUState>;

class FleetEngineManager {
  private vehicles: Map<string, VehicleEngine> = new Map();
  private initialized = false;

  init() {
    if (this.initialized) return;
    this.initialized = true;
    for (const v of mockVehicles) {
      this.vehicles.set(v.id, {
        engine: new PhysicsEngine(),
        active: v.status !== "offline",
        health: v.health,
        status: v.status,
        lastConnected: v.lastConnected.getTime(),
      });
    }
  }

  tick(dt: number): FleetState {
    const states: FleetState = new Map();
    for (const [id, ve] of this.vehicles) {
      if (!ve.active) continue;
      const state = ve.engine.step(dt);
      states.set(id, state);
    }
    return states;
  }

  getState(vehicleId: string): ECUState | undefined {
    return this.vehicles.get(vehicleId)?.engine.getState();
  }

  getVehicleEngine(vehicleId: string): PhysicsEngine | undefined {
    return this.vehicles.get(vehicleId)?.engine;
  }

  setFault(vehicleId: string, signal: string, value: number) {
    this.vehicles.get(vehicleId)?.engine.setFault(signal as any, value);
  }

  setActive(vehicleId: string, active: boolean) {
    const v = this.vehicles.get(vehicleId);
    if (v) v.active = active;
  }

  getAllStates(): FleetState {
    const states: FleetState = new Map();
    for (const [id, ve] of this.vehicles) {
      if (!ve.active) continue;
      states.set(id, ve.engine.getState());
    }
    return states;
  }

  getVehicleIds(): string[] {
    return Array.from(this.vehicles.keys());
  }

  getActiveCount(): number {
    let count = 0;
    for (const ve of this.vehicles.values()) {
      if (ve.active) count++;
    }
    return count;
  }

  getVehicleHealth(vehicleId: string): number {
    return this.vehicles.get(vehicleId)?.health ?? 0;
  }

  getVehicleStatus(vehicleId: string): VehicleEngine["status"] {
    return this.vehicles.get(vehicleId)?.status ?? "offline";
  }

  getFleetSummary(): { healthy: number; warning: number; critical: number; offline: number; total: number } {
    let healthy = 0, warning = 0, critical = 0, offline = 0;
    for (const ve of this.vehicles.values()) {
      if (ve.status === "offline") { offline++; continue; }
      if (ve.health >= 80) healthy++;
      else if (ve.health >= 50) warning++;
      else critical++;
    }
    return { healthy, warning, critical, offline, total: this.vehicles.size };
  }
}

export const fleetEngines = new FleetEngineManager();
