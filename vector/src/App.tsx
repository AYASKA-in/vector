import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { lazy, Suspense } from "react";
import { AnimatePresence } from "framer-motion";
import { AppLayout } from "./components/layout/AppLayout";
import { ToastProvider } from "./components/ui/toast";
import { PageSkeleton } from "./components/ui/states";
import { ErrorBoundary } from "./components/ui/ErrorBoundary";
import { VehicleProvider } from "./engine/vehicle-context";
import { AuthProvider } from "./engine/auth-context";

const LoginPage = lazy(() => import("./pages/LoginPage"));
const DashboardPage = lazy(() => import("./pages/DashboardPage"));
const ECUMonitorPage = lazy(() => import("./pages/ECUMonitorPage"));
const FaultDiagnosticsPage = lazy(() => import("./pages/FaultDiagnosticsPage"));
const PredictivePage = lazy(() => import("./pages/PredictivePage"));
const VehicleArchitecturePage = lazy(() => import("./pages/VehicleArchitecturePage"));
const AlertsPage = lazy(() => import("./pages/AlertsPage"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));
const DriverDashboard = lazy(() => import("./pages/DriverDashboard"));
const AboutPage = lazy(() => import("./pages/AboutPage"));

function RouteWrapper({ children }: { children: React.ReactNode }) {
  return (
    <ErrorBoundary>
      <Suspense fallback={<div className="p-6"><PageSkeleton /></div>}>
        {children}
      </Suspense>
    </ErrorBoundary>
  );
}

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<RouteWrapper><LoginPage /></RouteWrapper>} />
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<RouteWrapper><DashboardPage /></RouteWrapper>} />
          <Route path="/driver" element={<RouteWrapper><DriverDashboard /></RouteWrapper>} />
          <Route path="/ecu-monitor" element={<RouteWrapper><ECUMonitorPage /></RouteWrapper>} />
          <Route path="/faults" element={<RouteWrapper><FaultDiagnosticsPage /></RouteWrapper>} />
          <Route path="/predictive" element={<RouteWrapper><PredictivePage /></RouteWrapper>} />
          <Route path="/architecture" element={<RouteWrapper><VehicleArchitecturePage /></RouteWrapper>} />
          <Route path="/alerts" element={<RouteWrapper><AlertsPage /></RouteWrapper>} />
          <Route path="/settings" element={<RouteWrapper><SettingsPage /></RouteWrapper>} />
          <Route path="/about" element={<RouteWrapper><AboutPage /></RouteWrapper>} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <VehicleProvider>
            <AnimatedRoutes />
          </VehicleProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
