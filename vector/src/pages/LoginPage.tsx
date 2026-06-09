import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Button } from "../components/ui/button";
import { useVehicle } from "../engine/vehicle-context";
import { useAuth, type UserRole } from "../engine/auth-context";
import { stream } from "../engine/stream";
import { cn } from "../lib/utils";

const roles: { key: UserRole; label: string; desc: string }[] = [
  { key: "engineer", label: "Service Engineer", desc: "Full system access" },
  { key: "fleet_operator", label: "Fleet Operator", desc: "Fleet-wide overview" },
  { key: "driver", label: "Driver", desc: "Simplified vehicle status" },
];

const DEMO_CREDENTIALS: { label: string; role: UserRole; vehicleId: string; email: string }[] = [
  { label: "Fleet Operator", role: "fleet_operator", vehicleId: "v1", email: "ops@vector.fleet" },
  { label: "Service Engineer", role: "engineer", vehicleId: "v3", email: "tech@vector.fleet" },
  { label: "Driver View", role: "driver", vehicleId: "v5", email: "driver@vector.fleet" },
];

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [vehicleId, setVehicleId] = useState("v1");
  const [role, setRole] = useState<UserRole>("engineer");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { setCurrentVehicle, availableVehicles } = useVehicle();
  const { login } = useAuth();

  const doLogin = useCallback((targetRole: UserRole, targetVehicleId: string, targetEmail: string) => {
    setLoading(true);
    const vehicle = availableVehicles.find((v) => v.id === targetVehicleId) || availableVehicles[0];
    setCurrentVehicle(vehicle);
    stream.setVehicleName(vehicle.name);
    login(targetEmail, targetRole);
    setTimeout(() => {
      setLoading(false);
      navigate(targetRole === "driver" ? "/driver" : "/dashboard");
    }, 800);
  }, [availableVehicles, setCurrentVehicle, login, navigate]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    doLogin(role, vehicleId, email);
  };

  return (
    <div className="min-h-screen bg-bg-primary flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="w-full max-w-sm"
      >
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.15, duration: 0.3 }}
            className="w-14 h-14 rounded-2xl bg-accent flex items-center justify-center mx-auto mb-4"
          >
            <span className="text-white font-bold text-2xl font-mono">V</span>
          </motion.div>
          <h1 className="text-2xl font-bold text-text-primary">VECTOR</h1>
          <p className="text-sm text-text-muted mt-1">ECU Intelligence Platform</p>
        </div>

        <div className="grid grid-cols-3 gap-2 mb-4">
          {DEMO_CREDENTIALS.map((d) => (
            <button
              key={d.role}
              onClick={() => doLogin(d.role, d.vehicleId, d.email)}
              disabled={loading}
              className="px-2 py-2.5 rounded-xl text-xs border border-accent/30 bg-accent/5 text-accent hover:bg-accent/10 transition-all cursor-pointer text-center font-medium disabled:opacity-50"
            >
              <div className="text-[10px] opacity-70 mb-0.5">Demo</div>
              <div>{d.label}</div>
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="bg-bg-secondary rounded-xl border border-border p-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5 uppercase tracking-wider">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="engineer@fleet.com"
              className="w-full bg-surface border border-border rounded-lg px-3 py-2.5 text-sm text-text-primary placeholder:text-text-muted outline-none focus:border-accent transition-colors"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5 uppercase tracking-wider">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-surface border border-border rounded-lg px-3 py-2.5 text-sm text-text-primary placeholder:text-text-muted outline-none focus:border-accent transition-colors"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5 uppercase tracking-wider">Vehicle</label>
            <select
              value={vehicleId}
              onChange={(e) => setVehicleId(e.target.value)}
              className="w-full bg-surface border border-border rounded-lg px-3 py-2.5 text-sm text-text-primary outline-none focus:border-accent transition-colors"
            >
              {availableVehicles.map((v) => (
                <option key={v.id} value={v.id}>{v.year} {v.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5 uppercase tracking-wider">Role</label>
            <div className="grid grid-cols-3 gap-2">
              {roles.map((r) => (
                <button
                  key={r.key}
                  type="button"
                  onClick={() => setRole(r.key)}
                  className={cn(
                    "px-2 py-2 rounded-lg text-xs border transition-all cursor-pointer text-left",
                    role === r.key
                      ? "border-accent bg-accent/10 text-accent"
                      : "border-border bg-surface text-text-secondary hover:text-text-primary"
                  )}
                >
                  <div className="font-medium">{r.label}</div>
                  <div className="text-[9px] opacity-70 mt-0.5">{r.desc}</div>
                </button>
              ))}
            </div>
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? (
              <span className="flex items-center gap-2">
                <motion.span
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                  className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full block"
                />
                Establishing Link...
              </span>
            ) : (
              "Connect"
            )}
          </Button>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="text-xs text-text-muted text-center"
          >
            Fleet Gateway · v12.8.0 · CAN · LIN · OBD-II · UART
          </motion.p>
        </form>
      </motion.div>
    </div>
  );
}
