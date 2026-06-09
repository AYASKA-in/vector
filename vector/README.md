# VECTOR — ECU Intelligence Platform

**A unified, real-time automotive diagnostic front-end** that bridges fragmented ECU protocols (CAN, LIN, OBD-II, UART) into a single cloud-connected command center. VECTOR transforms reactive firefighting into predictive fleet health management.

```
Service engineers and fleet operators managing modern multi-ECU vehicles need a
unified, real-time front-end capable of seamless multi-protocol ECU communication,
live parameter visualization, and intelligent fault prediction — because existing
diagnostic systems are fragmented across proprietary, protocol-specific tools with
no cloud integration or predictive analytics.
```

---

## Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                     VECTOR Front-End (React + Vite)              │
├──────────────────────────────────────────────────────────────────┤
│  ┌──────────┐  ┌────────────────┐  ┌──────────────────────────┐  │
│  │  Pages   │  │   Components   │  │      Engine Layer         │  │
│  │          │  │                │  │                          │  │
│  │ Login    │  │ Sidebar/TopBar │  │  PhysicsEngine            │  │
│  │ Dashboard│  │ Card/Badge/Btn │  │  │─ Drive cycle sim      │  │
│  │ ECU Mon. │  │ Toast/Skeleton │  │  │─ 10 interrelated sigs │  │
│  │ Faults   │  │ FaultInjector  │  │  DataStore                │  │
│  │ Predict. │  │ ProtocolFrames │  │  │─ localStorage persist  │  │
│  │ Arch.    │  │ Charts/Graphs  │  │  │─ Signal history/query  │  │
│  │ Alerts   │  │                │  │  ProtocolFrames            │  │
│  │ Settings │  │                │  │  │─ CAN/LIN/OBD-II/UART   │  │
│  │          │  │                │  │  FaultInjector             │  │
│  └──────────┘  └────────────────┘  │  │─ 8 toggle-able faults  │  │
│                                    └──────────────────────────┘  │
└──────────────────────────────────────────────────────────────────┘
```

### Key Engine Components

| Component | Description |
|-----------|-------------|
| **PhysicsEngine** | Realistic drive-cycle simulation (idle → accelerate → cruise → brake). 10 interrelated signals with Gaussian noise, thermal rise, and load dependency. |
| **DataStore** | localStorage persistence layer. Stores 5000 data points per signal, DTC logs, snapshots, and alert history. Survives page refreshes. |
| **ProtocolFrames** | Generates real CAN (11-bit ID, DLC), LIN (frame ID + checksum), OBD-II (mode/PID), and UART frames from live ECU state. |
| **FaultInjector** | 8 predefined faults (P0101, P0302, P0562, P0480, C0035, P1A00, U0100, P0420). Toggling a fault physically alters engine simulation state in real time. |
| **Export Engine** | Working CSV export of all signal history + full HTML diagnostic report generation. |

---

## Screens

| Screen | Purpose |
|--------|---------|
| **Login** | Auth with vehicle selector |
| **Dashboard** | Fleet health overview, live signal cards, fault injector panel, protocol frame viewer, data integrity status |
| **ECU Monitor** | Real-time signal grid with pinning/search, live timeline chart, historical data query (5m/15m/1h/all) from localStorage, snapshot modal |
| **Fault Diagnostics** | DTC list with severity filter, detail panel with probable cause, recommended action, snapshot data |
| **Predictive Maintenance** | Anomaly feed with deviation %, trend warnings, animated risk gauge rings |
| **Vehicle Architecture** | ECU topology grid with health bars, protocol bus summary, node detail |
| **Alerts Center** | Real-time alert feed with acknowledge flow, severity filter |
| **Settings** | Protocol configuration (CAN/LIN/OBD-II/UART), data management |

---

## Demo Flow (90 seconds)

1. **Login** → enter any email/password, select a vehicle, click **Connect**
2. **Dashboard** → observe live physics-based signals updating every 200ms. Expand **Fault Injector** panel (bottom-left), toggle **P0302 — Cylinder 2 Misfire**
3. Watch the signal cards react: RPM changes, critical alert appears at the top
4. **Fault Diagnostics** → click in sidebar → see the DTC appear in real time driven by the engine simulation. Click it to see probable cause + recommended action
5. **ECU Monitor** → switch modules (Engine/Battery/Braking), pin a signal, observe raw **CAN/LIN/OBD-II/UART frames** scrolling in the protocol viewer
6. Click **Snapshot** → see the modal with live signal values. Click **Export Report** → download a full diagnostic HTML document
7. **Predictive** → see anomaly detection based on signal deviation from normal ranges
8. **Settings** → **Clear All Data** to reset state

---

## Tech Stack

| Technology | Purpose |
|-----------|---------|
| **Vite 8** | Build tool |
| **React 19** | UI framework |
| **TypeScript 6** | Type safety |
| **Tailwind CSS 4** | Styling |
| **Framer Motion 12** | Animations |
| **Recharts** | Charts and timelines |
| **Lucide React** | Icons |
| **localStorage** | Persistent data store |

---

## Getting Started

```bash
npm install
npm run dev
```

Open http://localhost:5173 in your browser.

---

## Build

```bash
npm run build
```

Output in `dist/`.

---

## Deployment

```bash
npm run build
npx vercel deploy --prod
```

Or drag-and-drop the `dist/` folder to https://vercel.com.

---

## Project Structure

```
src/
├── engine/           # Core simulation and data layer
│   ├── physics.ts       # Physics-based ECU signal simulation
│   ├── datastore.ts     # Persistent localStorage data layer
│   ├── protocol-frames.ts # CAN/LIN/OBD-II/UART frame generation
│   ├── fault-injector.ts # Fault injection system
│   ├── stream.ts        # Unified event stream tying engine together
│   ├── export.ts        # CSV and HTML report export
│   └── index.ts         # Barrel exports
├── components/
│   ├── ui/             # Primitives (Card, Badge, Button, Toast, States, Motion)
│   ├── layout/         # Sidebar, TopBar, AppLayout
│   └── engine/         # ProtocolFrameViewer, FaultInjectorPanel
├── pages/             # Route-level page components
├── data/              # Mock data and old WebSocket simulator
├── types/             # TypeScript type definitions
└── lib/               # Utilities (cn, timeAgo, shortcuts)
```
