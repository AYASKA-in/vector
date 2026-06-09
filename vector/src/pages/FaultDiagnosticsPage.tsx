import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { useToast } from "../components/ui/toast";
import { EmptyState } from "../components/ui/states";
import { stream } from "../engine/stream";
import { dataStore } from "../engine/datastore";
import { faultInjector } from "../engine/fault-injector";
import { cn, timeAgo } from "../lib/utils";
import { AlertTriangle, XCircle, Info, ChevronDown, ChevronUp, Activity, RefreshCw } from "lucide-react";

interface DtcDisplay {
  code: string;
  description: string;
  severity: "critical" | "warning" | "info";
  count: number;
  lastSeen: number;
  firstSeen: number;
  module: string;
  probableCause: string;
  recommendedAction: string;
}

const severityIcons = { critical: XCircle, warning: AlertTriangle, info: Info };
const tabs: { key: string; label: string }[] = [
  { key: "all", label: "All" },
  { key: "critical", label: "Critical" },
  { key: "warning", label: "Warning" },
  { key: "info", label: "Info" },
];

const FAULT_ACTIONS: Record<string, { probableCause: string; recommendedAction: string }> = {
  "P0101": { probableCause: "Clogged air filter or MAF sensor contamination", recommendedAction: "Inspect air filter and clean MAF sensor with MAF cleaner spray. Verify voltage at MAF signal pin." },
  "P0302": { probableCause: "Faulty spark plug or ignition coil on cylinder 2", recommendedAction: "Replace spark plug cylinder 2. Test ignition coil resistance. Check fuel injector pulse." },
  "P0562": { probableCause: "Alternator output below threshold", recommendedAction: "Test alternator output at idle (min 13.5V). Check serpentine belt tension." },
  "P0480": { probableCause: "Relay contact wear or control signal fault", recommendedAction: "Test cooling fan relay coil resistance. Verify PWM signal at ECU pin." },
  "C0035": { probableCause: "Wheel speed sensor failure or wiring damage", recommendedAction: "Test left front wheel speed sensor resistance (1.2-1.8kΩ). Inspect wiring harness." },
  "P1A00": { probableCause: "Cell imbalance in battery module 3", recommendedAction: "Run battery cell balancing cycle. Check individual cell voltages." },
  "U0100": { probableCause: "CAN bus disruption or ECM power loss", recommendedAction: "Inspect CAN bus wiring for shorts. Verify ECM ground and power." },
  "P0420": { probableCause: "Degraded catalytic converter or oxygen sensor", recommendedAction: "Perform catalytic converter efficiency test. Check O2 sensor readings." },
};

export default function FaultDiagnosticsPage() {
  const [dtcList, setDtcList] = useState<DtcDisplay[]>([]);
  const [selectedDTC, setSelectedDTC] = useState<DtcDisplay | null>(null);
  const [filter, setFilter] = useState<string>("all");
  const { addToast } = useToast();

  const refresh = useCallback(() => {
    const engineLog = dataStore.getDtcLog();
    const injected = faultInjector.getActiveFaults();

    const combined: DtcDisplay[] = [];

    engineLog.forEach((d) => {
      const f = FAULT_ACTIONS[d.code] || { probableCause: "Sensor reading outside expected range", recommendedAction: "Inspect sensor and wiring harness." };
      combined.push({ code: d.code, description: d.description, severity: d.severity, count: d.count, lastSeen: d.lastSeen, firstSeen: d.firstSeen, module: d.module || "diagnostics", ...f });
    });

    injected.forEach((f) => {
      const existing = combined.find((c) => c.code === f.code);
      if (!existing) {
        combined.push({
          code: f.code, description: f.description, severity: f.severity, count: 1, lastSeen: Date.now(), firstSeen: Date.now(),
          module: f.module, probableCause: f.probableCause, recommendedAction: f.recommendedAction,
        });
      }
    });

    setDtcList(combined);
  }, []);

  useEffect(() => {
    refresh();
    const unsub = stream.onEvent((e) => { if (e.type === "dtc" || e.type === "alert") refresh(); });
    return unsub;
  }, [refresh]);

  const filtered = filter === "all" ? dtcList : dtcList.filter((d) => d.severity === filter);

  const handleClear = useCallback((code: string) => {
    dataStore.clearDtc(code);
    faultInjector.deactivateAll();
    setSelectedDTC(null);
    addToast(`DTC ${code} cleared — re-check initiated`, "success");
    refresh();
  }, [addToast, refresh]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-xl font-bold text-text-primary">Fault Diagnostics</h1>
        <p className="text-sm text-text-muted mt-0.5">
          Diagnostic Trouble Codes · {dtcList.filter((d) => d.severity === "critical").length} critical, {dtcList.length} total
        </p>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        {tabs.map((tab, i) => (
          <motion.button
            key={tab.key}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04 }}
            onClick={() => setFilter(tab.key)}
            className={cn(
              "px-4 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer",
              filter === tab.key ? "bg-accent text-white" : "bg-surface text-text-secondary hover:text-text-primary"
            )}
          >
            {tab.label}
            {tab.key !== "all" && (
              <span className="ml-1.5 opacity-60">({dtcList.filter((d) => d.severity === tab.key).length})</span>
            )}
          </motion.button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="lg:col-span-3 space-y-2">
          <AnimatePresence>
            {filtered.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="col-span-full"
              >
                <EmptyState
                  icon={<Activity size={20} />}
                  title="No trouble codes"
                  description={`No ${filter === "all" ? "" : filter} DTCs found. All modules reporting nominal.`}
                />
              </motion.div>
            ) : (
              filtered.map((dtc, i) => {
                const Icon = severityIcons[dtc.severity];
                return (
                  <motion.div
                    key={dtc.code}
                    layout
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 8 }}
                    transition={{ duration: 0.2, delay: i * 0.03 }}
                  >
                    <button
                      onClick={() => setSelectedDTC(selectedDTC?.code === dtc.code ? null : dtc)}
                      className={cn(
                        "w-full text-left bg-bg-secondary rounded-xl border p-4 transition-all duration-150 cursor-pointer",
                        selectedDTC?.code === dtc.code ? "border-accent/40" : "border-border hover:border-border-active/20"
                      )}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <Icon size={16} className={cn(
                            dtc.severity === "critical" ? "text-error" : dtc.severity === "warning" ? "text-warning" : "text-info"
                          )} />
                          <span className="font-mono text-sm font-bold text-text-primary">{dtc.code}</span>
                          <Badge severity={dtc.severity}>{dtc.severity}</Badge>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[10px] font-mono text-text-muted bg-surface px-1.5 py-0.5 rounded">{dtc.module}</span>
                          <span className="text-[10px] text-text-muted">×{dtc.count}</span>
                          {selectedDTC?.code === dtc.code ? <ChevronUp size={14} className="text-text-muted" /> : <ChevronDown size={14} className="text-text-muted" />}
                        </div>
                      </div>
                      <p className="text-xs text-text-secondary mt-1.5">{dtc.description}</p>
                      <p className="text-[10px] text-text-muted mt-1">Last seen {timeAgo(new Date(dtc.lastSeen))}</p>
                    </button>
                  </motion.div>
                );
              })
            )}
          </AnimatePresence>
        </div>

        <div className="lg:col-span-2">
          <AnimatePresence mode="popLayout">
            {selectedDTC ? (
              <motion.div
                key={selectedDTC.code}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.25 }}
              >
                <Card>
                  <div className="flex items-center gap-2 mb-4">
                    <span className="font-mono text-lg font-bold text-text-primary">{selectedDTC.code}</span>
                    <Badge severity={selectedDTC.severity}>{selectedDTC.severity}</Badge>
                  </div>
                  <p className="text-sm text-text-secondary mb-4">{selectedDTC.description}</p>

                  <div className="space-y-4">
                    <div>
                      <h3 className="text-[10px] uppercase tracking-wider text-text-muted font-semibold mb-1">Probable Cause</h3>
                      <p className="text-xs text-text-primary">{selectedDTC.probableCause}</p>
                    </div>
                    <div>
                      <h3 className="text-[10px] uppercase tracking-wider text-text-muted font-semibold mb-1">Recommended Action</h3>
                      <p className="text-xs text-text-primary leading-relaxed">{selectedDTC.recommendedAction}</p>
                    </div>
                    <div>
                      <h3 className="text-[10px] uppercase tracking-wider text-text-muted font-semibold mb-2">Snapshot</h3>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="bg-surface rounded-lg px-3 py-2">
                          <p className="text-[10px] text-text-muted">First Seen</p>
                          <p className="text-xs font-mono font-bold text-text-primary">{new Date(selectedDTC.firstSeen).toLocaleDateString()}</p>
                        </div>
                        <div className="bg-surface rounded-lg px-3 py-2">
                          <p className="text-[10px] text-text-muted">Occurrences</p>
                          <p className="text-xs font-mono font-bold text-text-primary">×{selectedDTC.count}</p>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2 pt-1">
                      <Button size="sm" variant="danger" onClick={() => handleClear(selectedDTC.code)}>Clear DTC</Button>
                      <Button size="sm" variant="secondary">View in Monitor</Button>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <Card className="flex flex-col items-center justify-center py-10 text-center">
                  <AlertTriangle size={24} className="text-text-muted mb-2" />
                  <p className="text-sm text-text-muted">Select a DTC to view diagnostic details</p>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}
