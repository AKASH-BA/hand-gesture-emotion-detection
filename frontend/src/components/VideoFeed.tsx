import React from "react";
import { StreamFrame, ConnectionStatus } from "../types";

interface Props {
  frame: StreamFrame | null;
  status: ConnectionStatus;
  videoRef: React.RefObject<HTMLVideoElement>;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  cameraActive: boolean;
}

export function VideoFeed({ frame, status, videoRef, canvasRef, cameraActive }: Props) {
  const statusDot: Record<ConnectionStatus, string> = {
    connected: "#22c55e",
    connecting: "#f59e0b",
    disconnected: "#6b7280",
    error: "#ef4444",
  };

  const statusLabel: Record<ConnectionStatus, string> = {
    connected: "LIVE",
    connecting: "CONNECTING",
    disconnected: "OFFLINE",
    error: "ERROR",
  };

  return (
    <div className="video-feed-wrapper">
      <div className="feed-header">
        <span className="feed-title">📷 Live Feed</span>
        <span className="status-badge" style={{ "--dot-color": statusDot[status] } as any}>
          <span className="dot" />
          {statusLabel[status]}
        </span>
      </div>

      <div className="feed-canvas-area">
        {/* Hidden elements for capture */}
        <video ref={videoRef} style={{ display: "none" }} muted playsInline />
        <canvas ref={canvasRef} style={{ display: "none" }} />

        {frame?.frame ? (
          <img
            src={`data:image/jpeg;base64,${frame.frame}`}
            alt="gesture stream"
            className="feed-image"
          />
        ) : (
          <div className="feed-placeholder">
            {cameraActive ? (
              <div className="spinner-wrap">
                <div className="spinner" />
                <p>Initialising camera...</p>
              </div>
            ) : (
              <div className="placeholder-inner">
                <span className="placeholder-icon">🤚</span>
                <p>Press <strong>Start Camera</strong> to begin detection</p>
              </div>
            )}
          </div>
        )}

        {frame && (
          <div className="feed-hud">
            <span className="fps-badge">{frame.fps.toFixed(1)} FPS</span>
            <span className="hands-badge">{frame.hands.length} Hand{frame.hands.length !== 1 ? "s" : ""}</span>
          </div>
        )}
      </div>
    </div>
  );
}
