"""Scoreboard constants and helpers (1.3–1.5)."""

TARGET = 30
LOWER_HALF_MAX = 15  # 0–15 lower half, 16–30 upper half


def capped(current: int, gained: int) -> int:
    """New score after gaining points; anything above 30 is discarded (1.5)."""
    return min(TARGET, current + gained)
