# GlobalWatch 🌍

**Real-time global situation awareness platform — satellites, ships, aircraft, news, cameras**

## Phase 1 Progress ✅

- [x] GitHub repo created
- [x] React + TypeScript + Vite frontend
- [x] FastAPI Python backend
- [x] TLE satellite fetcher (CelesTrak)
- [x] 3D globe with Three.js
- [x] GitHub Actions CI/CD

## Quick Start

### Frontend
```bash
npm install
npm run dev
```
Opens at http://localhost:3000

### Backend
```bash
cd backend
pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```
API at http://localhost:8000

### Docker
```bash
docker-compose up
```

## Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18, TypeScript, Vite, TailwindCSS, Three.js |
| Backend | Python 3.11, FastAPI, SGP4 |
| Data | CelesTrak TLE (satellites) |
| CI/CD | GitHub Actions |

## API Endpoints

- `GET /api/satellites` — All active satellites with positions
- `GET /api/satellites/{id}` — Specific satellite
- `GET /health` — Health check

## Architecture

```
globalwatch/
├── frontend/          # React + WebGL globe
│   └── src/
│       ├── components/  # Globe, panels
│       └── hooks/       # State management
├── backend/           # FastAPI
│   └── app/
│       └── api/         # Satellite routes
└── .github/workflows/ # CI/CD
```

## Roadmap

- [ ] Phase 2: Ships (AIS) + Aircraft (ADS-B) + News feeds
- [ ] Phase 3: Dashboard + Alerts + Anomaly detection
- [ ] Phase 4: Camera streams (RTSP/HLS)
- [ ] Phase 5: AI intelligence layer
- [ ] Phase 6: Production deployment

## License

MIT
