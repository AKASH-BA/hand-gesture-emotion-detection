from __future__ import annotations

import asyncio
import base64
import json
import logging
import time
from collections import deque, defaultdict
from contextlib import asynccontextmanager
from datetime import datetime

import cv2
import numpy as np
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from modules import GestureDetector, EmotionMapper

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
logger = logging.getLogger(__name__)

# ── Shared state ─────────────────────────────────────────────────────────────
detector: GestureDetector | None = None
mapper: EmotionMapper | None = None

session_stats: dict = {
    "total_detections": 0,
    "gesture_counts": defaultdict(int),
    "emotion_counts": defaultdict(int),
    "session_start": datetime.utcnow().isoformat(),
    "fps_samples": deque(maxlen=60),
}


@asynccontextmanager
async def lifespan(app: FastAPI):
    global detector, mapper
    detector = GestureDetector(max_hands=2, detection_confidence=0.7, tracking_confidence=0.6)
    mapper = EmotionMapper()
    logger.info("ML models loaded")
    yield
    if detector:
        detector.release()
    logger.info("Shutdown complete")


# ── App ───────────────────────────────────────────────────────────────────────
app = FastAPI(title="Hand Gesture Emotion API", version="2.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── REST endpoints ────────────────────────────────────────────────────────────
@app.get("/api/health")
async def health():
    return {"status": "ok", "timestamp": datetime.utcnow().isoformat()}


@app.get("/api/gestures")
async def get_gestures():
    return {"gestures": mapper.all_gestures()}


@app.get("/api/stats")
async def get_stats():
    return {
        "total_detections": session_stats["total_detections"],
        "gesture_counts": dict(session_stats["gesture_counts"]),
        "emotion_counts": dict(session_stats["emotion_counts"]),
        "session_start": session_stats["session_start"],
        "avg_fps": (
            round(sum(session_stats["fps_samples"]) / len(session_stats["fps_samples"]), 1)
            if session_stats["fps_samples"] else 0
        ),
    }


@app.post("/api/stats/reset")
async def reset_stats():
    session_stats["total_detections"] = 0
    session_stats["gesture_counts"].clear()
    session_stats["emotion_counts"].clear()
    session_stats["session_start"] = datetime.utcnow().isoformat()
    session_stats["fps_samples"].clear()
    return {"message": "Stats reset"}


# ── WebSocket ─────────────────────────────────────────────────────────────────
@app.websocket("/ws/stream")
async def websocket_stream(websocket: WebSocket):
    await websocket.accept()
    logger.info("WebSocket client connected")

    frame_times: deque[float] = deque(maxlen=30)

    try:
        while True:
            raw = await websocket.receive_bytes()

            t0 = time.perf_counter()
            nparr = np.frombuffer(raw, np.uint8)
            frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            if frame is None:
                continue

            gesture_results = detector.process(frame)

            # Draw annotated frame
            annotated = frame.copy()
            output_data = []

            for result in gesture_results:
                profile = mapper.map(result.gesture)
                h, w = frame.shape[:2]
                pixel_pts = [(int(lm[0] * w), int(lm[1] * h)) for lm in result.landmarks]
                connections = cv2.ml.KNearest_create  # skip; draw manually
                color_bgr = _hex_to_bgr(profile.color_hex) if profile else (100, 255, 100)

                # Draw skeleton
                from mediapipe.python.solutions.hands import HAND_CONNECTIONS
                for s, e in HAND_CONNECTIONS:
                    cv2.line(annotated, pixel_pts[s], pixel_pts[e], color_bgr, 2, cv2.LINE_AA)
                for pt in pixel_pts:
                    cv2.circle(annotated, pt, 5, (255, 255, 255), -1, cv2.LINE_AA)
                    cv2.circle(annotated, pt, 5, color_bgr, 1, cv2.LINE_AA)

                # Bounding box
                x1 = int(result.bounding_box[0] * w)
                y1 = int(result.bounding_box[1] * h)
                x2 = int(result.bounding_box[2] * w)
                y2 = int(result.bounding_box[3] * h)
                cv2.rectangle(annotated, (x1, y1), (x2, y2), color_bgr, 2, cv2.LINE_AA)

                # Label
                label = f"{profile.emotion if profile else '?'} | {result.confidence*100:.0f}%"
                cv2.putText(annotated, label, (x1, max(y1 - 8, 16)),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.6, color_bgr, 2, cv2.LINE_AA)

                # Stats update
                if result.gesture != "Unknown":
                    session_stats["total_detections"] += 1
                    session_stats["gesture_counts"][result.gesture] += 1
                    if profile:
                        session_stats["emotion_counts"][profile.emotion] += 1

                output_data.append({
                    "gesture": result.gesture,
                    "emotion": profile.emotion if profile else None,
                    "emoji": profile.emoji if profile else "❓",
                    "color": profile.color_hex if profile else "#888888",
                    "confidence": round(result.confidence, 3),
                    "handedness": result.handedness,
                    "bounding_box": list(result.bounding_box),
                    "landmarks": [[round(x, 4), round(y, 4)] for x, y, _ in result.landmarks],
                })

            # Encode annotated frame
            _, buf = cv2.imencode(".jpg", annotated, [cv2.IMWRITE_JPEG_QUALITY, 80])
            frame_b64 = base64.b64encode(buf).decode()

            t1 = time.perf_counter()
            fps = 1.0 / (t1 - t0) if (t1 - t0) > 0 else 0
            frame_times.append(fps)
            session_stats["fps_samples"].append(fps)

            await websocket.send_text(json.dumps({
                "frame": frame_b64,
                "hands": output_data,
                "fps": round(fps, 1),
                "timestamp": time.time(),
            }))

    except WebSocketDisconnect:
        logger.info("WebSocket client disconnected")
    except Exception as exc:
        logger.error("WebSocket error: %s", exc)


def _hex_to_bgr(hex_color: str) -> tuple[int, int, int]:
    h = hex_color.lstrip("#")
    r, g, b = int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)
    return (b, g, r)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
