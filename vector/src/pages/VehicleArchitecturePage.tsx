import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card } from "../components/ui/card";
import { mockECUNodes } from "../data/mock-data";
import { cn } from "../lib/utils";
import { Cpu, Activity, X } from "lucide-react";
import type { ECUNode } from "../types";

const protocolColors: Record<string, string> = {
  CAN: "text-signal-can border-signal-can/30 bg-signal-can/10",
  LIN: "text-signal-lin border-signal-lin/30 bg-signal-lin/10",
  "OBD-II": "text-signal-obd border-signal-obd/30 bg-signal-obd/10",
  UART: "text-signal-uart border-signal-uart/30 bg-signal-uart/10",
};

function NodeCard({ node, selected, onClick }: { node: ECUNode; selected: boolean; onClick: () => void }) {
  return (
    <motion.button
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.25 }}
      onClick={onClick}
      className={cn(
        "rounded-xl border p-4 text-left transition-all duration-200 cursor-pointer w-full",
        selected ? "border-accent/40 bg-accent/5 shadow-[0_0_16px_rgba(59,130,246,0.1)]" : "border-border bg-bg-secondary hover:border-border-active/20"
      )}
    >
      <div className="flex items-center gap-2 mb-2">
        <motion.div
          animate={{ opacity: [1, 0.5, 1] }}
          transition={{ repeat: Infinity, duration: 3 }}
        >
          <Cpu size={14} className={cn(node.health >= 80 ? "text-success" : node.health >= 50 ? "text-warning" : "text-error")} />
        </motion.div>
        <span className="text-xs font-medium text-text-primary truncate">{node.name}</span>
      </div>
      <div className="h-1.5 w-full bg-surface rounded-full mb-2 overflow-hidden">
        <motion.div
          className={cn("h-full rounded-full", node.health >= 80 ? "bg-success" : node.health >= 50 ? "bg-warning" : "bg-error")}
          initial={{ width: 0 }}
          animate={{ width: `${node.health}%` }}
          transition={{ duration: 1, ease: "easeOut" }}
        />
      </div>
      <div className="flex items-center gap-1 flex-wrap">
        {node.protocols.map((p) => (
          <span key={p} className={cn("text-[9px] px-1.5 py-0.5 rounded border font-medium", protocolColors[p])}>{p}</span>
        ))}
      </div>
      {node.activeDTCs > 0 && (
        <div className="flex items-center gap-1 mt-2 text-[10px] text-error">
          <span className="w-1.5 h-1.5 rounded-full bg-error animate-pulse-dot" />
          {node.activeDTCs} active DTC{node.activeDTCs > 1 ? "s" : ""}
        </div>
      )}
    </motion.button>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wider text-text-muted font-semibold">{label}</p>
      <p className="text-xs font-mono text-text-primary mt-0.5">{value}</p>
    </div>
  );
}

export default function VehicleArchitecturePage() {
  const [selectedNode, setSelectedNode] = useState<ECUNode | null>(null);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-xl font-bold text-text-primary">Vehicle Architecture</h1>
        <p className="text-sm text-text-muted mt-0.5">{mockECUNodes.length} ECU nodes · {mockECUNodes.reduce((s, n) => s + n.signalCount, 0)} total signals</p>
      </div>

      <Card>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted">ECU Topology</h2>
          <div className="flex items-center gap-2 text-[10px] text-text-muted">
            <span className="w-2 h-2 rounded-full bg-success" /> Healthy
            <span className="w-2 h-2 rounded-full bg-warning" /> Warning
            <span className="w-2 h-2 rounded-full bg-error" /> Critical
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
          {mockECUNodes.map((node) => (
            <NodeCard key={node.id} node={node} selected={selectedNode?.id === node.id} onClick={() => setSelectedNode(selectedNode?.id === node.id ? null : node)} />
          ))}
        </div>
      </Card>

      <Card>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted">Communication Bus</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          {(["CAN", "LIN", "OBD-II", "UART"] as const).map((proto, i) => {
            const nodes = mockECUNodes.filter((n) => n.protocols.includes(proto));
            return (
              <motion.div
                key={proto}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                className={cn("rounded-lg border p-3", proto === "CAN" ? "border-signal-can/20" : proto === "LIN" ? "border-signal-lin/20" : proto === "OBD-II" ? "border-signal-obd/20" : "border-signal-uart/20")}
              >
                <div className={cn("text-xs font-bold font-mono mb-1", protocolColors[proto])}>{proto}</div>
                <p className="text-[10px] text-text-muted">{nodes.length} node{nodes.length !== 1 ? "s" : ""}</p>
                <div className="flex flex-wrap gap-1 mt-2">
                  {nodes.map((n) => (
                    <span key={n.id} className="text-[9px] bg-surface px-1.5 py-0.5 rounded text-text-secondary">
                      {n.name.split(" ").slice(0, 2).join(" ")}
                    </span>
                  ))}
                </div>
              </motion.div>
            );
          })}
        </div>
      </Card>

      <AnimatePresence>
        {selectedNode && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.25 }}
          >
            <Card>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Cpu size={14} className="text-accent" />
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted">Node Detail</h2>
                </div>
                <button onClick={() => setSelectedNode(null)} className="text-text-muted hover:text-text-primary cursor-pointer">
                  <X size={14} />
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <InfoRow label="Module" value={selectedNode.name} />
                <InfoRow label="Firmware" value={selectedNode.firmware} />
                <InfoRow label="Signals" value={`${selectedNode.signalCount} configured`} />
                <InfoRow label="Active DTCs" value={`${selectedNode.activeDTCs}`} />
                <InfoRow label="Health" value={`${selectedNode.health}%`} />
                <InfoRow label="Protocols" value={selectedNode.protocols.join(", ")} />
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
