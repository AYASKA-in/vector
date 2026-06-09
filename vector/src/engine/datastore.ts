import type { DTC, Severity } from "../types";

export interface DataPoint {
  t: number;
  v: number;
}

export interface SignalLog {
  name: string;
  unit: string;
  data: DataPoint[];
}

export interface Snapshot {
  id: string;
  timestamp: number;
  vehicleId: string;
  vehicleName: string;
  signals: Record<string, number>;
  dtcs: number;
  protocols: string;
}

export interface DtcLog {
  code: string;
  description: string;
  severity: Severity;
  firstSeen: number;
  lastSeen: number;
  count: number;
  module?: string;
}

const STORE_PREFIX = "vector_";

export class DataStore {
  private cache: Map<string, any> = new Map();

  private get<T>(key: string, fallback: T): T {
    if (this.cache.has(key)) return this.cache.get(key) as T;
    try {
      const raw = localStorage.getItem(STORE_PREFIX + key);
      if (raw) {
        const val = JSON.parse(raw);
        this.cache.set(key, val);
        return val;
      }
    } catch {}
    return fallback;
  }

  private set<T>(key: string, value: T) {
    this.cache.set(key, value);
    try {
      localStorage.setItem(STORE_PREFIX + key, JSON.stringify(value));
    } catch {}
  }

  pushSignal(name: string, unit: string, value: number, timestamp: number, vehicleId = "v1") {
    const key = `signals_${vehicleId}_${name}`;
    const log = this.get<SignalLog>(key, { name, unit, data: [] });
    log.data.push({ t: timestamp, v: value });
    if (log.data.length > 5000) log.data = log.data.slice(-5000);
    this.set(key, log);
  }

  getSignalHistory(name: string, since?: number, vehicleId = "v1"): DataPoint[] {
    const log = this.get<SignalLog>(`signals_${vehicleId}_${name}`, { name, unit: "", data: [] });
    if (since) return log.data.filter((p) => p.t >= since);
    return log.data.slice(-500);
  }

  getAllSignalNames(vehicleId = "v1"): string[] {
    const prefix = STORE_PREFIX + `signals_${vehicleId}_`;
    const names: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(prefix)) {
        names.push(key.replace(prefix, ""));
      }
    }
    return names;
  }

  saveSnapshot(snapshot: Snapshot) {
    const snaps = this.get<Snapshot[]>("snapshots", []);
    snaps.unshift(snapshot);
    if (snaps.length > 100) snaps.pop();
    this.set("snapshots", snaps);
  }

  getSnapshots(): Snapshot[] {
    return this.get<Snapshot[]>("snapshots", []);
  }

  logDtc(dtc: DtcLog) {
    const dtcs = this.get<DtcLog[]>("dtc_log", []);
    const existing = dtcs.find((d) => d.code === dtc.code);
    if (existing) {
      existing.lastSeen = dtc.lastSeen;
      existing.count += 1;
    } else {
      dtcs.unshift(dtc);
    }
    this.set("dtc_log", dtcs);
  }

  getDtcLog(): DtcLog[] {
    return this.get<DtcLog[]>("dtc_log", []);
  }

  clearDtc(code: string) {
    const dtcs = this.get<DtcLog[]>("dtc_log", []);
    const filtered = dtcs.filter((d) => d.code !== code);
    this.set("dtc_log", filtered);
  }

  saveAlert(alert: { code: string; description: string; severity: Severity; module: string; vehicle: string }) {
    const alerts = this.get<any[]>("alerts", []);
    alerts.unshift({ ...alert, timestamp: Date.now(), id: `alert-${Date.now()}` });
    if (alerts.length > 200) alerts.pop();
    this.set("alerts", alerts);
  }

  getAlerts(since?: number): any[] {
    const alerts = this.get<any[]>("alerts", []);
    if (since) return alerts.filter((a) => a.timestamp >= since);
    return alerts;
  }

  acknowledgeAlert(id: string) {
    const alerts = this.get<any[]>("alerts", []);
    const found = alerts.find((a) => a.id === id);
    if (found) found.acknowledged = true;
    this.set("alerts", alerts);
  }

  getStorageInfo() {
    let totalItems = 0;
    let totalBytes = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(STORE_PREFIX)) {
        totalItems++;
        const val = localStorage.getItem(key);
        if (val) totalBytes += val.length * 2;
      }
    }
    return { totalItems, totalBytes };
  }

  exportAllAsCsv(vehicleId?: string): string {
    const names = this.getAllSignalNames(vehicleId);
    const lines: string[] = ["timestamp," + names.join(",")];
    const allData: Record<string, DataPoint[]> = {};
    let maxLen = 0;
    names.forEach((n) => {
      allData[n] = this.getSignalHistory(n, undefined, vehicleId);
      if (allData[n].length > maxLen) maxLen = allData[n].length;
    });
    for (let i = 0; i < maxLen; i++) {
      const row: string[] = [];
      names.forEach((n) => {
        const dp = allData[n][i];
        row.push(dp ? String(dp.v) : "");
      });
      const t = names.length > 0 && allData[names[0]]?.[i]?.t;
      lines.push((t ? new Date(t).toISOString() : "") + "," + row.join(","));
    }
    return lines.join("\n");
  }

  clearAll() {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(STORE_PREFIX)) keys.push(key);
    }
    keys.forEach((k) => localStorage.removeItem(k));
    this.cache.clear();
  }
}

export const dataStore = new DataStore();
