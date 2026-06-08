<div align="center">

# 🤚 GestureEmotion — Full Stack

[![Python](https://img.shields.io/badge/Python-3.9%2B-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.111-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://typescriptlang.org)
[![MediaPipe](https://img.shields.io/badge/MediaPipe-0.10-00897B?style=for-the-badge&logo=google&logoColor=white)](https://mediapipe.dev)
[![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

**Real-time hand gesture recognition mapped to emotions — streamed via WebSocket from a FastAPI backend to a live React dashboard.**

</div>

---

## Architecture

```mermaid
flowchart LR
    subgraph Browser
        A[React UI] -->|JPEG frames via WebSocket| B
        B -->|JSON results + annotated frame| A
        A -->|REST /api/stats| C
        A -->|REST /api/gestures| C
    end

    subgraph Backend["FastAPI Backend :8000"]
        B[WS /ws/stream]
        C[REST API]
        B --> D[GestureDetector\nMediaPipe Hands]
        D --> E[EmotionMapper]
        E --> F[Frame Annotator\nOpenCV]
    end
```

---

## Project Structure

```
gesture-emotion-fullstack/
├── backend/
│   ├── main.py                  # FastAPI app, WebSocket stream, REST API
│   ├── requirements.txt
│   └── modules/
│       ├── gesture_detector.py  # MediaPipe + gesture classification
│       └── emotion_mapper.py    # Gesture → emotion mapping
│
├── frontend/
│   ├── package.json
│   ├── tsconfig.json
│   ├── public/index.html
│   └── src/
│       ├── App.tsx              # Root layout
│       ├── App.css              # Design system + styles
│       ├── index.tsx
│       ├── types/index.ts       # Shared TypeScript interfaces
│       ├── hooks/
│       │   ├── useGestureStream.ts  # WebSocket + webcam hook
│       │   └── useApi.ts            # REST API hook
│       └── components/
│           ├── VideoFeed.tsx    # Live annotated camera view
│           ├── EmotionPanel.tsx # Per-hand emotion cards
│           └── StatsPanel.tsx   # Charts, KPIs, gesture legend
│
├── docker-compose.yml
└── README.md
```

---

## Quick Start

### Backend

```bash
cd backend
python -m venv venv && source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
python main.py
# Runs at http://localhost:8000
```

### Frontend

```bash
cd frontend
npm install
npm start
# Runs at http://localhost:3000
```

---

## Docker (both services)

```bash
docker compose up --build
```

---

## API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Health check |
| `GET` | `/api/gestures` | All gesture→emotion mappings |
| `GET` | `/api/stats` | Session statistics |
| `POST` | `/api/stats/reset` | Reset session stats |
| `WS` | `/ws/stream` | JPEG frame in → JSON + annotated JPEG out |

### WebSocket Protocol

**Send:** Raw JPEG bytes of a webcam frame.

**Receive:**
```json
{
  "frame": "<base64 JPEG>",
  "fps": 28.4,
  "timestamp": 1718000000.0,
  "hands": [
    {
      "gesture": "Thumbs Up",
      "emotion": "Happy",
      "emoji": "😊",
      "color": "#22c55e",
      "confidence": 0.92,
      "handedness": "Right",
      "bounding_box": [0.31, 0.18, 0.67, 0.82],
      "landmarks": [[0.45, 0.82], "...21 points total"]
    }
  ]
}
```

---

## Gesture → Emotion Mapping

| Gesture | Emotion | Emoji |
|---------|---------|-------|
| Thumbs Up | Happy | 😊 |
| Open Palm | Excited | 🤩 |
| Peace Sign | Relaxed | 😌 |
| Fist | Angry | 😠 |
| OK Sign | Confident | 😎 |

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Backend framework | FastAPI + Uvicorn |
| Real-time transport | WebSocket (native browser API) |
| Computer vision | OpenCV 4.8 |
| Hand tracking | MediaPipe Hands |
| Frontend framework | React 18 + TypeScript |
| Charts | Recharts |
| Styling | CSS custom properties, Syne + JetBrains Mono |

---

## Roadmap

- [ ] Multi-user WebSocket rooms
- [ ] CNN-based gesture classifier (TensorFlow.js)
- [ ] Gesture history timeline export (CSV/JSON)
- [ ] Custom gesture registration via UI
- [ ] Mobile responsive layout

---

## License

MIT — see `LICENSE`.
