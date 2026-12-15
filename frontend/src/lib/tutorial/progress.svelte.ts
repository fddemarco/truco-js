/**
 * The learning tree's progress on this device (localStorage): each finished level with its
 * best score. Levels are never locked; the path only suggests the next one.
 */
import { LEVELS, type Level } from "./levels";

const KEY = "tutorial:progress";

export interface LevelResult {
  correct: number;
  total: number;
}

function load(): Record<string, LevelResult> {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
    const done: Record<string, LevelResult> = {};
    for (const [id, r] of Object.entries(raw as Record<string, Partial<LevelResult>>))
      if (LEVELS.some((level) => level.id === id) && typeof r?.correct === "number")
        done[id] = { correct: r.correct, total: Number(r.total) || r.correct };
    return done;
  } catch {
    return {};
  }
}

export const progress = $state<{ done: Record<string, LevelResult> }>({ done: load() });

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(progress.done));
  } catch {
    // Not persisted; the progress still shows in this session.
  }
}

/** Record a finished level, keeping the best score. */
export function completeLevel(id: string, correct: number, total: number): void {
  const before = progress.done[id];
  if (!before || correct / Math.max(total, 1) >= before.correct / Math.max(before.total, 1))
    progress.done[id] = { correct, total };
  save();
}

export function resetProgress(): void {
  progress.done = {};
  save();
}

/** Whether every level this one builds on is finished (a suggestion only: nothing locks). */
export function ready(level: Level): boolean {
  return level.requires.every((id) => progress.done[id]);
}

/**
 * The first level not finished yet, in tree order (every level comes after the ones it
 * requires, so it is always ready), or undefined once the tree is done.
 */
export function nextLevel(): Level | undefined {
  return LEVELS.find((level) => !progress.done[level.id]);
}

/** Stars for a score: 3 all right, 2 at least 70 %, else 1. */
export function stars(r: LevelResult): 1 | 2 | 3 {
  if (r.correct >= r.total) return 3;
  return r.correct / Math.max(r.total, 1) >= 0.7 ? 2 : 1;
}
