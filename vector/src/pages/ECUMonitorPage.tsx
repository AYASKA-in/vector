import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { useToast } from "../components/ui/toast";
import { PageSkeleton, EmptyState, ErrorState } from "../components/ui/states";
import { FaultInjectorPanel } from "../components/engine/FaultInjectorPanel";
import { ProtocolFrameViewer } from "../components/engine/ProtocolFrameViewer";
import { ProtocolBridgeViewer } from "../components/engine/ProtocolBridgeViewer";
import { stream, type LiveSignal } from "../engine/stream";
import { dataStore } from "../engine/datastore";
import { exportCsv, downloadReport } from "../engine/export";
import { useVehicle } from "../engine/vehicle-context";
import { cn } from "../lib/utils";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { Pin, Search, Activity, Camera, Download, X, Gauge, Clock, HardDrive } from "lucide-react";
import type { ECUModule } from "../types";

const modules: { key: ECUModule; label: string; color: string }[] = [
  { key: "engine", label: "Engine", color: "#3B82F6" },
  { key: "battery", label: "Battery", color: "#22C55E" },
  { key: "braking", label: "Braking", color: "#EF4444" },
  { key: "thermal", label: "Thermal", color: "#F59E0B" },
  { key: "transmission", label: "Transmission", color: "#A78BFA" },
  { key: "diagnostics", label: "Diagnostics", color: "#06B6D4" },
];

function SnapshotModal({ onClose }: { onClose: () => void }) {
  const signals = stream.getSnapshotSignals();
  const dtcs = dataStore.getDtcLog();
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
        className="bg-bg-elevated border border-border rounded-2xl p-6 max-w-md w-full shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Camera size={16} className="text-accent" />
            <h2 className="text-sm font-semibold text-text-primary">Diagnostic Snapshot</h2>
          </div>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary cursor-pointer"><X size={16} /></button>
        </div>
        <div className="space-y-2 mb-4">
          <div className="bg-surface rounded-lg px-3 py-2 flex justify-between text-xs"><span className="text-text-muted">Vehicle</span><span className="text-text-primary font-mono">{stream.getVehicleName()}</span></div>
          <div className="bg-surface rounded-lg px-3 py-2 flex justify-between text-xs"><span className="text-text-muted">Timestamp</span><span className="text-text-primary font-mono">{new Date().toLocaleString()}</span></div>
          <div className="bg-surface rounded-lg px-3 py-2 flex justify-between text-xs"><span className="text-text-muted">Active DTCs</span><span className="text-error font-mono">{dtcs.length}</span></div>
          <div className="bg-surface rounded-lg px-3 py-2 flex justify-between text-xs"><span className="text-text-muted">Protocols</span><span className="text-text-primary font-mono">CAN · LIN · OBD-II · UART</span></div>
          <div className="bg-surface rounded-lg px-3 py-2 max-h-32 overflow-y-auto">
            <p className="text-[10px] text-text-muted mb-1">Live Signals</p>
            {Object.entries(signals).slice(0, 10).map(([k, v]) => (
              <div key={k} className="flex justify-between text-[10px] font-mono py-0.5">
                <span className="text-text-secondary">{k}</span>
                <span className="text-text-primary">{v}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="flex gap-2">
          <Button size="sm" className="flex-1" onClick={() => { downloadReport(); onClose(); }}><Download size={12} /> Export Report</Button>
          <Button size="sm" variant="secondary" className="flex-1" onClick={() => { exportCsv(); onClose(); }}>Export CSV</Button>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default function ECUMonitorPage() {
  const [activeModule, setActiveModule] = useState<ECUModule>("engine");
  const [liveSignals, setLiveSignals] = useState<Record<string, LiveSignal>>({});
  const [chartData, setChartData] = useState<Record<string, any[]>>({});
  const [pinnedSignals, setPinnedSignals] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [showSnapshot, setShowSnapshot] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [historyRange, setHistoryRange] = useState<"5m" | "15m" | "1h" | "all">("5m");
  const [historyData, setHistoryData] = useState<Record<string, any[]>>({});
  const { addToast } = useToast();
  const { currentVehicle } = useVehicle();

  useEffect(() => {
    const timer = setTimeout(() => { setLoading(false); stream.start(); }, 500);
    const unsub = stream.onEvent((event) => {
      if (event.type !== "signal") return;
      const s = event.data as LiveSignal;
      if (s.vehicleId !== currentVehicle.id) return;
      setLiveSignals((prev) => ({ ...prev, [s.name]: s }));
      setChartData((prev) => {
        const arr = [...(prev[s.name] || []), { time: new Date().toLocaleTimeString(), value: s.value }].slice(-50);
        return { ...prev, [s.name]: arr };
      });
    });
    return () => { clearTimeout(timer); unsub(); stream.stop(); };
  }, [currentVehicle.id]);

  const loadHistory = useCallback(() => {
    const now = Date.now();
    const ranges = { "5m": now - 300000, "15m": now - 900000, "1h": now - 3600000, "all": 0 };
    const since = ranges[historyRange];
    const names = Object.keys(liveSignals);
    if (names.length === 0) { setHistoryData({}); return; }
    const result: Record<string, any[]> = {};
    names.forEach((name) => {
      const pts = stream.getHistory(name, since);
      result[name] = pts.map((p) => ({ time: new Date(p.t).toLocaleTimeString(), value: p.v }));
    });
    setHistoryData(result);
    setShowHistory(true);
    addToast(`Loaded ${names.length} signals from local storage (${historyRange})`, "info");
  }, [historyRange, liveSignals, addToast]);

  const togglePin = useCallback((name: string) => {
    setPinnedSignals((prev) => {
      const next = prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name];
      addToast(next.includes(name) ? `Pinned ${name}` : `Unpinned ${name}`, "info");
      return next;
    });
  }, [addToast]);

  if (loading) return <PageSkeleton rows={6} />;

  const moduleSignals = Object.values(liveSignals).filter((s) => s.module === activeModule);
  const visibleSignals = searchQuery
    ? moduleSignals.filter((s) => s.name.toLowerCase().includes(searchQuery.toLowerCase()))
    : [...moduleSignals].sort((a, b) => {
        const aP = pinnedSignals.includes(a.name) ? 0 : 1;
        const bP = pinnedSignals.includes(b.name) ? 0 : 1;
        return aP - bP;
      });

  const activeColor = modules.find((m) => m.key === activeModule)?.color ?? "#3B82F6";
  const chartKey = Object.keys(chartData).find((k) => pinnedSignals.includes(k)) || Object.keys(chartData)[0];

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <AnimatePresence>{showSnapshot && <SnapshotModal onClose={() => setShowSnapshot(false)} />}</AnimatePresence>

      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary">ECU Monitor</h1>
          <p className="text-sm text-text-muted mt-0.5">{Object.keys(liveSignals).length} live signals · {dataStore.getStorageInfo().totalItems} stored data points</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => setShowSnapshot(true)}><Camera size={14} /> Snapshot</Button>
          <Button variant="secondary" size="sm" onClick={exportCsv}><Download size={14} /> CSV</Button>
          <Button variant="ghost" size="sm" onClick={downloadReport}><HardDrive size={14} /> Report</Button>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        {modules.map((m, i) => (
          <motion.button
            key={m.key}
            initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
            onClick={() => setActiveModule(m.key)}
            className={cn("px-4 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer", activeModule === m.key ? "text-white shadow-sm" : "bg-surface text-text-secondary hover:text-text-primary")}
            style={activeModule === m.key ? { backgroundColor: m.color } : {}}
          >
            {m.label}
          </motion.button>
        ))}
      </div>

      <div className="relative max-w-xs">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
        <input type="text" placeholder="Search signals..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-surface border border-border rounded-lg pl-9 pr-3 py-2 text-xs text-text-primary placeholder:text-text-muted outline-none focus:border-accent transition-colors" />
        {searchQuery && <button onClick={() => setSearchQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary cursor-pointer"><X size={12} /></button>}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          {visibleSignals.length === 0 ? (
            <EmptyState icon={<Activity size={20} />} title="No signals" description="No signals for this ECU module. Switch modules or wait for data." />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <AnimatePresence>
                {visibleSignals.map((s, i) => (
                  <motion.div
                    key={s.name} layout
                    initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.15, delay: i * 0.02 }}
                  >
                    <Card className={cn("relative", pinnedSignals.includes(s.name) && "border-accent/40")}>
                      <button onClick={() => togglePin(s.name)} className="absolute top-3 right-3 text-text-muted hover:text-accent transition-colors cursor-pointer">
                        <Pin size={12} className={cn(pinnedSignals.includes(s.name) && "fill-accent text-accent")} />
                      </button>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-mono text-text-muted uppercase">{s.name}</span>
                        <span className="text-[10px] text-text-muted">{s.unit}</span>
                      </div>
                      <div className="flex items-baseline gap-1 mb-1">
                        <AnimatePresence mode="popLayout">
                          <motion.span key={s.value} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} transition={{ duration: 0.1 }}
                            className={cn("text-xl font-bold font-mono tabular-nums", s.trend === "up" ? "text-success" : s.trend === "down" ? "text-error" : "text-text-primary")}
                          >{s.value}</motion.span>
                        </AnimatePresence>
                        <span className="text-[10px] text-text-muted font-mono">{s.unit}</span>
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-text-muted">
                        <div className="flex items-center gap-1">
                          <Activity size={10} />
                          <span>Live</span>
                        </div>
                        {s.deviation !== 0 && <span className={cn("font-medium", s.deviation > 0 ? "text-error" : "text-warning")}>{s.deviation > 0 ? "+" : ""}{s.deviation}%</span>}
                      </div>
                    </Card>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}

          <Card>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                {chartKey ? `${chartKey} · Live` : "Signal Timeline"}
              </h2>
              <div className="flex items-center gap-2">
                {(["5m", "15m", "1h", "all"] as const).map((r) => (
                  <button key={r} onClick={() => { setHistoryRange(r); loadHistory(); }}
                    className={cn("text-[9px] px-2 py-1 rounded cursor-pointer", historyRange === r ? "bg-accent text-white" : "bg-surface text-text-muted hover:text-text-primary")}
                  >{r === "all" ? "ALL" : r}</button>
                ))}
              </div>
            </div>
            <div className="h-48">
              {chartData[chartKey] ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData[chartKey]}>
                    <XAxis dataKey="time" tick={{ fill: "#64748B", fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: "#64748B", fontSize: 10 }} axisLine={false} tickLine={false} width={40} />
                    <Tooltip contentStyle={{ background: "#1A1F2B", border: "1px solid #2A3040", borderRadius: 8, fontSize: 12, color: "#F1F5F9" }} />
                    <Line type="monotone" dataKey="value" stroke={activeColor} strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <EmptyState icon={<Clock size={20} />} title="No chart data" description="Signals will appear here once streaming begins." />
              )}
            </div>
          </Card>

          {showHistory && Object.keys(historyData).length > 0 && (
            <Card>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                  Historical · Last {historyRange}
                </h2>
                <button onClick={() => setShowHistory(false)} className="text-[10px] text-text-muted hover:text-text-primary cursor-pointer">HIDE</button>
              </div>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={historyData[Object.keys(historyData)[0]] || []}>
                    <XAxis dataKey="time" tick={{ fill: "#64748B", fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: "#64748B", fontSize: 10 }} axisLine={false} tickLine={false} width={40} />
                    <Tooltip contentStyle={{ background: "#1A1F2B", border: "1px solid #2A3040", borderRadius: 8, fontSize: 12 }} />
                    {Object.keys(historyData).slice(0, 3).map((name, i) => (
                      <Line key={name} type="monotone" dataKey="value" stroke={[activeColor, "#22C55E", "#F59E0B"][i]} strokeWidth={1.5} dot={false} name={name} data={historyData[name]} />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <p className="text-[10px] text-text-muted mt-2">{Object.keys(historyData).length} signals · pulled from localStorage</p>
            </Card>
          )}
        </div>

        <div className="lg:col-span-1 space-y-4">
          <FaultInjectorPanel />
          <ProtocolBridgeViewer />
          <ProtocolFrameViewer maxFrames={40} />
        </div>
      </div>
    </motion.div>
  );
}
