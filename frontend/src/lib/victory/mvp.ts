/**
 * The MVP of a finished game, whose victory scene plays before the results. Who it is each game
 * says in its own `lib/<game>/mvp.ts`; one without that file has no scene.
 */
import type { Character } from "$lib/avatar/avatar";
import { byGame } from "$lib/byGame";
import type { TableView } from "$lib/table/types";

/** Who deserves it, once the game is over: several when nothing tells them apart (one of them
 *  gets it), nobody on a tie. */
export type GameMvp<V extends TableView = TableView> = (view: V) => number[];

const MVPS = byGame(
  import.meta.glob<GameMvp<any>>(["../*/mvp.ts", "!./mvp.ts"], { eager: true, import: "default" }),
);

export interface Finale {
  character: Character;
  /** The same for everyone at the table, and another in the next game: it picks the word. */
  luck: number;
}

export function finaleOf(view: TableView): Finale | null {
  if (view.ended) return null; // given up or left: nobody finished it
  const best = MVPS[view.game]?.(view) ?? [];
  const luck = hash(view.id);
  const seat = view.seats[best[luck % best.length]];
  return seat ? { character: seat.character, luck: Math.floor(luck / 7) } : null;
}

/** A number out of a game's id (FNV-1a): every device works out the same one. */
function hash(id: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 0x01000193) >>> 0;
  return h;
}

/** The seats of the team that won. */
export const ofTeam = (seats: { seat: number; team: number }[], team?: number | null): number[] =>
  seats.filter((s) => s.team === team).map((s) => s.seat);

/** Those of `seats` with the most of something. */
export function most(seats: number[], worth: (seat: number) => number): number[] {
  const top = Math.max(...seats.map(worth));
  return seats.filter((s) => worth(s) === top);
}

export const only = (seat?: number | null): number[] => (seat == null ? [] : [seat]);
