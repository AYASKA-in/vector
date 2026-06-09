import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import type { Vehicle } from "../types";
import { mockVehicles } from "../data/mock-data";

interface VehicleContextType {
  currentVehicle: Vehicle;
  setCurrentVehicle: (vehicle: Vehicle) => void;
  availableVehicles: Vehicle[];
}

const VehicleContext = createContext<VehicleContextType | null>(null);

async function ensureStream() {
  const { stream } = await import("./stream");
  return stream;
}

export function VehicleProvider({ children }: { children: ReactNode }) {
  const [currentVehicle, setCurrentVehicleState] = useState<Vehicle>(mockVehicles[0]);
  const setCurrentVehicle = useCallback((vehicle: Vehicle) => {
    setCurrentVehicleState(vehicle);
    ensureStream().then((s) => s.setVehicleId(vehicle.id));
  }, []);

  return (
    <VehicleContext.Provider value={{ currentVehicle, setCurrentVehicle, availableVehicles: mockVehicles }}>
      {children}
    </VehicleContext.Provider>
  );
}

export function useVehicle(): VehicleContextType {
  const ctx = useContext(VehicleContext);
  if (!ctx) throw new Error("useVehicle must be used within VehicleProvider");
  return ctx;
}
