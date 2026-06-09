import express from "express";
import cors from "cors";
import { createServer } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { fleetManager } from "./fleet-manager.js";

const PORT = parseInt(process.env.PORT || "3001", 10);

const app = express();
app.use(cors());
app.use(express.json());

const server = createServer(app);
const wss = new WebSocketServer({ server, path: "/ws" });

// Health check (required by Render)
app.get("/", (_req, res) => res.json({ status: "ok", service: "vector-gateway", version: "1.0.0" }));
app.get("/health", (_req, res) => res.json({ status: "ok" }));

// REST API
app.get("/api/vehicles", (_req, res) => {
  res.json(fleetManager.getAllVehicles());
});

app.get("/api/vehicles/:id", (req, res) => {
  const v = fleetManager.getVehicle(req.params.id);
  if (!v) return res.status(404).json({ error: "Vehicle not found" });
  res.json(v);
});

app.get("/api/fleet/summary", (_req, res) => {
  res.json(fleetManager.getFleetSummary());
});

app.get("/api/alerts", (req, res) => {
  const since = req.query.since ? parseInt(req.query.since as string, 10) : undefined;
  res.json(fleetManager.getAlerts(since));
});

// WebSocket
interface WSClient {
  ws: WebSocket;
  vehicleId: string;
  alive: boolean;
}

const clients = new Map<WebSocket, WSClient>();

wss.on("connection", (ws) => {
  const client: WSClient = { ws, vehicleId: "unknown", alive: true };
  clients.set(ws, client);

  ws.on("message", (raw) => {
    try {
      const msg = JSON.parse(raw.toString());

      switch (msg.type) {
        case "register": {
          client.vehicleId = msg.vehicleId || "unknown";
          const name = msg.vehicleName || "Vehicle";
          const vin = msg.vin || "N/A";
          fleetManager.registerVehicle(client.vehicleId, name, vin);
          ws.send(JSON.stringify({ type: "registered", vehicleId: client.vehicleId }));
          break;
        }
        case "signals": {
          fleetManager.updateSignals(client.vehicleId, msg.data || {});
          break;
        }
        case "health": {
          fleetManager.updateHealth(client.vehicleId, msg.health ?? 100, msg.dtcs ?? 0);
          break;
        }
        case "alert": {
          fleetManager.logAlert({ ...msg, vehicleId: client.vehicleId });
          broadcast({ type: "alert", data: msg }, client.vehicleId);
          break;
        }
        case "dtc": {
          broadcast({ type: "dtc", data: msg }, client.vehicleId);
          break;
        }
        case "ping": {
          ws.send(JSON.stringify({ type: "pong" }));
          break;
        }
      }
    } catch {
      // ignore malformed messages
    }
  });

  ws.on("close", () => {
    clients.delete(ws);
  });

  ws.on("pong", () => {
    client.alive = true;
  });

  ws.send(JSON.stringify({ type: "connected", server: "vector-gateway", version: "1.0.0" }));
});

function broadcast(msg: any, excludeVehicleId?: string) {
  clients.forEach((client) => {
    if (client.ws.readyState === WebSocket.OPEN && client.vehicleId !== excludeVehicleId) {
      client.ws.send(JSON.stringify(msg));
    }
  });
}

// Heartbeat interval — ping every 30s, terminate if no pong
const heartbeat = setInterval(() => {
  clients.forEach((client) => {
    if (!client.alive) {
      client.ws.terminate();
      clients.delete(client.ws);
      return;
    }
    client.alive = false;
    client.ws.ping();
  });
}, 30000);

server.listen(PORT, () => {
  console.log(`VECTOR Gateway running on port ${PORT}`);
  console.log(`  WS: ws://localhost:${PORT}/ws`);
  console.log(`  API: http://localhost:${PORT}/api`);
});

process.on("SIGTERM", () => {
  clearInterval(heartbeat);
  wss.close();
  server.close();
});
