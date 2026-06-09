# VECTOR — ECU Intelligence Platform

**A unified, real-time automotive diagnostic platform** that bridges fragmented ECU protocols (CAN, LIN, OBD-II, UART) across an 8-vehicle fleet with physics-based simulation, predictive ML, WebSocket cloud sync, and role-based access into a single command center.

> Service engineers and fleet operators managing modern multi-ECU vehicles need a unified, real-time platform capable of seamless multi-protocol ECU communication, live parameter visualization, multi-vehicle fleet management, and intelligent fault prediction — because existing diagnostic systems are fragmented across proprietary, protocol-specific tools with no cloud integration or predictive analytics.

---

## Live Demo

| Layer | URL |
|-------|-----|
| **Frontend** | [vector-green-seven.vercel.app](https://vector-green-seven.vercel.app) |
| **Backend (WebSocket + REST)** | [vector-gateway.onrender.com](https://vector-gateway.onrender.com) |

Click **Fleet Operator** or **Service Engineer** on the login screen for full access, or **Driver View** for a simplified mobile-first dashboard.

---

## Architecture

```
┌──────────────────────────────────────────────────────────────────────────────────────┐
│                           VECTOR Front-End (React + Vite 8)                          │
├──────────────────────────────────────────────────────────────────────────────────────┤
│  ┌────────────┐  ┌───────────────────┐  ┌────────────────────────────────────────┐  │
│  │   Pages    │  │    Components      │  │           Engine Layer                  │  │
│  │            │  │                    │  │                                        │  │
│  │ Login      │  │ Sidebar / TopBar   │  │ FleetEngineManager (8 physics engines) │  │
│  │ Dashboard  │  │ Card / Badge / Btn │  │   ├─ PhysicsEngine per vehicle         │  │
│  │ Driver     │  │ Toast / Skeleton   │  │   ├─ 5 drive-cycle states              │  │
│  │ ECU Monitor│  │ FaultInjectorPanel │  │   └─ 10 interrelated signals           │  │
│  │ Faults     │  │ ProtocolBridge     │  │  ProtocolBridge                         │  │
│  │ Predictive │  │ ProtocolFrameView  │  │   ├─ CAN (11-bit ID, DLC)              │  │
│  │ Arch.      │  │ AnomalyChart       │  │   ├─ LIN (frame ID + checksum)         │  │
│  │ Alerts     │  │ ErrorBoundary      │  │   ├─ OBD-II (mode/PID)                 │  │
│  │ Settings   │  │                    │  │   └─ UART (baud, parity)               │  │
│  │ About      │  │                    │  │  PredictiveEngine                       │  │
│  └────────────┘  └───────────────────┘  │   ├─ Z-score anomaly (±2.5σ / ±3.5σ)   │  │
│                                         │   ├─ Linear regression forecasting      │  │
│                                         │   ├─ Rate-of-change detection           │  │
│                                         │   └─ RUL estimator (hours/months)       │  │
│                                         │  DataStore (localStorage, ~500 KB)       │  │
│                                         │  AuthContext (3 roles)                   │  │
│                                         │  VehicleContext (fleet selection)        │  │
│                                         │  WebSocketClient (auto-reconnect)        │  │
│                                         └────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────────────────────┘
                                      │
                              wss://vector-gateway.onrender.com/ws
                                      │
┌──────────────────────────────────────────────────────────────────────────────────────┐
│                          VECTOR Backend (Express + WS)                               │
├──────────────────────────────────────────────────────────────────────────────────────┤
│  REST API                       │  WebSocket Gateway                │ Fleet Manager  │
│  GET  /api/vehicles              │  register (vehicleId, name)       │ In-memory      │
│  GET  /api/vehicles/:id         │  signals (live telemetry)         │ per-vehicle    │
│  GET  /api/fleet/summary        │  alert (critical DTC broadcast)   │ state tracking │
│  GET  /api/alerts               │  dtc (fault code broadcast)       │ health scoring │
│  GET  /health                   │  ping/pong heartbeat              │                │
└──────────────────────────────────────────────────────────────────────────────────────┘
```

---

## Key Engine Components

| Component | Description |
|-----------|-------------|
| **FleetEngineManager** | Runs 8 parallel `PhysicsEngine` instances — one per vehicle. Each vehicle has independent drive-cycle states, signal generation, and fault tracking. `tick()` steps all active engines and returns per-vehicle ECU state. |
| **PhysicsEngine** | Realistic drive-cycle simulation (idle → accelerate → cruise → brake → decelerate). 10 interrelated signals with Gaussian noise, thermal rise, load-dependent battery draw, and fuel consumption. |
| **ProtocolBridge** | Protocol-agnostic signal abstraction layer. Each signal resolves from CAN, LIN, OBD-II, or UART with priority-based fallback. Click any protocol to degrade it — the bridge auto-switches to the next available source with animated badge transitions. |
| **PredictiveEngine** | Real-time anomaly detection using z-score (±2.5σ warning / ±3.5σ critical), 20-sample linear regression for trend forecasting, rate-of-change detection, and remaining-useful-life estimation (hours/months based on slope toward failure threshold). |
| **FaultInjector** | 8 predefined DTCs (P0101, P0302, P0562, P0480, C0035, P1A00, U0100, P0420). Toggling a fault physically alters engine simulation state — RPM spikes, coolant rises, voltage drops — in real time with cascading effects. |
| **DataStore** | localStorage persistence layer. Stores 5000 data points per signal per vehicle, DTC logs, diagnostic snapshots, and alert history. Survives page refreshes. Keyed per-vehicle (`signals_{vehicleId}_{name}`). |
| **AuthContext** | Three roles with role-based navigation filtering: **Driver** (simplified view), **Service Engineer** (full technical access), **Fleet Operator** (fleet-wide overview). |
| **WebSocketClient** | Client with exponential-backoff auto-reconnect (1s → 30s max), vehicle registration, heartbeat/ping, and transparent fallback to local simulation when no server is available. |

---

## Screens

| Screen | Purpose |
|--------|---------|
| **Login** | Role selector (Driver / Service Engineer / Fleet Operator), vehicle picker, three **Quick Demo** one-click buttons that auto-login with pre-filled credentials |
| **Dashboard** | Fleet health overview (real counts from fleet engine), 4 live signal cards with animated value transitions, vehicle selector dropdown, Fault Injector panel, Protocol Bridge viewer, Protocol Frame viewer, data integrity stats (stream status, localStorage usage) |
| **Driver Dashboard** | Mobile-first instrument cluster — large SVG speed gauge, four mini circular gauges (RPM, battery, fuel, coolant), inline alert banner, all-8-signal snapshot grid. Accessed at `/driver` |
| **ECU Monitor** | Module-filtered signal grid with pinning/search, live Recharts timeline, historical data query (5m/15m/1h/all) from localStorage, snapshot modal with DTC counts, CSV export + HTML report download |
| **Fault Diagnostics** | DTC list with severity filter, detail panel showing probable cause + recommended action + freeze frame snapshot, Clear DTC capability that re-checks in real time |
| **Predictive Maintenance** | Anomaly feed (z-score deviation %), trend warnings with up/down slope rate, risk assessment gauges (SVG animated rings), AnomalyChart dual-line (actual vs predicted), click any trend to open full forecast |
| **Vehicle Architecture** | ECU topology grid with health bars, protocol bus summary with per-protocol latency/bus load, node detail panel with firmware version and active DTC count |
| **Alerts Center** | Real-time alert feed with acknowledge flow, severity filter (Critical/Warning/Info), detail panel with vehicle, module, timestamp, acknowledge from detail |
| **Settings** | Cloud sync URL input (wss://) with connect/disconnect + live status indicator, full protocol configuration (CAN mode/baud, LIN schedule/checksum, OBD-II protocol/mode, UART baud/parity), data management with storage stats, clear all data |
| **About (Architecture)** | Presentation page for judges — 6-step system flow, protocol layer cards, full signal table, tech stack, 12-key-number metrics grid. Accessed at `/about` |

---

## Demo Flow (3 minutes)

1. **Login** → click **Fleet Operator** demo button → redirected to Dashboard
2. **Dashboard** → observe live physics-based signals updating every 200ms. Expand **Fault Injector** panel (bottom-left), toggle **P0302 — Cylinder 2 Misfire**
3. Watch signal cards react: RPM jumps to ~2200, critical alert banner appears at top, fleet overview counts update
4. **Settings** → paste `wss://vector-gateway.onrender.com/ws` into Cloud Sync → connection indicator turns green → live data now streaming to cloud
5. **Fault Diagnostics** → see the DTC appear in real time driven by the engine simulation. Click it to see probable cause + recommended action + freeze frame
6. **ECU Monitor** → switch modules (Engine/Battery/Braking), pin signals, observe raw **CAN/LIN/OBD-II/UART frames** scrolling in protocol viewer. Watch protocol badges in **Protocol Bridge** viewer switch as you degrade protocols
7. Click **Snapshot** → modal with live signal values. Click **Export Report** → download a full diagnostic HTML document
8. **Predictive** → see z-score anomaly detection, trend warnings with slope direction, animated risk rings, click any trend name to open full AnomalyChart forecast
9. **Architecture** → browse ECU nodes, protocol bus load, node firmware versions
10. **Vehicle selector** (top-right of Dashboard) → switch to **Chevy Bolt EV** → all signals, faults, and data now track the new vehicle
11. **Logout** → log in as **Driver** → see the simplified gauge cluster with big speed display and inline alerts
12. **About** → full architecture breakdown for judges

---

## Tech Stack

| Technology | Purpose |
|-----------|---------|
| **Vite 8** | Build tool with code-split routes (main ~270 KB gzip) |
| **React 19** | UI framework |
| **TypeScript 6** | Type safety with `verbatimModuleSyntax` |
| **Tailwind CSS 4** | Utility-first styling, dark-mode-first design system |
| **Framer Motion 12** | Animations (page transitions, signal value popLayout, gauge arcs, protocol badge switches) |
| **Recharts** | Line charts for ECU Monitor timeline and AnomalyChart predictive view |
| **Lucide React** | Icons |
| **Express + ws** | Cloud backend — REST API + WebSocket gateway |
| **localStorage** | Persistent data store per vehicle |
| **Vercel** | Frontend deployment |
| **Render** | Backend deployment (Node + WebSocket) |

---

## Project Structure

```
vector/
├── server/                          # Cloud backend
│   ├── src/
│   │   ├── index.ts                 # Express + WebSocket server (REST + WS gateway)
│   │   └── fleet-manager.ts         # In-memory fleet state, per-vehicle health
│   ├── package.json
│   ├── tsconfig.json
│   └── render.yaml                  # Render IaC config
├── src/
│   ├── engine/                      # Core simulation and data layer
│   │   ├── physics.ts               # Physics-based ECU signal simulation
│   │   ├── fleet-engine.ts          # Multi-vehicle fleet engine (8 parallel engines)
│   │   ├── stream.ts                # Unified event stream — per-vehicle tick, WS integration
│   │   ├── predictive-engine.ts     # Z-score anomaly detection, regression, RUL
│   │   ├── protocol-bridge.ts       # Protocol-agnostic signal resolution with fallback
│   │   ├── protocol-frames.ts       # CAN/LIN/OBD-II/UART frame generation
│   │   ├── protocol-config.ts       # Protocol config persisted to localStorage
│   │   ├── websocket-client.ts      # WS client with exponential-backoff auto-reconnect
│   │   ├── auth-context.tsx         # Auth/role context (driver/engineer/fleet_operator)
│   │   ├── vehicle-context.tsx      # Vehicle selection context (switching changes physics)
│   │   ├── fault-injector.ts        # 8 predefined DTCs with real signal effects
│   │   ├── datastore.ts             # Per-vehicle localStorage persistence
│   │   ├── export.ts                # CSV + HTML diagnostic report export
│   │   └── index.ts                 # Barrel exports
│   ├── components/
│   │   ├── ui/                      # Primitives (Card, Badge, Button, Toast, States, Motion, ErrorBoundary)
│   │   ├── layout/                  # Sidebar (role-filtered nav), TopBar (role-aware), AppLayout
│   │   └── engine/                  # ProtocolFrameViewer, ProtocolBridgeViewer, FaultInjectorPanel, AnomalyChart
│   ├── pages/                       # 10 code-split route-level page components
│   │   ├── LoginPage.tsx            # Role selector, Quick Demo buttons, vehicle picker
│   │   ├── DashboardPage.tsx        # Fleet dashboard with live signals, fault injector
│   │   ├── DriverDashboard.tsx      # Simplified mobile-first gauge cluster for driver role
│   │   ├── ECUMonitorPage.tsx       # Module-filtered signal grid + timeline chart
│   │   ├── FaultDiagnosticsPage.tsx # DTC list with detail panel and freeze frame
│   │   ├── PredictivePage.tsx       # Anomaly feed, trend warnings, risk gauges
│   │   ├── VehicleArchitecturePage.tsx # ECU topology grid
│   │   ├── AlertsPage.tsx           # Real-time alert feed with acknowledge flow
│   │   ├── SettingsPage.tsx         # Cloud sync, protocol config, data management
│   │   └── AboutPage.tsx            # Architecture presentation for judges
│   ├── data/
│   │   └── mock-data.ts             # Vehicle definitions, initial health/status
│   ├── types/
│   │   └── index.ts                 # TypeScript type definitions
│   ├── lib/
│   │   ├── utils.ts                 # cn(), timeAgo()
│   │   └── shortcuts.ts             # Keyboard shortcut hook
│   ├── App.tsx                      # Router with 10 code-split routes + ErrorBoundary
│   ├── main.tsx                     # Entry point
│   └── index.css                    # Tailwind + design tokens
├── public/
│   ├── favicon.svg
│   └── icons.svg
├── package.json
├── vite.config.ts
├── tsconfig.json
├── tsconfig.app.json
└── index.html
```

---

## Quick Start

```bash
# Frontend
npm install
npm run dev        # http://localhost:5173

# Server (optional — for cloud sync)
cd server
npm install
npm run dev        # http://localhost:3001
```

Open http://localhost:5173 and click a **Quick Demo** button to log in instantly.

---

## Deployment

### Frontend (Vercel)

```bash
npm run build
npx vercel deploy --prod
```

Or connect the repo to Vercel for auto-deploy.

### Backend (Render)

A `render.yaml` is included in `server/`. To deploy manually:

1. Create a **Web Service** on [dashboard.render.com](https://dashboard.render.com)
2. Connect the repo, set **Root Directory** to `server/`
3. Build command: `npm install && npm run build`
4. Start command: `npm start`
5. Health check path: `/health`

Once deployed, paste `wss://your-service.onrender.com/ws` into the Settings page Cloud Sync field.

---

## Signals

| Signal | Unit | Normal Range | Noise |
|--------|------|-------------|-------|
| Engine RPM | rpm | 650 – 3,500 | ±80 |
| Coolant Temp | °C | 82 – 98 | ±0.5 |
| Battery Voltage | V | 12.2 – 14.2 | ±0.08 |
| Brake Pressure | kPa | 200 – 3,500 | ±60 |
| Throttle Position | % | 0 – 85 | ±2 |
| Battery Current | A | -80 – 80 | ±5 |
| Vehicle Speed | km/h | 0 – 120 | ±2 |
| Oil Pressure | kPa | 200 – 550 | ±8 |
| Fuel Level | % | 10 – 100 | ±0.5 |
| Exhaust Temp | °C | 200 – 700 | ±3 |

---

## Key Numbers

| Metric | Value |
|--------|-------|
| Signal rate | 200 ms |
| Physics engines | 8 (one per vehicle) |
| Protocols | 4 (CAN / LIN / OBD-II / UART) |
| Predefined DTCs | 8 |
| Fleet size | 8 vehicles |
| Z-score thresholds | 2.5σ warning / 3.5σ critical |
| Regression window | 20 samples |
| Local storage limit | ~500 KB per vehicle |
| Routes | 10 code-split |
| Main bundle | ~270 KB gzip |
| Roles | 3 (driver / engineer / fleet_operator) |
| Drive-cycle states | 5 (idle / accelerate / cruise / brake / decelerate) |
| Average frame latency | 2 ms (CAN) · 8 ms (LIN) · 14 ms (OBD-II) · 87 ms (UART) |

---

## License

MIT
