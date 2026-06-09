import { useState, useEffect, useRef } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { useVehicle } from "../../engine/vehicle-context";
import { useAuth } from "../../engine/auth-context";
import { dataStore } from "../../engine/datastore";
import { stream } from "../../engine/stream";

const pageVariants = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.3, ease: "easeOut" as const } },
  exit: { opacity: 0, y: -8, transition: { duration: 0.2, ease: "easeIn" as const } },
};

export function AppLayout() {
  const [collapsed, setCollapsed] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();
  const { currentVehicle } = useVehicle();
  const { user, logout } = useAuth();
  const [alertCount, setAlertCount] = useState(dataStore.getAlerts().filter((a) => !a.acknowledged).length);
  const [connected, setConnected] = useState(false);
  const [latency, setLatency] = useState(0);
  const pingRef = useRef<number>(0);

  useEffect(() => {
    setCollapsed(user?.role === "driver");
  }, [location.pathname, user?.role]);

  useEffect(() => {
    const unsub = stream.onEvent((event) => {
      if (event.type === "alert" || event.type === "dtc") {
        setAlertCount(dataStore.getAlerts().filter((a) => !a.acknowledged).length);
      }
      if (event.type === "signal" && event.data?._wsState) {
        setConnected(event.data._wsState === "connected");
        setLatency(0);
      }
    });
    const pingInterval = setInterval(() => {
      setConnected(stream.isWsConnected);
      setLatency(pingRef.current);
      pingRef.current = Math.min(pingRef.current + 1, 99);
    }, 1000);
    return () => { unsub(); clearInterval(pingInterval); };
  }, []);

  return (
    <div className="flex h-screen overflow-hidden bg-bg-primary">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          vehicleName={`${currentVehicle.name} · ${currentVehicle.vin}`}
          connected={connected}
          latency={latency}
          alertCount={alertCount}
          userRole={user?.role}
          onLogout={() => { logout(); navigate("/"); }}
          onMenuToggle={() => setCollapsed((c) => !c)}
        />
        <main className="flex-1 overflow-auto p-3 sm:p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
