import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { stream, type LiveSignal } from "../engine/stream";
import { useVehicle } from "../engine/vehicle-context";
import { cn } from "../lib/utils";
import { Battery, Fuel, Thermometer, Activity, AlertTriangle } from "lucide-react";

function SpeedGauge({ value, unit }: { value: number; unit: string }) {
  const angle = Math.min(180, (value / 200) * 180);
  return (
    <div className="relative w-48 h-48 sm:w-56 sm:h-56 mx-auto">
      <svg viewBox="0 0 200 200" className="w-full h-full">
        <path d="M 20 180 A 80 80 0 0 1 180 180" fill="none" stroke="#1E2432" strokeWidth="8" strokeLinecap="round" />
        <motion.path
          d="M 20 180 A 80 80 0 0 1 180 180"
          fill="none" stroke="#3B82F6" strokeWidth="8" strokeLinecap="round"
          strokeDasharray="251"
          initial={{ strokeDashoffset: 251 }}
          animate={{ strokeDashoffset: 251 - (angle / 180) * 251 }}
          transition={{ duration: 0.3, ease: "easeOut" as const }}
        />
        {[0, 40, 80, 120, 160, 200].map((v) => {
          const a = ((v / 200) * 180 - 90) * (Math.PI / 180);
          const x1 = 100 + 64 * Math.cos(a);
          const y1 = 180 + 64 * Math.sin(a);
          const x2 = 100 + 72 * Math.cos(a);
          const y2 = 180 + 72 * Math.sin(a);
          return <line key={v} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#64748B" strokeWidth="2" />;
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          key={Math.round(value)}
          initial={{ opacity: 0, scale: 1.2 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-5xl sm:text-6xl font-bold font-mono text-text-primary"
        >
          {Math.round(value)}
        </motion.span>
        <span className="text-xs text-text-muted uppercase tracking-wider mt-1">{unit}</span>
      </div>
    </div>
  );
}

function MiniGauge({ label, value, unit, max, color, icon }: { label: string; value: number; unit: string; max: number; color: string; icon: React.ReactNode }) {
  const pct = Math.min(100, (value / max) * 100);
  return (
    <div className="bg-bg-secondary rounded-xl border border-border p-3 flex items-center gap-3">
      <div className="relative w-12 h-12 shrink-0">
        <svg viewBox="0 0 48 48" className="w-full h-full">
          <circle cx="24" cy="24" r="20" fill="none" stroke="#1E2432" strokeWidth="4" />
          <motion.circle
            cx="24" cy="24" r="20" fill="none" stroke={color} strokeWidth="4"
            strokeDasharray="126"
            initial={{ strokeDashoffset: 126 }}
            animate={{ strokeDashoffset: 126 - (pct / 100) * 126 }}
            transition={{ duration: 0.5, ease: "easeOut" as const }}
            strokeLinecap="round"
            transform="rotate(-90 24 24)"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center text-xs font-mono font-bold" style={{ color }}>
          {Math.round(value)}
        </div>
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 text-[10px] text-text-muted uppercase tracking-wider">
          {icon} {label}
        </div>
        <div className="text-sm font-mono text-text-primary font-medium">{value} {unit}</div>
      </div>
    </div>
  );
}

export default function DriverDashboard() {
  const [signals, setSignals] = useState<Record<string, LiveSignal>>({});
  const [loading, setLoading] = useState(true);
  const [snapshot, setSnapshot] = useState<Record<string, number>>({});
  const { currentVehicle } = useVehicle();

  useEffect(() => {
    stream.setVehicleId(currentVehicle.id);
    stream.start();
    const timer = setTimeout(() => setLoading(false), 500);
    const unsub = stream.onEvent((event) => {
      if (event.type === "signal") {
        const s = event.data as LiveSignal;
        if (s.vehicleId !== currentVehicle.id) return;
        setSignals((prev) => ({ ...prev, [s.name]: s }));
      }
    });
    const snapInterval = setInterval(() => {
      setSnapshot(stream.getSnapshotSignals());
    }, 2000);
    return () => { clearTimeout(timer); clearInterval(snapInterval); unsub(); stream.stop(); };
  }, [currentVehicle.id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-bg-primary flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
          className="w-8 h-8 border-2 border-accent/30 border-t-accent rounded-full"
        />
      </div>
    );
  }

  const speed = signals["Vehicle Speed"];
  const rpm = signals["Engine RPM"];
  const battery = signals["Battery Voltage"];
  const fuel = signals["Fuel Level"];
  const coolant = signals["Coolant Temp"];
  const hasIssues = Object.values(signals).some((s) => !s.healthy);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen bg-bg-primary p-4 sm:p-6 space-y-6"
    >
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-text-primary">{currentVehicle.name}</h1>
          <p className="text-xs text-text-muted font-mono">{currentVehicle.vin}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className={cn("w-2 h-2 rounded-full", hasIssues ? "bg-error animate-pulse-dot" : "bg-success")} />
          <span className="text-xs text-text-secondary">{hasIssues ? "Service Required" : "All Nominal"}</span>
        </div>
      </div>

      {hasIssues && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2 px-4 py-3 bg-error/10 border border-error/20 rounded-xl"
        >
          <AlertTriangle size={16} className="text-error shrink-0" />
          <span className="text-xs text-error font-medium">Vehicle requires attention — check alerts for details</span>
        </motion.div>
      )}

      <SpeedGauge value={speed?.value ?? 0} unit={speed?.unit ?? "km/h"} />

      <div className="grid grid-cols-2 gap-3 max-w-lg mx-auto">
        <MiniGauge label="RPM" value={rpm?.value ?? 0} unit="rpm" max={7000} color="#22C55E" icon={<Activity size={10} />} />
        <MiniGauge label="Battery" value={battery?.value ?? 0} unit="V" max={15} color="#3B82F6" icon={<Battery size={10} />} />
        <MiniGauge label="Fuel" value={fuel?.value ?? 0} unit="%" max={100} color="#F59E0B" icon={<Fuel size={10} />} />
        <MiniGauge label="Coolant" value={coolant?.value ?? 0} unit="°C" max={120} color="#EF4444" icon={<Thermometer size={10} />} />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-w-lg mx-auto text-center text-[10px] text-text-muted">
        {Object.entries(snapshot).slice(0, 8).map(([name, val]) => (
          <div key={name} className="bg-bg-secondary rounded-lg border border-border p-2">
            <div className="uppercase tracking-wider mb-0.5">{name}</div>
            <div className="font-mono text-xs font-bold text-text-primary">{typeof val === "number" ? val.toFixed(1) : val}</div>
          </div>
        ))}
      </div>

      <p className="text-center text-[10px] text-text-muted pt-4 border-t border-border">
        VECTOR Fleet Gateway · CAN · LIN · OBD-II · UART · v12.8.0
      </p>
    </motion.div>
  );
}
