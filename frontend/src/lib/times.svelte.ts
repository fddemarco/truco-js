/**
 * How long each thing that happens in a game stays on screen. A game says which there are, and
 * how long each is as it comes, in its `times.ts`; `published.json` has only the ones changed
 * since, in /dev (docs/adr/2026-12-26-dev-publishes-with-a-pull-request.md). They are read as each
 * beat is made, so a change is seen from the next one on, with no need to start again.
 */
import { DEVELOPER, PUBLISHED, readChosen, choose } from "$lib/flags";
import { draftOf, withDraft, type Published } from "$lib/published";

export interface GameTime {
  /** What is shown, for /dev. */
  what: string;
  ms: number;
  /** The kinds of beat it is the time of, if they aren't just its own name. None: []. */
  kinds?: readonly string[];
  /** The animations' speed (Settings > Game) divides it; without this it is always the same. */
  paced?: true;
}
export type GameTimes = Record<string, GameTime>;

/** What a time can be set to, in ms. */
export const TIME_RANGE = { min: 50, max: 6000, step: 50 };

const now = $state<{ times: Published["times"] }>({
  times: DEVELOPER ? withDraft(PUBLISHED, readChosen().draft).times : PUBLISHED.times,
});

/** A game's times as they are now: `timesOf("escoba", TIMES).play`. `pace` (`paceOf`) is the
 * factor that the player's speed puts on the `paced` ones; truco puts its own, beat by beat. */
export function timesOf<T extends GameTimes>(
  game: string,
  times: T,
  pace = 1,
): Record<keyof T, number> {
  const changed = now.times[game];
  return Object.fromEntries(
    Object.entries(times).map(([key, { ms, paced }]) => [
      key,
      (changed?.[key] ?? ms) * (paced ? pace : 1),
    ]),
  ) as Record<keyof T, number>;
}

/** Keep another time in this browser's draft. The one it comes with is no change at all. */
export function setTime(game: string, key: string, ms: number, own: number): void {
  const next = structuredClone($state.snapshot(now.times)) as Published["times"];
  const of = (next[game] ??= {});
  if (ms === own) delete of[key];
  else of[key] = ms;
  if (!Object.keys(of).length) delete next[game];
  now.times = next;
  const kept = readChosen();
  const all = withDraft(PUBLISHED, kept.draft);
  choose({ ...kept, draft: draftOf(PUBLISHED, { ...all, times: next }) });
}

/** After the draft was thrown away. */
export function forgetTimes(): void {
  now.times = PUBLISHED.times;
}

/** The time a beat of this kind has, or null when none is its own. */
export const timeOfKind = (times: GameTimes, kind: string): string | null =>
  Object.keys(times).find((key) => (times[key].kinds ?? [key]).includes(kind)) ?? null;
