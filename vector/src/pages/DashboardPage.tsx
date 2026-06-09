import { useEffect, useState, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { useToast } from "../components/ui/toast";
import { PageSkeleton, EmptyState } from "../components/ui/states";
import { FaultInjectorPanel } from "../components/engine/FaultInjectorPanel";
import { ProtocolFrameViewer } from "../components/engine/ProtocolFrameViewer";
import { ProtocolBridgeViewer } from "../components/engine/ProtocolBridgeViewer";
import { stream, type LiveSignal } from "../engine/stream";
import { fleetEngines } from "../engine/fleet-engine";
import { dataStore } from "../engine/datastore";
import { faultInjector } from "../engine/fault-injector";
import { useKeyboardShortcuts } from "../lib/shortcuts";
import { exportCsv, downloadReport } from "../engine/export";
import { useVehicle } from "../engine/vehicle-context";
import { Gauge, Activity, Battery, Thermometer, Disc, Download, Camera, AlertTriangle, ChevronDown, FileText, Wifi, HardDrive } from "lucide-react";
import { cn, timeAgo } from "../lib/utils";

function SignalCard({ signal, icon, label }: { signal: LiveSignal | null; icon: React.ReactNode; label: string }) {
  if (!signal) return (
    <div className="bg-bg-secondary rounded-xl border border-border p-4 flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-[10px] text-text-muted uppercase tracking-wider font-medium">{label}</span>
      </div>
      <div className="text-2xl font-bold font-mono text-text-muted">—</div>
      <div className="flex items-center gap-2 text-[10px] text-text-muted">
        <span className="w-1 h-1 rounded-full bg-text-muted" /> Waiting...
      </div>
    </div>
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-bg-secondary rounded-xl border border-border p-4 flex flex-col gap-2"
    >
      <div className="flex items-center justify-between">
        <span className="text-[10px] text-text-muted uppercase tracking-wider font-medium">{label}</span>
        <motion.span key={signal.value} initial={{ scale: 1.3, opacity: 0.5 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.12 }}>{icon}</motion.span>
      </div>
      <div className="flex items-baseline gap-1.5">
        <AnimatePresence mode="popLayout">
          <motion.span
            key={signal.value}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.1 }}
            className={cn(
              "text-2xl font-bold font-mono tabular-nums",
              signal.trend === "up" ? "text-success" : signal.trend === "down" ? "text-error" : "text-text-primary"
            )}
          >
            {signal.value}
          </motion.span>
        </AnimatePresence>
        <span className="text-xs text-text-muted font-mono">{signal.unit}</span>
        {signal.deviation !== 0 && (
          <span className={cn("text-[10px] font-mono ml-auto", signal.deviation > 0 ? "text-error" : "text-warning")}>
            {signal.deviation > 0 ? "+" : ""}{signal.deviation}%
          </span>
        )}
      </div>
      <div className="flex items-center gap-2 text-[10px] text-text-muted">
        <span className={cn("w-1 h-1 rounded-full", signal.healthy ? "bg-success" : "bg-error animate-pulse-dot")} />
        {signal.healthy ? "Nominal" : "Anomaly"}
      </div>
    </motion.div>
  );
}

export default function DashboardPage() {
  const [signals, setSignals] = useState<Record<string, LiveSignal>>({});
  const [loading, setLoading] = useState(true);
  const [vehicleMenuOpen, setVehicleMenuOpen] = useState(false);
  const { currentVehicle, setCurrentVehicle, availableVehicles } = useVehicle();
  const [storageInfo, setStorageInfo] = useState(dataStore.getStorageInfo());
  const [fleetSummary, setFleetSummary] = useState(fleetEngines.getFleetSummary());
  const { addToast } = useToast();

  useKeyboardShortcuts(useMemo(() => ({
    s: () => { addToast("Shortcut active: Snapshot", "success"); },
    " ": () => { addToast("Stream paused (Space)", "info"); },
  }), [addToast]));

  useEffect(() => {
    stream.setVehicleName(currentVehicle.name);
    stream.setVehicleId(currentVehicle.id);
    stream.start();
    const timer = setTimeout(() => setLoading(false), 500);
    const unsub = stream.onEvent((event) => {
      if (event.type === "signal") {
        const s = event.data as LiveSignal;
        if (s.vehicleId !== currentVehicle.id) return;
        setSignals((prev) => ({ ...prev, [s.name]: s }));
      }
      if (event.type === "alert") {
        addToast(`${(event.data as any).code}: ${(event.data as any).description}`, "critical");
      }
      if (event.type === "dtc") {
        setStorageInfo(dataStore.getStorageInfo());
      }
    });
    const infoInterval = setInterval(() => {
      setStorageInfo(dataStore.getStorageInfo());
      setFleetSummary(fleetEngines.getFleetSummary());
    }, 5000);
    return () => { clearTimeout(timer); clearInterval(infoInterval); unsub(); stream.stop(); };
  }, [addToast, currentVehicle.name]);

  const handleSnapshot = useCallback(() => {
    const snap = {
      id: `snap-${Date.now()}`,
      timestamp: Date.now(),
      vehicleId: currentVehicle.id,
      vehicleName: currentVehicle.name,
      signals: stream.getSnapshotSignals(),
      dtcs: dataStore.getDtcLog().length,
      protocols: "CAN · LIN · OBD-II · UART",
    };
    dataStore.saveSnapshot(snap);
    addToast("Diagnostic snapshot saved to local storage", "success");
  }, [currentVehicle, addToast]);

  const activeFaults = faultInjector.getActiveFaults();
  const criticalFaults = activeFaults.filter((f) => f.severity === "critical");
  const hasIssues = criticalFaults.length > 0;

  if (loading) return <PageSkeleton />;

  const signalCards = [
    { key: "Engine RPM", icon: <Gauge size={16} className="text-accent" />, label: "ENGINE RPM" },
    { key: "Coolant Temp", icon: <Thermometer size={16} className="text-warning" />, label: "COOLANT TEMP" },
    { key: "Battery Voltage", icon: <Battery size={16} className="text-success" />, label: "BATTERY VOLTAGE" },
    { key: "Brake Pressure", icon: <Disc size={16} className="text-error" />, label: "BRAKE PRESSURE" },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-text-primary">Fleet Dashboard</h1>
            <motion.span
              animate={{ opacity: [1, 0.4, 1] }}
              transition={{ repeat: Infinity, duration: 2 }}
              className="w-1.5 h-1.5 rounded-full bg-success"
            />
          </div>
          <p className="text-sm text-text-muted mt-0.5">
            {hasIssues
              ? `${criticalFaults.length} active fault${criticalFaults.length > 1 ? "s" : ""} — diagnostics advised`
              : "All systems nominal"
            }
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <button
              onClick={() => setVehicleMenuOpen(!vehicleMenuOpen)}
              className="flex items-center gap-2 px-3 py-2 bg-surface border border-border rounded-lg text-xs text-text-primary hover:border-accent/40 transition-colors cursor-pointer"
            >
              {currentVehicle.name}
              <ChevronDown size={12} className={cn("transition-transform", vehicleMenuOpen && "rotate-180")} />
            </button>
            {vehicleMenuOpen && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="absolute top-full mt-1 right-0 w-56 bg-bg-elevated border border-border rounded-xl shadow-xl z-20 py-1"
              >
                {availableVehicles.slice(0, 5).map((v) => (
                  <button
                    key={v.id}
                    onClick={() => { setCurrentVehicle(v); setVehicleMenuOpen(false); stream.setVehicleName(v.name); }}
                    className={cn("w-full text-left px-3 py-2 text-xs hover:bg-white/5 transition-colors cursor-pointer", currentVehicle.id === v.id ? "text-accent" : "text-text-primary")}
                  >
                    <span className="font-medium">{v.name}</span>
                    <span className={cn("ml-2 text-[10px]", v.health >= 80 ? "text-success" : v.health >= 50 ? "text-warning" : "text-error")}>{v.health}%</span>
                  </button>
                ))}
              </motion.div>
            )}
          </div>
          <Button variant="secondary" size="sm" onClick={handleSnapshot}><Camera size={14} /> Snapshot</Button>
          <Button variant="secondary" size="sm" onClick={exportCsv}><Download size={14} /> CSV</Button>
          <Button variant="ghost" size="sm" onClick={downloadReport}><FileText size={14} /> Report</Button>
        </div>
      </div>

      {hasIssues && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2 px-4 py-2.5 bg-error/10 border border-error/20 rounded-xl"
        >
          <AlertTriangle size={14} className="text-error shrink-0" />
          <span className="text-xs text-error font-medium">
            {criticalFaults.map((f) => f.code).join(", ")} — {criticalFaults[0].description}
          </span>
        </motion.div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {signalCards.map(({ key, icon, label }, i) => (
          <motion.div key={key} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
            <SignalCard signal={signals[key] || null} icon={icon} label={label} />
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="lg:col-span-1 space-y-4">
          <FaultInjectorPanel />
          <ProtocolBridgeViewer />
          <ProtocolFrameViewer maxFrames={30} />
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="lg:col-span-2 space-y-4">
          <Card>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-3">Fleet Overview</h2>
            <div className="flex items-center gap-4 mb-4">
              {(["healthy", "warning", "critical", "offline"] as const).map((s) => (
                <div key={s} className="flex items-center gap-2 text-xs">
                  <span className={cn("w-2 h-2 rounded-full", s === "healthy" ? "bg-success" : s === "warning" ? "bg-warning" : s === "critical" ? "bg-error" : "bg-text-muted")} />
                  <span className="text-text-secondary capitalize">{s}</span>
                  <span className="font-mono font-bold text-text-primary">{fleetSummary[s]}</span>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {availableVehicles.slice(0, 4).map((v) => {
                const h = fleetEngines.getVehicleHealth(v.id);
                const st = fleetEngines.getVehicleStatus(v.id);
                return (
                  <div key={v.id} className="flex items-center gap-3 p-2.5 rounded-lg bg-surface/50">
                    <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold font-mono", h >= 80 ? "bg-success/15 text-success" : h >= 50 ? "bg-warning/15 text-warning" : h > 0 ? "bg-error/15 text-error" : "bg-text-muted/15 text-text-muted")}>
                      {h}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-text-primary truncate">{v.name}</p>
                      <p className="text-[10px] text-text-muted">{st === "online" ? "Connected" : st === "offline" ? "Offline" : "Degraded"}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted">Data Integrity</h2>
            </div>
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <Wifi size={14} className="text-success" />
                <div>
                  <p className="text-[10px] text-text-muted">Stream Status</p>
                  <p className="text-xs font-mono text-success font-medium">ACTIVE · 200ms</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <HardDrive size={14} className="text-accent" />
                <div>
                  <p className="text-[10px] text-text-muted">Local Storage</p>
                  <p className="text-xs font-mono text-text-primary font-medium">{storageInfo.totalItems} items · {(storageInfo.totalBytes / 1024).toFixed(1)} KB</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Activity size={14} className="text-info" />
                <div>
                  <p className="text-[10px] text-text-muted">Physics Engine</p>
                  <p className="text-xs font-mono text-text-primary font-medium">v2.0 · Drive Cycle</p>
                </div>
              </div>
            </div>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  );
}
