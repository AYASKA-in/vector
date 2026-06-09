import { dataStore } from "./datastore";
import { stream } from "./stream";
import { faultInjector } from "./fault-injector";

export function exportCsv(): void {
  const csv = dataStore.exportAllAsCsv(stream.getVehicleId());
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `vector_export_${Date.now()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function generateDiagnosticReport(vehicleName?: string): string {
  const signals = stream.getSnapshotSignals();
  const dtcs = dataStore.getDtcLog();
  const alerts = dataStore.getAlerts();
  const activeFaults = faultInjector.getActiveFaults();
  const storageInfo = dataStore.getStorageInfo();
  const now = new Date().toISOString();
  const name = vehicleName || stream.getVehicleName();

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><title>VECTOR Diagnostic Report</title>
<style>
  body { font-family: 'Inter', sans-serif; background: #0B0D11; color: #F1F5F9; padding: 40px; max-width: 900px; margin: auto; }
  h1 { color: #3B82F6; font-family: 'JetBrains Mono', monospace; font-size: 20px; border-bottom: 1px solid #2A3040; padding-bottom: 12px; }
  h2 { color: #94A3B8; font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; margin-top: 28px; }
  table { width: 100%; border-collapse: collapse; margin: 8px 0; }
  th { text-align: left; font-size: 10px; color: #64748B; text-transform: uppercase; padding: 6px 8px; border-bottom: 1px solid #2A3040; }
  td { padding: 6px 8px; font-size: 12px; font-family: 'JetBrains Mono', monospace; border-bottom: 1px solid #1E2432; }
  .healthy { color: #22C55E; } .warning { color: #F59E0B; } .critical { color: #EF4444; }
  .footer { margin-top: 40px; font-size: 10px; color: #64748B; text-align: center; }
</style></head><body>
<h1>VECTOR · Diagnostic Report</h1>
<p style="color:#94A3B8;font-size:12px">Generated: ${new Date(now).toLocaleString()} · Vehicle: ${name}</p>

<h2>Signal Snapshot</h2>
<table>
  <tr><th>Signal</th><th>Value</th><th>Status</th></tr>
  ${Object.entries(signals).map(([name, value]) => {
    const dtc = dtcs.find(d => d.code.includes(name.replace(/\s/g, '').slice(0, 4)));
    const status = dtc ? dtc.severity : 'healthy';
    return `<tr><td>${name}</td><td>${value}</td><td class="${status}">${status.toUpperCase()}</td></tr>`;
  }).join('')}
</table>

<h2>Active Diagnostic Trouble Codes (${dtcs.length})</h2>
<table>
  <tr><th>Code</th><th>Description</th><th>Severity</th><th>Count</th></tr>
  ${dtcs.map(d => `<tr><td>${d.code}</td><td>${d.description}</td><td class="${d.severity}">${d.severity.toUpperCase()}</td><td>${d.count}</td></tr>`).join('')}
</table>

<h2>Injected Faults (${activeFaults.length})</h2>
<table>
  <tr><th>Code</th><th>Description</th><th>Severity</th></tr>
  ${activeFaults.map(f => `<tr><td>${f.code}</td><td>${f.description}</td><td class="${f.severity}">${f.severity.toUpperCase()}</td></tr>`).join('')}
</table>

<h2>Alert Log (last ${alerts.length})</h2>
<table>
  <tr><th>Time</th><th>Code</th><th>Description</th><th>Severity</th></tr>
  ${alerts.slice(0, 20).map(a => `<tr><td>${new Date(a.timestamp).toLocaleTimeString()}</td><td>${a.code}</td><td>${a.description}</td><td class="${a.severity}">${a.severity.toUpperCase()}</td></tr>`).join('')}
</table>

<h2>Storage</h2>
<p style="font-size:11px;color:#94A3B8">Items stored: ${storageInfo.totalItems} · Approx. memory: ${(storageInfo.totalBytes / 1024).toFixed(1)} KB</p>

<div class="footer">VECTOR ECU Intelligence Platform · v12.8.0 · CAN · LIN · OBD-II · UART</div>
</body></html>`;

  return html;
}

export function downloadReport(): void {
  const html = generateDiagnosticReport();
  const blob = new Blob([html], { type: "text/html;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `vector_report_${Date.now()}.html`;
  a.click();
  URL.revokeObjectURL(url);
}
