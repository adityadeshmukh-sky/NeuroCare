# NeuroCare Telemetry — Backend Package

Zero-dependency Node.js HTTP server & REST API for the NeuroCare Clinical EEG Patient Monitor.

## Included Files

- `server.js` — Main HTTP server serving static assets and `/api/v1/*` routes (`127.0.0.1:3000` by default, configurable via `PORT` and `HOST`).
- `package.json` — Node package metadata (`npm start` -> `node server.js`).
- `backend/telemetry-store.js` — Persistent JSON state store (`backend/data/telemetry-db.json`) managing patients, alerts, caregiver responses, signal events, and ESP32 node calibration.
- `backend/api-router.js` — REST API router implementing all clinical telemetry endpoints.

## REST API Endpoints

- `GET /api/v1/health` — Server health & uptime status
- `GET /api/v1/state` — Full clinical telemetry state snapshot
- `POST /api/v1/source-mode` — Switch signal source (`{ "mode": "simulated" | "hardware" }`)
- `POST /api/v1/alerts` — Trigger clinical/comfort alert (`{ "patientId": "NC-0402", "type": "emergency" | "comfort" }`)
- `POST /api/v1/alerts/:id/ack` — Acknowledge a specific alert
- `POST /api/v1/patients/:id/ack` — Acknowledge all pending alerts for a patient
- `POST /api/v1/responses` — Dispatch a caregiver clinical response (`{ "patientId": "NC-0402", "message": "..." }`)
- `POST /api/v1/nodes/:id/calibrate` — Calibrate an ESP32/EEG sensor node
- `POST /api/v1/nodes/impedance-check` — Run fleet-wide impedance check
- `POST /api/v1/telemetry/eeg-packet` — Ingest hardware ESP32 µV telemetry packet (`{ "nodeId": "ESP32-0402", "uv": 44.8 }`)
- `GET /api/v1/export/alerts.csv` — Download CSV alert log

## Quick Start

```powershell
node server.js
```
