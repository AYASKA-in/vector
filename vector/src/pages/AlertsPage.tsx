import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { useToast } from "../components/ui/toast";
import { EmptyState } from "../components/ui/states";
import { stream } from "../engine/stream";
import { dataStore } from "../engine/datastore";
import { cn, timeAgo } from "../lib/utils";
import { Bell, CheckCheck, AlertTriangle, XCircle, Info } from "lucide-react";
import type { Severity } from "../types";

interface LiveAlert {
  id: string;
  timestamp: number;
  vehicle: string;
  module: string;
  code: string;
  description: string;
  severity: Severity;
  acknowledged: boolean;
}

const severityIcons = { critical: XCircle, warning: AlertTriangle, info: Info };
const tabs: { key: Severity | "all"; label: string }[] = [
  { key: "all", label: "All" },
  { key: "critical", label: "Critical" },
  { key: "warning", label: "Warning" },
  { key: "info", label: "Info" },
];

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<LiveAlert[]>(() => {
    const persisted = dataStore.getAlerts();
    return persisted.map((a: any) => ({
      id: a.id,
      timestamp: a.timestamp,
      vehicle: a.vehicle,
      module: a.module,
      code: a.code,
      description: a.description,
      severity: a.severity as Severity,
      acknowledged: a.acknowledged || false,
    }));
  });
  const [selectedAlert, setSelectedAlert] = useState<LiveAlert | null>(null);
  const [filter, setFilter] = useState<Severity | "all">("all");
  const { addToast } = useToast();

  useEffect(() => {
    const unsub = stream.onEvent((event) => {
      if (event.type === "alert") {
        const a = event.data as any;
        setAlerts((prev) => [
          { id: `alert-${Date.now()}`, timestamp: Date.now(), vehicle: a.vehicle || stream.getVehicleName(), module: a.module, code: a.code, description: a.description, severity: a.severity, acknowledged: false },
          ...prev,
        ]);
      }
    });
    return unsub;
  }, []);

  const filtered = filter === "all" ? alerts : alerts.filter((a) => a.severity === filter);

  const acknowledge = useCallback((id: string) => {
    dataStore.acknowledgeAlert(id);
    setAlerts((prev) => prev.map((a) => a.id === id ? { ...a, acknowledged: true } : a));
    addToast("Alert acknowledged", "success");
  }, [addToast]);

  const acknowledgeAll = useCallback(() => {
    alerts.forEach((a) => dataStore.acknowledgeAlert(a.id));
    setAlerts((prev) => prev.map((a) => ({ ...a, acknowledged: true })));
    addToast("All alerts acknowledged", "success");
  }, [alerts, addToast]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-text-primary">Alerts Center</h1>
          <p className="text-sm text-text-muted mt-0.5">
            {alerts.filter((a) => !a.acknowledged).length} unacknowledged · {alerts.length} total
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" onClick={acknowledgeAll}>
            <CheckCheck size={14} /> Acknowledge All
          </Button>
        </div>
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
          </motion.button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="lg:col-span-3 space-y-2">
          <AnimatePresence>
            {filtered.length === 0 ? (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <EmptyState icon={<Bell size={20} />} title="No alerts" description={`No ${filter === "all" ? "" : filter} alerts at this time.`} />
              </motion.div>
            ) : (
              filtered.map((alert, i) => {
                const Icon = severityIcons[alert.severity];
                return (
                  <motion.div
                    key={alert.id}
                    layout
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 12 }}
                    transition={{ duration: 0.2, delay: i * 0.03 }}
                  >
                    <button
                      onClick={() => setSelectedAlert(selectedAlert?.id === alert.id ? null : alert)}
                      className={cn(
                        "w-full text-left bg-bg-secondary rounded-xl border p-4 transition-all duration-150 cursor-pointer",
                        "hover:border-border-active/20",
                        selectedAlert?.id === alert.id ? "border-accent/40" : "border-border",
                        alert.severity === "critical" && !alert.acknowledged && "border-l-[3px] border-l-error"
                      )}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <Icon size={16} className={cn(
                            alert.severity === "critical" ? "text-error" : alert.severity === "warning" ? "text-warning" : "text-info"
                          )} />
                          <span className="text-xs font-medium text-text-primary truncate">{alert.description}</span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Badge severity={alert.severity}>{alert.code}</Badge>
                          {alert.acknowledged && <CheckCheck size={12} className="text-text-muted" />}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 mt-1.5 text-[10px] text-text-muted">
                        <span>{alert.vehicle}</span>
                        <span className="font-mono">{alert.module}</span>
                        <span>{timeAgo(alert.timestamp)}</span>
                      </div>
                    </button>
                  </motion.div>
                );
              })
            )}
          </AnimatePresence>
        </div>

        <div className="lg:col-span-2">
          <AnimatePresence mode="popLayout">
            {selectedAlert ? (
              <motion.div key={selectedAlert.id} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} transition={{ duration: 0.25 }}>
                <Card>
                  <div className="flex items-center gap-2 mb-3">
                    <Badge severity={selectedAlert.severity}>{selectedAlert.severity}</Badge>
                    <span className="text-xs font-mono text-text-muted">{selectedAlert.code}</span>
                  </div>
                  <p className="text-sm text-text-primary mb-4">{selectedAlert.description}</p>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between py-1">
                      <span className="text-text-muted">Vehicle</span>
                      <span className="text-text-secondary">{selectedAlert.vehicle}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-text-muted">Module</span>
                      <span className="text-text-secondary font-mono">{selectedAlert.module}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-text-muted">Time</span>
                      <span className="text-text-secondary font-mono">{new Date(selectedAlert.timestamp).toLocaleTimeString()}</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-text-muted">Acknowledged</span>
                      <span className={selectedAlert.acknowledged ? "text-success" : "text-warning"}>{selectedAlert.acknowledged ? "Yes" : "No"}</span>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-4">
                    {!selectedAlert.acknowledged && (
                      <Button size="sm" onClick={() => acknowledge(selectedAlert.id)}>
                        <CheckCheck size={12} /> Acknowledge
                      </Button>
                    )}
                    <Button size="sm" variant="secondary">View in Diagnostics</Button>
                  </div>
                </Card>
              </motion.div>
            ) : (
              <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <Card className="flex flex-col items-center justify-center py-10 text-center">
                  <Bell size={24} className="text-text-muted mb-2" />
                  <p className="text-sm text-text-muted">Select an alert for details</p>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}
