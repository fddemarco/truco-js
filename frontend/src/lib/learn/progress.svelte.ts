/**
 * A course's progress on this device (localStorage, one key per game): each finished level
 * with its best score. Levels are never locked; the course only suggests the next one.
 */
import type { LearnPath } from "./course";

export interface LevelResult {
  correct: number;
  total: number;
}

const key = (game: string) => `learn:${game}`;

function load(game: string): Record<string, LevelResult> {
  try {
    const raw = JSON.parse(localStorage.getItem(key(game)) ?? "{}");
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
    const out: Record<string, LevelResult> = {};
    for (const [id, r] of Object.entries(raw as Record<string, Partial<LevelResult>>))
      if (typeof r?.correct === "number")
        out[id] = { correct: r.correct, total: Number(r.total) || r.correct };
    return out;
  } catch {
    return {};
  }
}

// What changed in this session, by game; the rest is read from localStorage. Reading never
// writes this state, so pages can call `progressOf` inside `$derived`.
const done = $state<Record<string, Record<string, LevelResult>>>({});

/** The finished levels of a game. */
export function progressOf(game: string): Record<string, LevelResult> {
  return done[game] ?? load(game);
}

/** Record a finished level, keeping the best score. */
export function completeLevel(game: string, id: string, correct: number, total: number): void {
  const mine = { ...progressOf(game) };
  const before = mine[id];
  if (!before || correct / Math.max(total, 1) >= before.correct / Math.max(before.total, 1))
    mine[id] = { correct, total };
  done[game] = mine;
  try {
    localStorage.setItem(key(game), JSON.stringify(mine));
  } catch {
    // Not persisted; the progress still shows in this session.
  }
}

/** The first level not finished yet, or undefined once the course is done. */
export function nextLevel<P extends LearnPath>(course: P): P["levels"][number] | undefined {
  const mine = progressOf(course.game);
  return course.levels.find((level) => !mine[level.id]);
}

/** Stars for a score: 3 all right, 2 at least 70 %, else 1. */
export function stars(r: LevelResult): 1 | 2 | 3 {
  if (r.correct >= r.total) return 3;
  return r.correct / Math.max(r.total, 1) >= 0.7 ? 2 : 1;
}

/** Forget a game's progress on this device. */
export function resetProgress(game: string): void {
  done[game] = {};
  try {
    localStorage.removeItem(key(game));
  } catch {
    // Nothing stored.
  }
}
