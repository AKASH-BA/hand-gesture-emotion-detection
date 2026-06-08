export interface HandDetection {
  gesture: string;
  emotion: string | null;
  emoji: string;
  color: string;
  confidence: number;
  handedness: string;
  bounding_box: [number, number, number, number];
  landmarks: [number, number][];
}

export interface StreamFrame {
  frame: string;
  hands: HandDetection[];
  fps: number;
  timestamp: number;
}

export interface GestureProfile {
  gesture: string;
  emotion: string;
  emoji: string;
  color_hex: string;
  description: string;
  intensity: number;
}

export interface SessionStats {
  total_detections: number;
  gesture_counts: Record<string, number>;
  emotion_counts: Record<string, number>;
  session_start: string;
  avg_fps: number;
}

export type ConnectionStatus = "connecting" | "connected" | "disconnected" | "error";
