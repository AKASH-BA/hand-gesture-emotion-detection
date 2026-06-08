from __future__ import annotations

import logging
from dataclasses import dataclass

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class EmotionProfile:
    emotion: str
    emoji: str
    color_hex: str
    description: str
    intensity: int  # 1-10


_DEFAULT_MAPPING: dict[str, EmotionProfile] = {
    "Thumbs Up": EmotionProfile("Happy", "😊", "#22c55e", "Positive approval", 8),
    "Open Palm": EmotionProfile("Excited", "🤩", "#f97316", "High energy openness", 9),
    "Peace Sign": EmotionProfile("Relaxed", "😌", "#a78bfa", "Calm and at ease", 4),
    "Fist": EmotionProfile("Angry", "😠", "#ef4444", "Frustration or power", 7),
    "OK Sign": EmotionProfile("Confident", "😎", "#06b6d4", "Self-assured approval", 7),
}


class EmotionMapper:
    def __init__(self, custom_mapping: dict[str, EmotionProfile] | None = None) -> None:
        self._mapping = dict(_DEFAULT_MAPPING)
        if custom_mapping:
            self._mapping.update(custom_mapping)

    def map(self, gesture: str) -> EmotionProfile | None:
        return self._mapping.get(gesture)

    def register(self, gesture: str, profile: EmotionProfile) -> None:
        self._mapping[gesture] = profile

    def all_gestures(self) -> list[dict]:
        return [
            {"gesture": g, **vars(p)}
            for g, p in self._mapping.items()
        ]
