import { useState, useEffect, useRef } from "react";
import { Card } from "../ui/card";
import { cn } from "../../lib/utils";
import type { ProtocolFrame } from "../../engine/protocol-frames";
import { stream } from "../../engine/stream";

const PROTO_COLORS: Record<string, string> = {
  CAN: "text-signal-can border-signal-can/30",
  LIN: "text-signal-lin border-signal-lin/30",
  "OBD-II": "text-signal-obd border-signal-obd/30",
  UART: "text-signal-uart border-signal-uart/30",
};

const PROTO_BG: Record<string, string> = {
  CAN: "bg-signal-can/10",
  LIN: "bg-signal-lin/10",
  "OBD-II": "bg-signal-obd/10",
  UART: "bg-signal-uart/10",
};

export function ProtocolFrameViewer({ maxFrames = 50 }: { maxFrames?: number }) {
  const [frames, setFrames] = useState<ProtocolFrame[]>([]);
  const [filter, setFilter] = useState<string>("all");
  const [paused, setPaused] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  useEffect(() => {
    const unsub = stream.onEvent((event) => {
      if (event.type !== "frame") return;
      if (pausedRef.current) return;
      setFrames((prev) => {
        const next = [event.data as ProtocolFrame, ...prev];
        return next.slice(0, maxFrames);
      });
    });
    return unsub;
  }, [maxFrames]);

  useEffect(() => {
    if (listRef.current && !paused) {
      listRef.current.scrollTop = 0;
    }
  }, [frames, paused]);

  const displayed = filter === "all" ? frames : frames.filter((f) => f.protocol === filter);

  return (
    <Card>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted">Protocol Frames</h2>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setPaused(!paused)}
            className={cn("text-[10px] px-2 py-1 rounded cursor-pointer", paused ? "bg-warning/10 text-warning" : "bg-success/10 text-success")}
          >
            {paused ? "PAUSED" : "LIVE"}
          </button>
          <button
            onClick={() => setFrames([])}
            className="text-[10px] px-2 py-1 bg-surface rounded text-text-muted hover:text-text-primary cursor-pointer"
          >
            CLEAR
          </button>
        </div>
      </div>
      <div className="flex gap-1 mb-2 flex-wrap">
        {(["all", "CAN", "LIN", "OBD-II", "UART"] as const).map((p) => (
          <button
            key={p}
            onClick={() => setFilter(p)}
            className={cn(
              "text-[9px] px-2 py-0.5 rounded font-mono cursor-pointer transition-colors",
              filter === p ? (p === "all" ? "bg-accent text-white" : `${PROTO_BG[p]} ${PROTO_COLORS[p]}`) : "bg-surface text-text-muted hover:text-text-primary"
            )}
          >
            {p === "all" ? "ALL" : p}
          </button>
        ))}
      </div>
      <div ref={listRef} className="space-y-0.5 max-h-64 overflow-y-auto overscroll-contain">
        {displayed.length === 0 ? (
          <p className="text-[10px] text-text-muted text-center py-4">No frames captured</p>
        ) : (
          displayed.map((f, i) => (
            <div
              key={`${f.raw}-${i}`}
              className={cn(
                "flex items-center gap-2 px-2 py-1 rounded font-mono text-[10px]",
                i === 0 ? "bg-accent/5" : ""
              )}
            >
              <span className={cn("font-bold w-10 shrink-0", PROTO_COLORS[f.protocol])}>{f.protocol}</span>
              <span className="text-text-secondary truncate flex-1">{f.raw}</span>
              <span className="text-text-muted shrink-0">{new Date((f.frame as any).timestamp).toLocaleTimeString()}</span>
            </div>
          ))
        )}
      </div>
      <p className="text-[9px] text-text-muted mt-2">{displayed.length} frames · {paused ? "paused" : "streaming"}</p>
    </Card>
  );
}
