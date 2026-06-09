import { v4 as uuid } from "uuid";

export interface VehicleSnapshot {
  vehicleId: string;
  vehicleName: string;
  vin: string;
  health: number;
  status: "online" | "offline" | "degraded";
  signals: Record<string, number>;
  dtcs: number;
  lastSeen: number;
}

class FleetManager {
  private vehicles: Map<string, VehicleSnapshot> = new Map();
  private alertLog: any[] = [];

  registerVehicle(vehicleId: string, name: string, vin: string): VehicleSnapshot {
    const existing = this.vehicles.get(vehicleId);
    if (existing) return existing;
    const vehicle: VehicleSnapshot = {
      vehicleId,
      vehicleName: name,
      vin,
      health: 100,
      status: "online",
      signals: {},
      dtcs: 0,
      lastSeen: Date.now(),
    };
    this.vehicles.set(vehicleId, vehicle);
    return vehicle;
  }

  updateSignals(vehicleId: string, signals: Record<string, number>) {
    const v = this.vehicles.get(vehicleId);
    if (!v) return;
    v.signals = { ...v.signals, ...signals };
    v.lastSeen = Date.now();
  }

  updateHealth(vehicleId: string, health: number, dtcs: number) {
    const v = this.vehicles.get(vehicleId);
    if (!v) return;
    v.health = health;
    v.dtcs = dtcs;
    v.status = health > 0 ? (health >= 50 ? "online" : "degraded") : "offline";
  }

  logAlert(alert: any) {
    this.alertLog.unshift({ ...alert, id: `alert-${Date.now()}`, timestamp: Date.now() });
    if (this.alertLog.length > 200) this.alertLog.pop();
  }

  getVehicle(vehicleId: string): VehicleSnapshot | undefined {
    return this.vehicles.get(vehicleId);
  }

  getAllVehicles(): VehicleSnapshot[] {
    return Array.from(this.vehicles.values());
  }

  getAlerts(since?: number): any[] {
    if (since) return this.alertLog.filter((a) => a.timestamp >= since);
    return [...this.alertLog];
  }

  getFleetSummary() {
    const all = this.getAllVehicles();
    return {
      total: all.length,
      online: all.filter((v) => v.status === "online").length,
      degraded: all.filter((v) => v.status === "degraded").length,
      offline: all.filter((v) => v.status === "offline").length,
      totalDtcs: all.reduce((s, v) => s + v.dtcs, 0),
    };
  }
}

export const fleetManager = new FleetManager();
