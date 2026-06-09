import type React from "react";
import { cn } from "../../lib/utils";
import type { Severity } from "../../types";

const severityStyles: Record<Severity, string> = {
  critical: "bg-error/15 text-error border-error/30",
  warning: "bg-warning/15 text-warning border-warning/30",
  info: "bg-info/15 text-info border-info/30",
};

export function Badge({ severity, className, children }: { severity: Severity } & React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium border", severityStyles[severity], className)}>
      <span className={cn("w-1.5 h-1.5 rounded-full", severity === "critical" ? "bg-error" : severity === "warning" ? "bg-warning" : "bg-info")} />
      {children}
    </span>
  );
}
