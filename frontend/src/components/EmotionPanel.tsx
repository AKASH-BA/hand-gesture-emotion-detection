import React from "react";
import { HandDetection } from "../types";

interface Props {
  hands: HandDetection[];
}

export function EmotionPanel({ hands }: Props) {
  if (hands.length === 0) {
    return (
      <div className="emotion-panel empty">
        <div className="emotion-empty-icon">👐</div>
        <p className="emotion-empty-text">Show a hand gesture to detect emotion</p>
      </div>
    );
  }

  return (
    <div className="emotion-panel">
      {hands.map((hand, i) => (
        <div
          key={i}
          className="emotion-card"
          style={{ "--card-color": hand.color } as any}
        >
          <div className="emotion-emoji">{hand.emoji}</div>
          <div className="emotion-info">
            <div className="emotion-name">{hand.emotion ?? "Unknown"}</div>
            <div className="gesture-name">{hand.gesture}</div>
            <div className="confidence-row">
              <div className="confidence-bar-track">
                <div
                  className="confidence-bar-fill"
                  style={{ width: `${hand.confidence * 100}%` }}
                />
              </div>
              <span className="confidence-pct">{(hand.confidence * 100).toFixed(0)}%</span>
            </div>
            <div className="hand-side">{hand.handedness} Hand</div>
          </div>
        </div>
      ))}
    </div>
  );
}
