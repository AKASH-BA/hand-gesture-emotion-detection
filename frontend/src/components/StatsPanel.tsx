import React from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
  PieChart, Pie, Legend,
} from "recharts";
import { SessionStats, GestureProfile } from "../types";

interface Props {
  stats: SessionStats | null;
  gestures: GestureProfile[];
  onReset: () => void;
}

const COLORS = ["#22c55e", "#f97316", "#a78bfa", "#ef4444", "#06b6d4", "#eab308"];

export function StatsPanel({ stats, gestures, onReset }: Props) {
  const gestureData = Object.entries(stats?.gesture_counts ?? {}).map(([name, count]) => ({
    name: name.replace(" Sign", "").replace("Thumbs ", "👍"),
    count,
  }));

  const emotionData = Object.entries(stats?.emotion_counts ?? {}).map(([name, value]) => ({
    name,
    value,
  }));

  const sessionDuration = stats?.session_start
    ? Math.floor((Date.now() - new Date(stats.session_start + "Z").getTime()) / 1000)
    : 0;

  const fmt = (s: number) =>
    `${Math.floor(s / 3600).toString().padStart(2, "0")}:${Math.floor((s % 3600) / 60)
      .toString()
      .padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;

  return (
    <div className="stats-panel">
      <div className="stats-header">
        <h3>Session Analytics</h3>
        <button className="reset-btn" onClick={onReset}>↺ Reset</button>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-value">{stats?.total_detections ?? 0}</div>
          <div className="kpi-label">Detections</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-value">{stats?.avg_fps ?? 0}</div>
          <div className="kpi-label">Avg FPS</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-value">{Object.keys(stats?.gesture_counts ?? {}).length}</div>
          <div className="kpi-label">Gestures Seen</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-value">{fmt(sessionDuration)}</div>
          <div className="kpi-label">Session Time</div>
        </div>
      </div>

      {gestureData.length > 0 && (
        <div className="chart-block">
          <h4>Gesture Frequency</h4>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={gestureData} margin={{ top: 4, right: 8, bottom: 4, left: -20 }}>
              <XAxis dataKey="name" tick={{ fill: "#94a3b8", fontSize: 11 }} />
              <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} />
              <Tooltip
                contentStyle={{ background: "#1e293b", border: "1px solid #334155", borderRadius: 8 }}
                labelStyle={{ color: "#f1f5f9" }}
                itemStyle={{ color: "#94a3b8" }}
              />
              <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                {gestureData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {emotionData.length > 0 && (
        <div className="chart-block">
          <h4>Emotion Distribution</h4>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie
                data={emotionData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={65}
                innerRadius={30}
                paddingAngle={3}
              >
                {emotionData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ background: "#1e293b", border: "1px solid #334155", borderRadius: 8 }}
                labelStyle={{ color: "#f1f5f9" }}
              />
              <Legend
                iconType="circle"
                iconSize={8}
                formatter={(val) => <span style={{ color: "#94a3b8", fontSize: 11 }}>{val}</span>}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="gesture-legend">
        <h4>Gesture Map</h4>
        <div className="legend-list">
          {gestures.map((g) => (
            <div className="legend-item" key={g.gesture}>
              <span className="legend-emoji">{g.emoji}</span>
              <span className="legend-gesture">{g.gesture}</span>
              <span className="legend-arrow">→</span>
              <span className="legend-emotion" style={{ color: g.color_hex }}>{g.emotion}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
