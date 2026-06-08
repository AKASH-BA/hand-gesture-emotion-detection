from __future__ import annotations

import logging
import math
from dataclasses import dataclass, field
from typing import Optional

import mediapipe as mp
import numpy as np

logger = logging.getLogger(__name__)

_WRIST = 0
_THUMB_CMC, _THUMB_MCP, _THUMB_IP, _THUMB_TIP = 1, 2, 3, 4
_INDEX_MCP, _INDEX_PIP, _INDEX_DIP, _INDEX_TIP = 5, 6, 7, 8
_MIDDLE_MCP, _MIDDLE_PIP, _MIDDLE_DIP, _MIDDLE_TIP = 9, 10, 11, 12
_RING_MCP, _RING_PIP, _RING_DIP, _RING_TIP = 13, 14, 15, 16
_PINKY_MCP, _PINKY_PIP, _PINKY_DIP, _PINKY_TIP = 17, 18, 19, 20
_SMOOTHING_ALPHA = 0.5


@dataclass
class GestureResult:
    gesture: str
    confidence: float
    landmarks: list[tuple[float, float, float]]
    handedness: str
    bounding_box: tuple[float, float, float, float]  # normalized 0-1


@dataclass
class _HandState:
    smoothed: list[list[float]] = field(default_factory=list)

    def update(self, raw: list[list[float]]) -> list[list[float]]:
        if not self.smoothed:
            self.smoothed = [list(pt) for pt in raw]
        else:
            for i, (s, r) in enumerate(zip(self.smoothed, raw)):
                self.smoothed[i] = [
                    _SMOOTHING_ALPHA * r[j] + (1 - _SMOOTHING_ALPHA) * s[j]
                    for j in range(3)
                ]
        return self.smoothed


class GestureDetector:
    def __init__(
        self,
        max_hands: int = 2,
        detection_confidence: float = 0.7,
        tracking_confidence: float = 0.6,
    ) -> None:
        self._mp_hands = mp.solutions.hands
        self._hands = self._mp_hands.Hands(
            static_image_mode=False,
            max_num_hands=max_hands,
            min_detection_confidence=detection_confidence,
            min_tracking_confidence=tracking_confidence,
        )
        self._hand_states: dict[int, _HandState] = {}
        logger.info("GestureDetector initialised")

    def process(self, bgr_frame: np.ndarray) -> list[GestureResult]:
        import cv2
        rgb = cv2.cvtColor(bgr_frame, cv2.COLOR_BGR2RGB)
        results = self._hands.process(rgb)

        if not results.multi_hand_landmarks:
            self._hand_states.clear()
            return []

        output: list[GestureResult] = []

        for idx, (hand_lm, handedness) in enumerate(
            zip(results.multi_hand_landmarks, results.multi_handedness)
        ):
            raw = [[lm.x, lm.y, lm.z] for lm in hand_lm.landmark]
            state = self._hand_states.setdefault(idx, _HandState())
            smoothed = state.update(raw)
            norm_pts = [(pt[0], pt[1], pt[2]) for pt in smoothed]

            xs = [p[0] for p in norm_pts]
            ys = [p[1] for p in norm_pts]
            pad = 0.02
            bbox = (
                max(0.0, min(xs) - pad),
                max(0.0, min(ys) - pad),
                min(1.0, max(xs) + pad),
                min(1.0, max(ys) + pad),
            )

            gesture, confidence = self._classify(norm_pts)
            side = handedness.classification[0].label

            output.append(GestureResult(
                gesture=gesture,
                confidence=confidence,
                landmarks=norm_pts,
                handedness=side,
                bounding_box=bbox,
            ))

        return output

    def release(self) -> None:
        self._hands.close()

    def _classify(self, pts: list[tuple[float, float, float]]) -> tuple[str, float]:
        fingers = self._finger_states(pts)
        checks = [
            self._check_thumbs_up(pts, fingers),
            self._check_fist(fingers),
            self._check_open_palm(fingers),
            self._check_peace(fingers),
            self._check_ok(pts, fingers),
        ]
        gesture, confidence = max(checks, key=lambda x: x[1])
        if confidence < 0.55:
            return "Unknown", confidence
        return gesture, confidence

    def _finger_states(self, pts: list[tuple[float, float, float]]) -> dict[str, bool]:
        return {
            "thumb": pts[_THUMB_TIP][0] < pts[_THUMB_IP][0],
            "index": pts[_INDEX_TIP][1] < pts[_INDEX_PIP][1],
            "middle": pts[_MIDDLE_TIP][1] < pts[_MIDDLE_PIP][1],
            "ring": pts[_RING_TIP][1] < pts[_RING_PIP][1],
            "pinky": pts[_PINKY_TIP][1] < pts[_PINKY_PIP][1],
        }

    def _check_thumbs_up(self, pts, fingers) -> tuple[str, float]:
        thumb_up = pts[_THUMB_TIP][1] < pts[_THUMB_MCP][1]
        others_curled = not any([fingers["index"], fingers["middle"], fingers["ring"], fingers["pinky"]])
        score = (0.6 if thumb_up else 0.0) + (0.4 if others_curled else 0.0)
        return "Thumbs Up", score

    def _check_fist(self, fingers) -> tuple[str, float]:
        return "Fist", sum(not v for v in fingers.values()) / len(fingers)

    def _check_open_palm(self, fingers) -> tuple[str, float]:
        return "Open Palm", sum(fingers.values()) / len(fingers)

    def _check_peace(self, fingers) -> tuple[str, float]:
        score = 0.0
        if fingers["index"]: score += 0.35
        if fingers["middle"]: score += 0.35
        if not fingers["ring"]: score += 0.15
        if not fingers["pinky"]: score += 0.15
        return "Peace Sign", score

    def _check_ok(self, pts, fingers) -> tuple[str, float]:
        circle_closed = math.dist(pts[_THUMB_TIP][:2], pts[_INDEX_TIP][:2]) < 0.06
        score = (0.5 if circle_closed else 0.0)
        if fingers["middle"]: score += 0.2
        if fingers["ring"]: score += 0.15
        if fingers["pinky"]: score += 0.15
        return "OK Sign", score
