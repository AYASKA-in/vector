import { useState } from "react";
import { Bell, User, Menu, LogOut } from "lucide-react";
import { cn } from "../../lib/utils";
import type { UserRole } from "../../engine/auth-context";

interface TopBarProps {
  vehicleName: string;
  connected: boolean;
  latency: number;
  alertCount: number;
  userRole?: UserRole;
  onLogout?: () => void;
  onMenuToggle?: () => void;
}

export function TopBar({ vehicleName, connected, latency, alertCount, userRole, onLogout, onMenuToggle }: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const roleLabel = userRole === "fleet_operator" ? "Fleet Operator" : userRole === "driver" ? "Driver" : "Engineer";

  return (
    <header className="h-14 bg-bg-secondary border-b border-border flex items-center justify-between px-3 sm:px-6 shrink-0">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuToggle}
          className="lg:hidden text-text-muted hover:text-text-primary transition-colors cursor-pointer p-1 -ml-1"
        >
          <Menu size={18} />
        </button>
        <span className="text-sm font-medium text-text-primary truncate max-w-[200px] sm:max-w-none">{vehicleName}</span>
        <span className="hidden sm:inline text-[10px] text-text-muted px-2 py-0.5 rounded bg-surface/50">{roleLabel}</span>
        {userRole !== "driver" && <span className="text-xs text-text-muted font-mono hidden sm:inline">12.8.0</span>}
      </div>
      <div className="flex items-center gap-3 sm:gap-4">
        <div className="flex items-center gap-2">
          <span className={cn("w-2 h-2 rounded-full", connected ? "bg-success animate-pulse-dot" : "bg-error")} />
          <span className="text-xs font-mono text-text-secondary hidden sm:inline">
            {connected ? `${latency}ms` : "Disconnected"}
          </span>
        </div>
        {userRole !== "driver" && (
        <button className="relative text-text-muted hover:text-text-primary transition-colors cursor-pointer">
          <Bell size={18} />
          {alertCount > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-error text-[9px] font-bold text-white flex items-center justify-center">
              {alertCount > 9 ? "9+" : alertCount}
            </span>
          )}
        </button>)}
        <div className="relative">
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="w-7 h-7 rounded-full bg-surface flex items-center justify-center text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
          >
            <User size={14} />
          </button>
          {menuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
              <div className="absolute right-0 top-full mt-1 w-40 bg-bg-elevated border border-border rounded-xl shadow-xl z-20 py-1">
                <button
                  onClick={() => { onLogout?.(); setMenuOpen(false); }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs text-text-secondary hover:text-text-primary hover:bg-white/5 transition-colors cursor-pointer"
                >
                  <LogOut size={12} /> Sign Out
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
