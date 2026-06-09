import { stream, type LiveSignal } from "./stream";
import { dataStore } from "./datastore";
import type { Severity } from "../types";

export interface ComputedAnomaly {
  id: string;
  signalName: string;
  currentValue: number;
  baselineValue: number;
  deviation: number;
  severity: Severity;
  firstDetected: number;
  module: string;
  zScore: number;
}

export interface ComputedTrendWarning {
  id: string;
  message: string;
  severity: Severity;
  signalName: string;
  changePercent: number;
  module: string;
  forecastValue: number;
  slope: number;
}

export interface ComputedRiskAssessment {
  id: string;
  component: string;
  riskScore: number;
  estimatedRemaining: string;
  module: string;
  rulHours: number;
}

const SIGNAL_RISK_MAP: Record<string, { component: string; module: string; failureThreshold: number }> = {
  "Coolant Temp": { component: "Cooling System", module: "thermal", failureThreshold: 115 },
  "Battery Voltage": { component: "12V Battery", module: "battery", failureThreshold: 10.5 },
  "Brake Pressure": { component: "Front Brake Pads", module: "braking", failureThreshold: 5000 },
  "Engine RPM": { component: "Ignition Coils", module: "engine", failureThreshold: 7000 },
  "Oil Pressure": { component: "Oil Pump", module: "engine", failureThreshold: 50 },
  "Exhaust Temp": { component: "Exhaust System", module: "thermal", failureThreshold: 900 },
  "Battery Current": { component: "Alternator", module: "battery", failureThreshold: 200 },
  "Vehicle Speed": { component: "Transmission", module: "transmission", failureThreshold: 200 },
  "Fuel Level": { component: "Fuel System", module: "diagnostics", failureThreshold: -1 },
  "Throttle Position": { component: "Throttle Body", module: "engine", failureThreshold: 100 },
};

const MOVING_AVG_WINDOW = 30;
const Z_SCORE_THRESHOLD_WARNING = 2.5;
const Z_SCORE_THRESHOLD_CRITICAL = 3.5;
const REGRESSION_SAMPLES = 20;

class PredictiveEngine {
  private signals: Record<string, LiveSignal> = {};
  private history: Record<string, number[]> = {};
  private initialized = false;
  private _vehicleId = "v1";

  setVehicleId(id: string) {
    const changed = id !== this._vehicleId;
    this._vehicleId = id;
    if (changed) {
      this.signals = {};
      this.history = {};
    }
  }

  init(): () => void {
    if (this.initialized) return () => {};
    this.initialized = true;
    const unsub = stream.onEvent((event) => {
      if (event.type === "signal") {
        const s = event.data as LiveSignal;
        if (s.vehicleId !== this._vehicleId) return;
        this.signals[s.name] = s;
        if (!this.history[s.name]) this.history[s.name] = [];
        this.history[s.name].push(s.value);
        if (this.history[s.name].length > 200) this.history[s.name] = this.history[s.name].slice(-200);
      }
    });
    return unsub;
  }

  private getMovingAverage(name: string): number {
    const vals = this.history[name];
    if (!vals || vals.length < 5) return 0;
    const recent = vals.slice(-MOVING_AVG_WINDOW);
    return recent.reduce((a, b) => a + b, 0) / recent.length;
  }

  private getStdDev(name: string): number {
    const vals = this.history[name];
    if (!vals || vals.length < 5) return 0;
    const recent = vals.slice(-MOVING_AVG_WINDOW);
    const mean = recent.reduce((a, b) => a + b, 0) / recent.length;
    const sqDiffs = recent.map((v) => (v - mean) ** 2);
    return Math.sqrt(sqDiffs.reduce((a, b) => a + b, 0) / recent.length);
  }

  private getZScore(name: string, value: number): number {
    const mean = this.getMovingAverage(name);
    const std = this.getStdDev(name);
    if (std === 0) return 0;
    return (value - mean) / std;
  }

  private linearRegression(name: string): { slope: number; intercept: number; forecast: number } {
    const vals = this.history[name];
    if (!vals || vals.length < REGRESSION_SAMPLES) {
      return { slope: 0, intercept: 0, forecast: 0 };
    }
    const recent = vals.slice(-REGRESSION_SAMPLES);
    const n = recent.length;
    const indices = Array.from({ length: n }, (_, i) => i);
    const sumX = indices.reduce((a, b) => a + b, 0);
    const sumY = recent.reduce((a, b) => a + b, 0);
    const sumXY = indices.reduce((a, i) => a + i * recent[i], 0);
    const sumXX = indices.reduce((a, i) => a + i * i, 0);
    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;
    const forecast = slope * n + intercept;
    return { slope, intercept, forecast };
  }

  private getRateOfChange(name: string): number {
    const vals = this.history[name];
    if (!vals || vals.length < 10) return 0;
    const recent = vals.slice(-10);
    const delta = recent[recent.length - 1] - recent[0];
    return (delta / Math.abs(recent[0] || 1)) * 100;
  }

  getAnomalies(): ComputedAnomaly[] {
    const result: ComputedAnomaly[] = [];
    Object.values(this.signals).forEach((s) => {
      const zScore = this.getZScore(s.name, s.value);
      if (Math.abs(zScore) < Z_SCORE_THRESHOLD_WARNING) return;

      const severity: Severity = Math.abs(zScore) > Z_SCORE_THRESHOLD_CRITICAL ? "critical" : "warning";
      const mean = this.getMovingAverage(s.name);

      result.push({
        id: `anom-${s.name.replace(/\s/g, "")}`,
        signalName: s.name,
        currentValue: s.value,
        baselineValue: Math.round(mean * 100) / 100,
        deviation: s.deviation,
        severity,
        firstDetected: Date.now() - 60000,
        module: s.module,
        zScore: Math.round(zScore * 100) / 100,
      });
    });
    return result.sort((a, b) => Math.abs(b.zScore) - Math.abs(a.zScore)).slice(0, 10);
  }

  getTrendWarnings(): ComputedTrendWarning[] {
    const result: ComputedTrendWarning[] = [];
    Object.entries(this.history).forEach(([name, values]) => {
      if (values.length < REGRESSION_SAMPLES) return;
      const reg = this.linearRegression(name);
      if (Math.abs(reg.slope) < 0.5) return;

      const roc = this.getRateOfChange(name);
      const severity: Severity = Math.abs(reg.slope) > 10 ? "critical" : Math.abs(reg.slope) > 3 ? "warning" : "info";

      result.push({
        id: `trend-${name.replace(/\s/g, "")}`,
        message: `${name} trending ${reg.slope > 0 ? "up" : "down"} at ${Math.abs(reg.slope).toFixed(2)}/sample — forecast ${reg.forecast.toFixed(1)}`,
        severity,
        signalName: name,
        changePercent: Math.round(roc * 10) / 10,
        module: this.signals[name]?.module || "diagnostics",
        forecastValue: Math.round(reg.forecast * 100) / 100,
        slope: Math.round(reg.slope * 100) / 100,
      });
    });
    return result.sort((a, b) => Math.abs(b.slope) - Math.abs(a.slope)).slice(0, 10);
  }

  getRiskAssessments(): ComputedRiskAssessment[] {
    const result: ComputedRiskAssessment[] = [];
    const dtcs = dataStore.getDtcLog();

    Object.entries(this.signals).forEach(([name, s]) => {
      const riskInfo = SIGNAL_RISK_MAP[name];
      if (!riskInfo) return;

      const zScore = this.getZScore(name, s.value);
      const reg = this.linearRegression(name);
      const dtcCount = dtcs.filter((d) => d.code.includes(name.replace(/\s/g, "").slice(0, 4).toUpperCase())).length;
      const roc = this.getRateOfChange(name);

      const zFactor = Math.max(0, Math.abs(zScore) - 1) * 10;
      const dtcFactor = dtcCount * 8;
      const rocFactor = Math.abs(roc) * 0.5;
      const rawScore = Math.min(99, Math.round(zFactor + dtcFactor + rocFactor));
      const score = Math.max(1, rawScore);

      // RUL estimation: if trending toward failure threshold, estimate hours
      let rulHours = 5000;
      if (reg.slope !== 0 && riskInfo.failureThreshold != null) {
        const currentVal = s.value;
        const threshold = riskInfo.failureThreshold;
        const direction = threshold > currentVal ? 1 : -1;
        if (reg.slope * direction > 0) {
          const remainingDelta = Math.abs(threshold - currentVal);
          const ratePerSample = Math.abs(reg.slope);
          const samplesToFailure = ratePerSample > 0 ? remainingDelta / ratePerSample : 5000;
          rulHours = Math.round(samplesToFailure * 0.2); // 200ms per sample * samples / 3600
          rulHours = Math.max(1, Math.min(50000, rulHours));
        }
      }

      const hours = rulHours;
      result.push({
        id: `risk-${name.replace(/\s/g, "")}`,
        component: riskInfo.component,
        riskScore: score,
        estimatedRemaining: hours > 720 ? `~${Math.round(hours / 720)} months` : hours > 24 ? `~${Math.round(hours / 24)} days` : `~${hours} hours`,
        module: riskInfo.module,
        rulHours: hours,
      });
    });

    return result.sort((a, b) => b.riskScore - a.riskScore).slice(0, 10);
  }

  getForecastData(name: string, points = 30): { time: number; actual: number; movingAvg: number; forecast: number }[] {
    const vals = this.history[name];
    if (!vals || vals.length < 5) return [];
    const reg = this.linearRegression(name);
    const recent = vals.slice(-points);
    return recent.map((v, i) => {
      const windowSlice = recent.slice(Math.max(0, i - MOVING_AVG_WINDOW + 1), i + 1);
      const ma = windowSlice.reduce((a, b) => a + b, 0) / windowSlice.length;
      return { time: i, actual: v, movingAvg: Math.round(ma * 100) / 100, forecast: Math.round((reg.slope * i + reg.intercept) * 100) / 100 };
    });
  }
}

export const predictiveEngine = new PredictiveEngine();
