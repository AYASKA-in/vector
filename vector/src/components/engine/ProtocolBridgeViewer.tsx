import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card } from "../ui/card";
import { Button } from "../ui/button";
import { protocolBridge, type ProtocolSignalSource } from "../../engine/protocol-bridge";
import { cn } from "../../lib/utils";
import { Activity, RefreshCw, Wifi, WifiOff } from "lucide-react";
import type { FrameProtocol } from "../../engine/protocol-frames";

const PROTOCOL_BADGE: Record<FrameProtocol, { label: string; color: string }> = {
  CAN: { label: "CAN", color: "text-signal-can border-signal-can/30 bg-signal-can/10" },
  LIN: { label: "LIN", color: "text-signal-lin border-signal-lin/30 bg-signal-lin/10" },
  "OBD-II": { label: "OBD-II", color: "text-signal-obd border-signal-obd/30 bg-signal-obd/10" },
  UART: { label: "UART", color: "text-signal-uart border-signal-uart/30 bg-signal-uart/10" },
};

export function ProtocolBridgeViewer() {
  const [sources, setSources] = useState<ProtocolSignalSource[]>([]);
  const [protocolHealth, setProtocolHealth] = useState(protocolBridge.getProtocolHealth());
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    protocolBridge.init();
    protocolBridge.onChange((updated) => setSources([...updated]));
    const interval = setInterval(() => {
      setProtocolHealth(protocolBridge.getProtocolHealth());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const degrade = (protocol: FrameProtocol) => {
    protocolBridge.degradeProtocol(protocol);
    setProtocolHealth(protocolBridge.getProtocolHealth());
  };

  const restore = (protocol: FrameProtocol) => {
    protocolBridge.restoreProtocol(protocol);
    setProtocolHealth(protocolBridge.getProtocolHealth());
  };

  const protocols: FrameProtocol[] = ["CAN", "LIN", "OBD-II", "UART"];
  const topSources = sources.slice(0, 5);

  return (
    <Card>
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <Activity size={14} className="text-accent" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
            Protocol Bridge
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
            <div className="flex gap-1 mt-3 mb-3 flex-wrap">
              {protocols.map((p) => {
                const healthy = protocolHealth[p];
                const badge = PROTOCOL_BADGE[p];
                return (
                  <button
                    key={p}
                    onClick={() => healthy ? degrade(p) : restore(p)}
                    className={cn(
                      "flex items-center gap-1 px-2 py-1 rounded text-[9px] font-mono border cursor-pointer transition-all",
                      healthy ? badge.color : "border-text-muted/20 text-text-muted bg-surface"
                    )}
                    title={healthy ? `Click to degrade ${p}` : `Click to restore ${p}`}
                  >
                    {healthy ? <Wifi size={9} /> : <WifiOff size={9} />}
                    {badge.label}
                  </button>
                );
              })}
            </div>

            {topSources.length === 0 ? (
              <p className="text-[10px] text-text-muted text-center py-3">Waiting for signal data...</p>
            ) : (
              <div className="space-y-1.5">
                {topSources.map((source) => {
                  const badge = PROTOCOL_BADGE[source.currentProtocol];
                  return (
                    <motion.div
                      key={source.signalName}
                      layout
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="flex items-center justify-between bg-surface rounded-lg px-3 py-2"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-medium text-text-primary truncate">{source.signalName}</p>
                        <p className="text-[9px] font-mono text-text-muted truncate">{source.id}</p>
                      </div>
                      <AnimatePresence mode="popLayout">
                        <motion.span
                          key={source.currentProtocol}
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.8 }}
                          transition={{ duration: 0.15 }}
                          className={cn("text-[9px] px-1.5 py-0.5 rounded border font-mono font-bold", badge.color)}
                        >
                          {badge.label}
                        </motion.span>
                      </AnimatePresence>
                    </motion.div>
                  );
                })}
              </div>
            )}

            <p className="text-[9px] text-text-muted mt-2">
              {sources.length} signals · Click protocol to simulate failure
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}
