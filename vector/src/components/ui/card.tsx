import type React from "react";
import { cn } from "../../lib/utils";

export function Card({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("bg-bg-secondary rounded-xl border border-border p-5", className)} {...props}>
      {children}
    </div>
  );
}

export function CardHover({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "bg-bg-secondary rounded-xl border border-border p-5 transition-all duration-200",
        "hover:border-border-active/30 hover:shadow-[0_0_20px_rgba(59,130,246,0.08)]",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
