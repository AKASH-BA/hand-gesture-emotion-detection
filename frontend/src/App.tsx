import React, { useState } from "react";
import { VideoFeed } from "./components/VideoFeed";
import { EmotionPanel } from "./components/EmotionPanel";
import { StatsPanel } from "./components/StatsPanel";
import { useGestureStream } from "./hooks/useGestureStream";
import { useApi } from "./hooks/useApi";
import "./App.css";

export default function App() {
  const [cameraActive, setCameraActive] = useState(false);
  const { frame, status, videoRef, canvasRef } = useGestureStream(cameraActive);
  const { stats, gestures, resetStats } = useApi();

  const currentHands = frame?.hands ?? [];

  return (
    <div className="app">
      {/* ── Header ── */}
      <header className="app-header">
        <div className="header-brand">
          <span className="brand-icon">🤚</span>
          <div>
            <h1>GestureEmotion</h1>
            <p className="brand-sub">Real-time Hand Gesture · Emotion Detection</p>
          </div>
        </div>
        <div className="header-controls">
          <div className={`status-indicator ${status}`}>
            <span className="pulse-dot" />
            {status.toUpperCase()}
          </div>
          <button
            className={`camera-btn ${cameraActive ? "active" : ""}`}
            onClick={() => setCameraActive((v) => !v)}
          >
            {cameraActive ? "⏹ Stop Camera" : "▶ Start Camera"}
          </button>
        </div>
      </header>

      {/* ── Main layout ── */}
      <main className="app-body">
        {/* Left: Video + Emotion */}
        <div className="left-col">
          <VideoFeed
            frame={frame}
            status={status}
            videoRef={videoRef}
            canvasRef={canvasRef}
            cameraActive={cameraActive}
          />
          <EmotionPanel hands={currentHands} />
        </div>

        {/* Right: Stats */}
        <aside className="right-col">
          <StatsPanel stats={stats} gestures={gestures} onReset={resetStats} />
        </aside>
      </main>

      {/* ── Footer ── */}
      <footer className="app-footer">
        <span>Powered by MediaPipe · OpenCV · FastAPI · React</span>
      </footer>
    </div>
  );
}
