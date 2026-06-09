# VECTOR — ECU Intelligence Platform

**A unified, real-time automotive diagnostic platform** that bridges fragmented ECU protocols (CAN, LIN, OBD-II, UART) across an 8-vehicle fleet with physics-based simulation, predictive ML, WebSocket cloud sync, and role-based access.

| Layer | URL |
|-------|-----|
| **Frontend** | [vector-green-seven.vercel.app](https://vector-green-seven.vercel.app) |
| **Backend** | [vector-gateway.onrender.com](https://vector-gateway.onrender.com) |

Click **Fleet Operator** or **Service Engineer** demo button on the login screen for full access.

---

## Quick Start

```bash
cd vector
npm install
npm run dev        # http://localhost:5173
```

For cloud sync:
```bash
cd vector/server
npm install
npm run dev
```

Then paste `ws://localhost:3001/ws` into Settings → Cloud Sync.

---

## Project Structure

```
vector/               # ← Frontend + Server live here
├── server/           # Express + WebSocket backend
├── src/
│   ├── engine/       # Physics, fleet, predictive, protocol bridge, auth
│   ├── pages/        # 10 code-split route pages
│   ├── components/   # UI primitives + engine panels
│   └── ...
└── README.md         # Full documentation
```

See **[vector/README.md](./vector/README.md)** for complete architecture, screens, demo flow, tech stack, and deployment details.
