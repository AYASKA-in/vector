import { motion } from "framer-motion";
import { Gauge, ActivitySquare, AlertTriangle, BrainCircuit, Network, Bell, Settings, Wifi, Server, Shield, Layers, Cpu } from "lucide-react";
import { Card } from "../components/ui/card";
import { cn } from "../lib/utils";

const fadeUp = { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 } };

const protocols = [
  { name: "CAN", desc: "Controller Area Network — 2 ms latency, 42% bus load", color: "#3B82F6" },
  { name: "LIN", desc: "Local Interconnect Network — 8 ms latency, 18% bus load", color: "#22C55E" },
  { name: "OBD-II", desc: "On-Board Diagnostics II — 14 ms latency, 6% bus load", color: "#F59E0B" },
  { name: "UART", desc: "Universal Asynchronous Receiver-Transmitter — 87 ms latency, 3% bus load", color: "#A78BFA" },
];

const stack = [
  { icon: Cpu, label: "Physics Engine", desc: "10 interrelated signals with drive-cycle simulation" },
  { icon: Network, label: "Protocol Bridge", desc: "CAN · LIN · OBD-II · UART abstraction with priority fallback" },
  { icon: BrainCircuit, label: "Predictive ML", desc: "Z-score anomaly detection, linear regression, RUL estimator" },
  { icon: Server, label: "Cloud Gateway", desc: "WebSocket + REST backend for remote fleet monitoring" },
  { icon: Shield, label: "Role-Based Access", desc: "Driver · Engineer · Fleet Operator personas" },
  { icon: Layers, label: "Multi-Vehicle Fleet", desc: "8 parallel physics engines with per-vehicle fault tracking" },
];

const signals = [
  { name: "Engine RPM", normal: "650—3500 rpm", noise: "±80" },
  { name: "Coolant Temp", normal: "82—98 °C", noise: "±0.5" },
  { name: "Battery Voltage", normal: "12.2—14.2 V", noise: "±0.08" },
  { name: "Brake Pressure", normal: "200—3500 kPa", noise: "±60" },
  { name: "Throttle Position", normal: "0—85%", noise: "±2" },
  { name: "Vehicle Speed", normal: "0—120 km/h", noise: "±2" },
  { name: "Oil Pressure", normal: "200—550 kPa", noise: "±8" },
  { name: "Fuel Level", normal: "10—100%", noise: "±0.5" },
  { name: "Battery Current", normal: "-80—80 A", noise: "±5" },
  { name: "Exhaust Temp", normal: "200—700 °C", noise: "±3" },
];

export default function AboutPage() {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} className="space-y-6 max-w-4xl">
      <motion.div {...fadeUp} transition={{ duration: 0.4 }}>
        <h1 className="text-xl font-bold text-text-primary">VECTOR · Architecture</h1>
        <p className="text-sm text-text-muted mt-0.5">ECU Intelligence Platform — Protocol-Agnostic Fault Detection & Fleet Management</p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <motion.div {...fadeUp} transition={{ delay: 0.05 }}>
          <Card>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-3 flex items-center gap-2"><Gauge size={12} /> System Flow</h2>
            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-2 p-2 rounded-lg bg-surface/50">
                <span className="w-6 h-6 rounded bg-accent/20 text-accent flex items-center justify-center font-mono text-[10px] font-bold">1</span>
                <span className="text-text-secondary">Physics Engine simulates 10 signals at 200ms intervals</span>
              </div>
              <div className="flex items-center gap-2 p-2 rounded-lg bg-surface/50">
                <span className="w-6 h-6 rounded bg-accent/20 text-accent flex items-center justify-center font-mono text-[10px] font-bold">2</span>
                <span className="text-text-secondary">Protocol Bridge resolves each signal across CAN/LIN/OBD-II/UART</span>
              </div>
              <div className="flex items-center gap-2 p-2 rounded-lg bg-surface/50">
                <span className="w-6 h-6 rounded bg-accent/20 text-accent flex items-center justify-center font-mono text-[10px] font-bold">3</span>
                <span className="text-text-secondary">Predictive Engine computes z-score anomalies + trend regression</span>
              </div>
              <div className="flex items-center gap-2 p-2 rounded-lg bg-surface/50">
                <span className="w-6 h-6 rounded bg-accent/20 text-accent flex items-center justify-center font-mono text-[10px] font-bold">4</span>
                <span className="text-text-secondary">Fault Injector applies 8 predefined DTCs with real signal effects</span>
              </div>
              <div className="flex items-center gap-2 p-2 rounded-lg bg-surface/50">
                <span className="w-6 h-6 rounded bg-accent/20 text-accent flex items-center justify-center font-mono text-[10px] font-bold">5</span>
                <span className="text-text-secondary">DataStore persists to localStorage — CSV + HTML report export</span>
              </div>
              <div className="flex items-center gap-2 p-2 rounded-lg bg-surface/50">
                <span className="w-6 h-6 rounded bg-accent/20 text-accent flex items-center justify-center font-mono text-[10px] font-bold">6</span>
                <span className="text-text-secondary">WebSocket client syncs to cloud gateway for remote monitoring</span>
              </div>
            </div>
          </Card>
        </motion.div>

        <motion.div {...fadeUp} transition={{ delay: 0.1 }}>
          <Card>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-3">Protocol Layer</h2>
            <div className="space-y-2">
              {protocols.map((p) => (
                <div key={p.name} className="flex items-center gap-3 p-2 rounded-lg bg-surface/50">
                  <span className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold font-mono" style={{ backgroundColor: `${p.color}20`, color: p.color }}>{p.name}</span>
                  <span className="text-xs text-text-secondary">{p.desc}</span>
                </div>
              ))}
            </div>
          </Card>
        </motion.div>
      </div>

      <motion.div {...fadeUp} transition={{ delay: 0.15 }}>
        <Card>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-3 flex items-center gap-2"><Cpu size={12} /> Signals</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2">
            {signals.map((s) => (
              <div key={s.name} className="bg-surface/50 rounded-lg p-2.5 border border-border/50">
                <p className="text-xs font-medium text-text-primary">{s.name}</p>
                <p className="text-[10px] text-text-muted font-mono">Normal: {s.normal}</p>
                <p className="text-[10px] text-text-muted">Noise: ±{s.noise}</p>
              </div>
            ))}
          </div>
        </Card>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <motion.div {...fadeUp} transition={{ delay: 0.2 }}>
          <Card>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-3 flex items-center gap-2"><Layers size={12} /> Tech Stack</h2>
            <div className="space-y-2">
              {stack.map((item) => (
                <div key={item.label} className="flex items-center gap-3 p-2 rounded-lg bg-surface/50">
                  <item.icon size={16} className="text-accent shrink-0" />
                  <div>
                    <p className="text-xs font-medium text-text-primary">{item.label}</p>
                    <p className="text-[10px] text-text-muted">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </motion.div>

        <motion.div {...fadeUp} transition={{ delay: 0.25 }}>
          <Card>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-3">Key Numbers</h2>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "Signal Rate", value: "200ms" },
                { label: "Physics Engine", value: "10 signals" },
                { label: "Protocols", value: "4 (CAN/LIN/OBD-II/UART)" },
                { label: "DTCs", value: "8 predefined" },
                { label: "Fleet Size", value: "8 vehicles" },
                { label: "Z-Score Threshold", value: "2.5σ / 3.5σ" },
                { label: "Regression Window", value: "20 samples" },
                { label: "Local Storage", value: "~500 KB" },
                { label: "Routes", value: "8 code-split" },
                { label: "Main Bundle", value: "~270 KB gzip" },
                { label: "Roles", value: "3 personas" },
                { label: "Drive Cycles", value: "5 states" },
              ].map((k) => (
                <div key={k.label} className="bg-surface/50 rounded-lg p-2.5 border border-border/50">
                  <p className="text-[10px] text-text-muted">{k.label}</p>
                  <p className="text-xs font-mono font-bold text-text-primary">{k.value}</p>
                </div>
              ))}
            </div>
          </Card>
        </motion.div>
      </div>

      <motion.p {...fadeUp} transition={{ delay: 0.3 }} className="text-center text-[10px] text-text-muted pt-4">
        VECTOR v12.8.0 · Built with React · TypeScript · Framer Motion · Recharts · Tailwind CSS · shadcn/ui
      </motion.p>
    </motion.div>
  );
}
