import type React from "react";
import { cn } from "../../lib/utils";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
};

export function Button({ className, variant = "primary", size = "md", children, ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-all duration-150 cursor-pointer",
        size === "sm" && "px-3 py-1.5 text-xs",
        size === "md" && "px-5 py-2.5 text-sm",
        size === "lg" && "px-6 py-3 text-base",
        variant === "primary" && "bg-accent text-white hover:bg-accent-hover active:bg-blue-700",
        variant === "secondary" && "bg-transparent border border-border text-text-primary hover:border-accent",
        variant === "ghost" && "bg-transparent text-text-secondary hover:bg-white/5",
        variant === "danger" && "bg-error text-white hover:bg-red-600",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
