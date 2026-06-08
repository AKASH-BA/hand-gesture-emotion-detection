import { useCallback, useEffect, useRef, useState } from "react";
import { StreamFrame, ConnectionStatus } from "../types";

const WS_URL = process.env.REACT_APP_WS_URL || "ws://localhost:8000/ws/stream";
const RECONNECT_DELAY = 2000;
const FRAME_INTERVAL = 1000 / 25; // ~25fps cap on send side

export function useGestureStream(cameraActive: boolean) {
  const [frame, setFrame] = useState<StreamFrame | null>(null);
  const [status, setStatus] = useState<ConnectionStatus>("disconnected");
  const wsRef = useRef<WebSocket | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const intervalRef = useRef<number | null>(null);
  const reconnectRef = useRef<number | null>(null);

  const stopCapture = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (wsRef.current) wsRef.current.close();
    wsRef.current = null;
    intervalRef.current = null;
  }, []);

  const connect = useCallback(() => {
    if (!cameraActive) return;

    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;
    setStatus("connecting");

    ws.onopen = () => {
      setStatus("connected");

      const canvas = canvasRef.current;
      const video = videoRef.current;
      if (!canvas || !video) return;

      intervalRef.current = window.setInterval(() => {
        if (ws.readyState !== WebSocket.OPEN) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 480;
        ctx.drawImage(video, 0, 0);
        canvas.toBlob(
          (blob) => {
            if (blob && ws.readyState === WebSocket.OPEN) {
              blob.arrayBuffer().then((buf) => ws.send(buf));
            }
          },
          "image/jpeg",
          0.8
        );
      }, FRAME_INTERVAL);
    };

    ws.onmessage = (evt) => {
      try {
        setFrame(JSON.parse(evt.data));
      } catch {}
    };

    ws.onerror = () => setStatus("error");
    ws.onclose = () => {
      setStatus("disconnected");
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (cameraActive) {
        reconnectRef.current = window.setTimeout(connect, RECONNECT_DELAY);
      }
    };
  }, [cameraActive]);

  useEffect(() => {
    if (!cameraActive) {
      stopCapture();
      setFrame(null);
      return;
    }

    navigator.mediaDevices
      .getUserMedia({ video: { width: 1280, height: 720, facingMode: "user" } })
      .then((stream) => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
        }
        connect();
      })
      .catch(() => setStatus("error"));

    return () => {
      stopCapture();
      if (reconnectRef.current) clearTimeout(reconnectRef.current);
      if (videoRef.current?.srcObject) {
        (videoRef.current.srcObject as MediaStream).getTracks().forEach((t) => t.stop());
      }
    };
  }, [cameraActive, connect, stopCapture]);

  return { frame, status, videoRef, canvasRef };
}
