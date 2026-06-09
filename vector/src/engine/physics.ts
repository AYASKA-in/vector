type SignalName = "Engine RPM" | "Coolant Temp" | "Battery Voltage" | "Brake Pressure" | "Throttle Position" | "Battery Current" | "Vehicle Speed" | "Oil Pressure" | "Fuel Level" | "Exhaust Temp";

export interface SignalDef {
  name: SignalName;
  unit: string;
  min: number;
  max: number;
  normalMin: number;
  normalMax: number;
  noise: number;
  driftRate: number;
}

export const SIGNAL_DEFS: Record<SignalName, SignalDef> = {
  "Engine RPM": { name: "Engine RPM", unit: "rpm", min: 0, max: 7000, normalMin: 650, normalMax: 3500, noise: 80, driftRate: 0.2 },
  "Coolant Temp": { name: "Coolant Temp", unit: "°C", min: 60, max: 120, normalMin: 82, normalMax: 98, noise: 0.5, driftRate: 0.02 },
  "Battery Voltage": { name: "Battery Voltage", unit: "V", min: 10.5, max: 15.0, normalMin: 12.2, normalMax: 14.2, noise: 0.08, driftRate: 0.005 },
  "Brake Pressure": { name: "Brake Pressure", unit: "kPa", min: 0, max: 5000, normalMin: 200, normalMax: 3500, noise: 60, driftRate: 0.5 },
  "Throttle Position": { name: "Throttle Position", unit: "%", min: 0, max: 100, normalMin: 0, normalMax: 85, noise: 2, driftRate: 0.1 },
  "Battery Current": { name: "Battery Current", unit: "A", min: -200, max: 200, normalMin: -80, normalMax: 80, noise: 5, driftRate: 0.1 },
  "Vehicle Speed": { name: "Vehicle Speed", unit: "km/h", min: 0, max: 200, normalMin: 0, normalMax: 120, noise: 2, driftRate: 0.05 },
  "Oil Pressure": { name: "Oil Pressure", unit: "kPa", min: 0, max: 800, normalMin: 200, normalMax: 550, noise: 8, driftRate: 0.03 },
  "Fuel Level": { name: "Fuel Level", unit: "%", min: 0, max: 100, normalMin: 10, normalMax: 100, noise: 0.5, driftRate: 0.001 },
  "Exhaust Temp": { name: "Exhaust Temp", unit: "°C", min: 100, max: 900, normalMin: 200, normalMax: 700, noise: 3, driftRate: 0.1 },
};

export interface ECUState {
  rpm: number;
  coolantTemp: number;
  batteryVoltage: number;
  brakePressure: number;
  throttlePos: number;
  batteryCurrent: number;
  speed: number;
  oilPressure: number;
  fuelLevel: number;
  exhaustTemp: number;
  timestamp: number;
}

export class PhysicsEngine {
  private state: ECUState;
  private driveCycle: "idle" | "accelerating" | "cruising" | "braking" | "decelerating" = "idle";
  private cycleTimer = 0;
  private cycleDuration = 5000;
  private ambientTemp = 25;
  private engineLoad = 0;
  private engineOn = true;

  constructor() {
    this.state = this.initialState();
  }

  private initialState(): ECUState {
    return {
      rpm: 750,
      coolantTemp: 85,
      batteryVoltage: 12.6,
      brakePressure: 0,
      throttlePos: 0,
      batteryCurrent: -10,
      speed: 0,
      oilPressure: 220,
      fuelLevel: 72,
      exhaustTemp: 250,
      timestamp: Date.now(),
    };
  }

  private gaussRandom(): number {
    let u = 0, v = 0;
    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  step(dtMs: number): ECUState {
    const s = { ...this.state };
    const dt = dtMs / 1000;
    this.cycleTimer += dtMs;

    if (this.cycleTimer > this.cycleDuration) {
      this.cycleTimer = 0;
      this.cycleDuration = 4000 + Math.random() * 8000;
      this.transitionDriveCycle();
    }

    this.updateDriveBehavior(s, dt);

    if (this.engineOn) {
      s.rpm = Math.max(600, Math.min(6500, s.rpm + this.gaussRandom() * 20));
      s.throttlePos = Math.max(0, Math.min(100, s.throttlePos + this.gaussRandom() * 1.5));
      s.speed = Math.max(0, Math.min(180, s.speed + this.gaussRandom() * 0.5));

      const thermalRise = s.rpm > 3000 ? (s.rpm - 3000) / 3000 * 0.008 : 0;
      const coolingRate = s.coolantTemp > 82 ? (s.coolantTemp - 82) * 0.002 : 0;
      s.coolantTemp += thermalRise * dt - coolingRate * dt + this.gaussRandom() * 0.2;
      s.coolantTemp = Math.max(75, Math.min(110, s.coolantTemp));

      s.oilPressure = 150 + (s.rpm / 7000) * 350 + this.gaussRandom() * 10;
      s.oilPressure = Math.max(50, Math.min(800, s.oilPressure));

      const loadBasis = s.throttlePos / 100;
      s.batteryCurrent = -(20 + loadBasis * 60) + this.gaussRandom() * 3;
      s.batteryCurrent = Math.max(-200, Math.min(50, s.batteryCurrent));

      s.batteryVoltage = 13.8 - loadBasis * 1.2 + this.gaussRandom() * 0.05;
      s.batteryVoltage = Math.max(11.0, Math.min(14.8, s.batteryVoltage));

      s.exhaustTemp = 200 + loadBasis * 500 + this.gaussRandom() * 15;
      s.exhaustTemp = Math.max(100, Math.min(900, s.exhaustTemp));

      const fuelConsumption = 0.00001 + loadBasis * 0.00005;
      s.fuelLevel -= fuelConsumption * dt;
      s.fuelLevel = Math.max(0, s.fuelLevel);

      if (s.fuelLevel < 5) {
        s.fuelLevel = 72;
      }
    }

    s.timestamp = Date.now();
    this.state = s;
    return s;
  }

  private transitionDriveCycle() {
    const r = Math.random();
    switch (this.driveCycle) {
      case "idle":
        this.driveCycle = r < 0.5 ? "accelerating" : "cruising";
        break;
      case "accelerating":
        this.driveCycle = r < 0.4 ? "cruising" : r < 0.6 ? "decelerating" : "braking";
        break;
      case "cruising":
        this.driveCycle = r < 0.3 ? "decelerating" : r < 0.5 ? "accelerating" : "braking";
        break;
      case "braking":
        this.driveCycle = r < 0.5 ? "idle" : "accelerating";
        break;
      case "decelerating":
        this.driveCycle = r < 0.5 ? "idle" : "accelerating";
        break;
    }
  }

  private updateDriveBehavior(s: ECUState, dt: number) {
    switch (this.driveCycle) {
      case "idle":
        s.rpm += (650 - s.rpm) * 0.1 * dt + this.gaussRandom() * 10;
        s.throttlePos *= 0.9 * dt;
        s.speed *= 0.95 * dt;
        s.brakePressure *= 0.8 * dt;
        break;
      case "accelerating":
        s.rpm += (1200 + Math.random() * 2800 - s.rpm) * 0.08 * dt + this.gaussRandom() * 30;
        s.throttlePos += (25 + Math.random() * 40 - s.throttlePos) * 0.06 * dt;
        s.speed += (20 + Math.random() * 60 - s.speed) * 0.05 * dt;
        s.brakePressure *= 0.9 * dt;
        break;
      case "cruising":
        const targetRPM = 1500 + Math.random() * 500;
        s.rpm += (targetRPM - s.rpm) * 0.03 * dt + this.gaussRandom() * 15;
        s.throttlePos += (20 - s.throttlePos) * 0.02 * dt;
        s.brakePressure *= 0.85 * dt;
        break;
      case "braking":
        s.brakePressure += (1000 + Math.random() * 2000 - s.brakePressure) * 0.1 * dt;
        s.speed *= (1 - 0.08 * dt);
        s.rpm += (s.speed > 5 ? 1200 : 700 - s.rpm) * 0.05 * dt;
        s.throttlePos *= 0.7 * dt;
        break;
      case "decelerating":
        s.speed *= (1 - 0.03 * dt);
        s.rpm += (800 - s.rpm) * 0.04 * dt;
        s.throttlePos *= 0.8 * dt;
        s.brakePressure *= 0.85 * dt;
        break;
    }
  }

  setFault(signal: SignalName, faultValue: number) {
    switch (signal) {
      case "Coolant Temp": this.state.coolantTemp = faultValue; break;
      case "Battery Voltage": this.state.batteryVoltage = faultValue; break;
      case "Oil Pressure": this.state.oilPressure = faultValue; break;
      case "Engine RPM": this.state.rpm = faultValue; break;
      case "Brake Pressure": this.state.brakePressure = faultValue; break;
      default: break;
    }
  }

  getState(): ECUState { return this.state; }
}

export const physics = new PhysicsEngine();
