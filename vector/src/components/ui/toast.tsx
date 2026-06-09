import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, AlertTriangle, CheckCircle, Info, XCircle } from "lucide-react";
import type { Severity } from "../../types";
import { cn } from "../../lib/utils";

interface Toast {
  id: string;
  message: string;
  severity: Severity | "success";
}

interface ToastContextType {
  addToast: (message: string, severity: Severity | "success") => void;
}

const ToastContext = createContext<ToastContextType | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}

const icons: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  critical: XCircle,
  warning: AlertTriangle,
  info: Info,
  success: CheckCircle,
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = useCallback((message: string, severity: Severity | "success") => {
    const id = `toast-${Date.now()}`;
    setToasts((prev) => [...prev, { id, message, severity }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const remove = (id: string) => setToasts((prev) => prev.filter((t) => t.id !== id));

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <div className="fixed bottom-6 right-6 z-50 space-y-2 max-w-sm">
        <AnimatePresence>
          {toasts.map((toast) => {
            const Icon = icons[toast.severity];
            return (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, x: 80, scale: 0.95 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 80, scale: 0.95 }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                className={cn(
                  "flex items-start gap-3 p-4 rounded-xl border shadow-lg backdrop-blur-sm",
                  toast.severity === "critical" ? "bg-error/10 border-error/30" :
                  toast.severity === "warning" ? "bg-warning/10 border-warning/30" :
                  toast.severity === "success" ? "bg-success/10 border-success/30" :
                  "bg-info/10 border-info/30"
                )}
              >
                <Icon size={16} className={cn(
                  toast.severity === "critical" ? "text-error" :
                  toast.severity === "warning" ? "text-warning" :
                  toast.severity === "success" ? "text-success" : "text-info"
                )} />
                <p className="text-xs text-text-primary flex-1">{toast.message}</p>
                <button onClick={() => remove(toast.id)} className="text-text-muted hover:text-text-primary cursor-pointer">
                  <X size={12} />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
