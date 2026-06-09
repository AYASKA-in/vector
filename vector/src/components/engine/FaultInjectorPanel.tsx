import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card } from "../ui/card";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { useToast } from "../ui/toast";
import { faultInjector, type InjectableFault } from "../../engine/fault-injector";
import { cn } from "../../lib/utils";
import { AlertTriangle, Power, PowerOff } from "lucide-react";

export function FaultInjectorPanel() {
  const [faults, setFaults] = useState<InjectableFault[]>(faultInjector.getFaults());
  const [expanded, setExpanded] = useState(false);
  const { addToast } = useToast();

  useEffect(() => {
    faultInjector.onChange((updated) => setFaults([...updated]));
  }, []);

  const toggle = (id: string) => {
    const fault = faultInjector.toggleFault(id);
    addToast(
      fault.active
        ? `Fault ${fault.code} injected — signals affected`
        : `Fault ${fault.code} cleared`,
      fault.active ? "warning" : "success"
    );
  };

  const deactivateAll = () => {
    faultInjector.deactivateAll();
    addToast("All injected faults cleared", "success");
  };

  const activeCount = faults.filter((f) => f.active).length;

  return (
    <Card>
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <AlertTriangle size={14} className={cn(activeCount > 0 ? "text-error" : "text-text-muted")} />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
            Fault Injection {activeCount > 0 && <span className="text-error normal-case">({activeCount} active)</span>}
          </h2>
        </div>
        <span className="text-[10px] text-text-muted">{expanded ? "HIDE" : "SHOW"}</span>
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="space-y-2 mt-3">
              {faults.map((fault) => (
                <div
                  key={fault.id}
                  className={cn(
                    "flex items-center justify-between p-2 rounded-lg transition-colors",
                    fault.active ? "bg-error/10 border border-error/20" : "bg-surface"
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[11px] font-bold text-text-primary">{fault.code}</span>
                      <Badge severity={fault.severity}>{fault.severity}</Badge>
                    </div>
                    <p className="text-[10px] text-text-secondary truncate mt-0.5">{fault.description}</p>
                  </div>
                  <button
                    onClick={() => toggle(fault.id)}
                    className={cn(
                      "ml-2 p-1.5 rounded-lg transition-colors cursor-pointer",
                      fault.active ? "bg-error text-white hover:bg-red-600" : "bg-surface text-text-muted hover:text-text-primary"
                    )}
                    title={fault.active ? "Deactivate fault" : "Activate fault"}
                  >
                    {fault.active ? <PowerOff size={12} /> : <Power size={12} />}
                  </button>
                </div>
              ))}
            </div>
            {activeCount > 0 && (
              <Button size="sm" variant="ghost" onClick={deactivateAll} className="mt-2 w-full">
                Clear All Faults
              </Button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}
