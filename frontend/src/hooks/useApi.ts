import { useCallback, useEffect, useState } from "react";
import { SessionStats, GestureProfile } from "../types";

const API = process.env.REACT_APP_API_URL || "http://localhost:8000";

export function useApi() {
  const [stats, setStats] = useState<SessionStats | null>(null);
  const [gestures, setGestures] = useState<GestureProfile[]>([]);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch(`${API}/api/stats`);
      setStats(await res.json());
    } catch {}
  }, []);

  const fetchGestures = useCallback(async () => {
    try {
      const res = await fetch(`${API}/api/gestures`);
      const data = await res.json();
      setGestures(data.gestures || []);
    } catch {}
  }, []);

  const resetStats = useCallback(async () => {
    await fetch(`${API}/api/stats/reset`, { method: "POST" });
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    fetchGestures();
    fetchStats();
    const id = setInterval(fetchStats, 3000);
    return () => clearInterval(id);
  }, [fetchStats, fetchGestures]);

  return { stats, gestures, resetStats, refetch: fetchStats };
}
