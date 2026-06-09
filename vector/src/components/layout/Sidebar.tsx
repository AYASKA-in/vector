import { NavLink } from "react-router-dom";
import { cn } from "../../lib/utils";
import { useAuth } from "../../engine/auth-context";
import { Gauge, ActivitySquare, AlertTriangle, BrainCircuit, Network, Bell, Settings, X, HelpCircle, Info } from "lucide-react";

interface NavItem {
  to: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  label: string;
  roles: ("driver" | "engineer" | "fleet_operator")[];
}

const navItems: NavItem[] = [
  { to: "/driver", icon: Gauge, label: "Drive", roles: ["driver"] },
  { to: "/dashboard", icon: Gauge, label: "Dashboard", roles: ["engineer", "fleet_operator"] },
  { to: "/ecu-monitor", icon: ActivitySquare, label: "ECU Monitor", roles: ["engineer"] },
  { to: "/faults", icon: AlertTriangle, label: "Fault Diagnostics", roles: ["engineer", "fleet_operator"] },
  { to: "/predictive", icon: BrainCircuit, label: "Predictive", roles: ["engineer", "fleet_operator"] },
  { to: "/architecture", icon: Network, label: "Architecture", roles: ["engineer"] },
  { to: "/alerts", icon: Bell, label: "Alerts", roles: ["engineer", "fleet_operator"] },
  { to: "/settings", icon: Settings, label: "Settings", roles: ["engineer", "fleet_operator"] },
  { to: "/about", icon: Info, label: "About", roles: ["engineer", "fleet_operator"] },
];

export function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const { user } = useAuth();
  const role = user?.role || "engineer";
  const visibleItems = navItems.filter((item) => item.roles.includes(role));

  return (
    <aside
      className={cn(
        "h-screen bg-bg-primary border-r border-border flex flex-col transition-all duration-300 z-30 shrink-0",
        collapsed ? "w-16" : "w-60",
        "max-lg:fixed max-lg:inset-y-0 max-lg:left-0 max-lg:z-50",
        collapsed ? "max-lg:-translate-x-full" : "max-lg:translate-x-0"
      )}
    >
      {!collapsed && (
        <div
          className="max-lg:fixed max-lg:inset-0 max-lg:bg-black/50 max-lg:-z-10"
          onClick={onToggle}
        />
      )}
      <div className="flex items-center gap-3 h-14 px-4 border-b border-border shrink-0 relative z-10 bg-bg-primary">
        <div className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center shrink-0">
          <span className="text-white font-bold text-sm font-mono">V</span>
        </div>
        {!collapsed && <span className="font-semibold text-sm tracking-wider font-mono">VECTOR</span>}
      </div>
      <nav className="flex-1 py-3 space-y-1 px-2 overflow-y-auto relative z-10 bg-bg-primary">
        {visibleItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onToggle}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-150",
                "hover:bg-white/[0.03] group",
                isActive
                  ? "text-accent bg-accent/5 border-l-[3px] border-accent rounded-l-none"
                  : "text-text-muted border-l-[3px] border-transparent rounded-l-none"
              )
            }
          >
            <item.icon size={18} className="shrink-0" />
            {!collapsed && <span>{item.label}</span>}
          </NavLink>
        ))}
      </nav>
      <div className={cn("px-4 py-3 border-t border-border relative z-10 bg-bg-primary", collapsed && "px-2")}>
        <div className="flex items-center gap-2 text-[10px] text-text-muted">
          <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse-dot" />
          {!collapsed && <span>CAN · LIN · OBD-II · UART</span>}
        </div>
        {!collapsed && user && (
          <div className="mt-2 text-[10px] text-text-muted">
            <span className="capitalize">{user.role.replace("_", " ")}</span> · {user.name}
          </div>
        )}
      </div>
      <button
        onClick={onToggle}
        className="flex items-center justify-center h-9 mx-2 mb-3 rounded-lg text-text-muted hover:text-text-primary hover:bg-white/5 transition-colors cursor-pointer relative z-10 bg-bg-primary"
      >
        <X size={14} className={cn("transition-transform duration-300", collapsed && "rotate-45")} />
      </button>
    </aside>
  );
}
