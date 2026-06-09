import { useState, useCallback, useEffect } from "react";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { useToast } from "../components/ui/toast";
import { dataStore } from "../engine/datastore";
import { faultInjector } from "../engine/fault-injector";
import { protocolConfig } from "../engine/protocol-config";
import { stream } from "../engine/stream";
import { cn } from "../lib/utils";
import { Save, RefreshCw, Trash2, HardDrive, Wifi, WifiOff } from "lucide-react";
import type { ProtocolConfig } from "../engine/protocol-config";

const protocols: (keyof ProtocolConfig)[] = ["CAN", "LIN", "OBD-II", "UART"];

export default function SettingsPage() {
  const [storageInfo, setStorageInfo] = useState(dataStore.getStorageInfo());
  const [config, setConfig] = useState<ProtocolConfig>(protocolConfig.getConfig());
  const [cloudUrl, setCloudUrl] = useState("");
  const { addToast } = useToast();

  const handleClearData = useCallback(() => {
    dataStore.clearAll();
    faultInjector.deactivateAll();
    setStorageInfo({ totalItems: 0, totalBytes: 0 });
    addToast("All stored data cleared — fresh state", "success");
  }, [addToast]);

  const updateProtocol = <P extends keyof ProtocolConfig>(proto: P, update: Partial<ProtocolConfig[P]>) => {
    const next = { ...config, [proto]: { ...config[proto], ...update } };
    setConfig(next);
    protocolConfig.updateProtocol(proto, update);
  };

  const handleSave = () => {
    protocolConfig.updateConfig(config);
    addToast("Protocol configuration saved", "success");
  };

  const handleReset = () => {
    protocolConfig.reset();
    setConfig(protocolConfig.getConfig());
    addToast("Protocol configuration reset to defaults", "info");
  };

  const canModes: ProtocolConfig["CAN"]["mode"][] = ["CAN 2.0B (Extended)", "CAN 2.0A (Standard)", "CAN FD"];
  const canBauds: ProtocolConfig["CAN"]["baudRate"][] = ["500 kbit/s", "250 kbit/s", "125 kbit/s"];
  const linSchedules: ProtocolConfig["LIN"]["schedule"][] = ["20 ms frame", "10 ms frame", "5 ms frame"];
  const linChecksums: ProtocolConfig["LIN"]["checksum"][] = ["Classic", "Enhanced"];
  const obdModes: ProtocolConfig["OBD-II"]["mode"][] = ["Mode 01 (Current Data)", "Mode 02 (Freeze Frame)", "Mode 09 (Vehicle Info)"];
  const obdProtocols: ProtocolConfig["OBD-II"]["protocol"][] = ["ISO 15765-4 (CAN)", "ISO 9141-2", "ISO 14230 (KWP)"];
  const uartBauds: ProtocolConfig["UART"]["baudRate"][] = ["115200", "57600", "9600"];
  const uartParities: ProtocolConfig["UART"]["parity"][] = ["None", "Even", "Odd"];

  const statusMap: Record<keyof ProtocolConfig, { status: string; latency: number; busLoad: number }> = {
    CAN: { status: "online", latency: 2, busLoad: 42 },
    LIN: { status: "online", latency: 8, busLoad: 18 },
    "OBD-II": { status: "online", latency: 14, busLoad: 6 },
    UART: { status: "online", latency: 87, busLoad: 3 },
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div>
        <h1 className="text-xl font-bold text-text-primary">Settings</h1>
        <p className="text-sm text-text-muted mt-0.5">Protocol configuration and system preferences</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <nav className="space-y-1 lg:col-span-1">
          {["Protocol Configuration", "Data Management", "Vehicle Profiles", "Cloud Sync", "User Management", "Display", "Data Export"].map((item) => (
            <button
              key={item}
              className={cn(
                "w-full text-left px-3 py-2 rounded-lg text-xs transition-colors cursor-pointer",
                item === "Protocol Configuration"
                  ? "bg-accent/10 text-accent font-medium"
                  : "text-text-secondary hover:text-text-primary hover:bg-white/5"
              )}
            >
              {item}
            </button>
          ))}
        </nav>

        <div className="lg:col-span-3 space-y-4">
          <Card>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-4">Protocol Configuration</h2>
            <div className="space-y-4">
              {protocols.map((proto) => {
                const status = statusMap[proto];
                return (
                  <div key={proto} className="bg-surface rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-success" />
                        <span className="text-sm font-medium text-text-primary">{proto}</span>
                      </div>
                      <span className="text-[10px] font-mono text-success">{status.status}</span>
                    </div>
                    {proto === "CAN" && (
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] text-text-muted mb-1">Mode</label>
                          <select
                            value={config.CAN.mode}
                            onChange={(e) => updateProtocol("CAN", { mode: e.target.value as any })}
                            className="w-full bg-bg-primary border border-border rounded-lg px-3 py-2 text-xs text-text-primary outline-none"
                          >
                            {canModes.map((m) => (<option key={m} value={m}>{m}</option>))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] text-text-muted mb-1">Baud Rate</label>
                          <select
                            value={config.CAN.baudRate}
                            onChange={(e) => updateProtocol("CAN", { baudRate: e.target.value as any })}
                            className="w-full bg-bg-primary border border-border rounded-lg px-3 py-2 text-xs text-text-primary outline-none"
                          >
                            {canBauds.map((b) => (<option key={b} value={b}>{b}</option>))}
                          </select>
                        </div>
                      </div>
                    )}
                    {proto === "LIN" && (
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] text-text-muted mb-1">Schedule</label>
                          <select
                            value={config.LIN.schedule}
                            onChange={(e) => updateProtocol("LIN", { schedule: e.target.value as any })}
                            className="w-full bg-bg-primary border border-border rounded-lg px-3 py-2 text-xs text-text-primary outline-none"
                          >
                            {linSchedules.map((s) => (<option key={s} value={s}>{s}</option>))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] text-text-muted mb-1">Checksum</label>
                          <select
                            value={config.LIN.checksum}
                            onChange={(e) => updateProtocol("LIN", { checksum: e.target.value as any })}
                            className="w-full bg-bg-primary border border-border rounded-lg px-3 py-2 text-xs text-text-primary outline-none"
                          >
                            {linChecksums.map((c) => (<option key={c} value={c}>{c}</option>))}
                          </select>
                        </div>
                      </div>
                    )}
                    {proto === "OBD-II" && (
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] text-text-muted mb-1">Mode</label>
                          <select
                            value={config["OBD-II"].mode}
                            onChange={(e) => updateProtocol("OBD-II", { mode: e.target.value as any })}
                            className="w-full bg-bg-primary border border-border rounded-lg px-3 py-2 text-xs text-text-primary outline-none"
                          >
                            {obdModes.map((m) => (<option key={m} value={m}>{m}</option>))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] text-text-muted mb-1">Protocol</label>
                          <select
                            value={config["OBD-II"].protocol}
                            onChange={(e) => updateProtocol("OBD-II", { protocol: e.target.value as any })}
                            className="w-full bg-bg-primary border border-border rounded-lg px-3 py-2 text-xs text-text-primary outline-none"
                          >
                            {obdProtocols.map((p) => (<option key={p} value={p}>{p}</option>))}
                          </select>
                        </div>
                      </div>
                    )}
                    {proto === "UART" && (
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] text-text-muted mb-1">Baud Rate</label>
                          <select
                            value={config.UART.baudRate}
                            onChange={(e) => updateProtocol("UART", { baudRate: e.target.value as any })}
                            className="w-full bg-bg-primary border border-border rounded-lg px-3 py-2 text-xs text-text-primary outline-none"
                          >
                            {uartBauds.map((b) => (<option key={b} value={b}>{b}</option>))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] text-text-muted mb-1">Parity</label>
                          <select
                            value={config.UART.parity}
                            onChange={(e) => updateProtocol("UART", { parity: e.target.value as any })}
                            className="w-full bg-bg-primary border border-border rounded-lg px-3 py-2 text-xs text-text-primary outline-none"
                          >
                            {uartParities.map((p) => (<option key={p} value={p}>{p}</option>))}
                          </select>
                        </div>
                      </div>
                    )}
                    <div className="flex items-center gap-4 mt-3 text-[10px] text-text-muted">
                      <span>Latency: {status.latency}ms</span>
                      <span>Bus Load: {status.busLoad}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex items-center justify-end gap-2 mt-4">
              <Button size="sm" variant="ghost" onClick={handleReset}><RefreshCw size={12} /> Reset</Button>
              <Button size="sm" onClick={handleSave}><Save size={12} /> Save Configuration</Button>
            </div>
          </Card>

          <Card>
            <div className="flex items-center gap-2 mb-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted">Cloud Sync</h2>
              <span className={cn("w-2 h-2 rounded-full", stream.isWsConnected ? "bg-success" : "bg-text-muted")} />
            </div>
            <div className="flex items-center gap-3 mb-3">
              {stream.isWsConnected ? (
                <div className="flex items-center gap-2 text-xs text-success">
                  <Wifi size={14} /> Connected to gateway
                </div>
              ) : (
                <div className="flex items-center gap-2 text-xs text-text-muted">
                  <WifiOff size={14} /> Local simulation mode
                </div>
              )}
            </div>
            <p className="text-xs text-text-secondary mb-3">
              Connect to a VECTOR Gateway server for remote monitoring and fleet management.
              Server must be running on the specified address.
            </p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="ws://localhost:3001/ws"
                value={cloudUrl}
                onChange={(e) => setCloudUrl(e.target.value)}
                className="flex-1 bg-surface border border-border rounded-lg px-3 py-2 text-xs text-text-primary placeholder:text-text-muted outline-none focus:border-accent transition-colors font-mono"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    const url = cloudUrl.trim();
                    if (url) stream.connectToServer(url);
                  }
                }}
                onBlur={() => {
                  const url = cloudUrl.trim();
                  if (url) stream.connectToServer(url);
                }}
              />
              <Button size="sm" variant="secondary" onClick={() => stream.disconnectFromServer()}>
                Disconnect
              </Button>
            </div>
          </Card>

          <Card>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-4">Data Management</h2>
            <div className="flex items-center gap-4 mb-4">
              <div className="flex items-center gap-2">
                <HardDrive size={14} className="text-accent" />
                <div>
                  <p className="text-[10px] text-text-muted">Stored Items</p>
                  <p className="text-xs font-mono text-text-primary font-medium">{storageInfo.totalItems}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <HardDrive size={14} className="text-accent" />
                <div>
                  <p className="text-[10px] text-text-muted">Approx. Memory</p>
                  <p className="text-xs font-mono text-text-primary font-medium">{(storageInfo.totalBytes / 1024).toFixed(1)} KB</p>
                </div>
              </div>
            </div>
            <p className="text-xs text-text-secondary mb-3">
              Clears all logged signal history, DTC logs, snapshots, and alert records from localStorage.
              Injected faults will also be deactivated.
            </p>
            <Button size="sm" variant="danger" onClick={handleClearData}>
              <Trash2 size={12} /> Clear All Data
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}
