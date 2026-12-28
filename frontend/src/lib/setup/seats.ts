/** The places of a game on this device: this player, bots, and anyone sharing the screen
 * (in a game that `sharesDevice`). */
import { CHARACTERS, wearerOf, type Character } from "$lib/avatar/avatar";
import { drawBots, drawCharacters } from "$lib/bots/dice";

export interface Seat {
  kind: "human" | "bot";
  /** A person's name; a bot goes by its character's. */
  name: string;
  character: Character;
  /** Its own bot; null: the table's. */
  bot: string | null;
}

const MOST = 6;

/** Every place up to six, so changing the size keeps who was there. Bots get characters at random. */
export function firstSeats(me: { name: string; character: Character }): Seat[] {
  const free = drawCharacters(
    CHARACTERS.filter((c) => c !== wearerOf(me.character)),
    MOST - 1,
  );
  return [
    { kind: "human", ...me, bot: null },
    ...free.map((character): Seat => ({ kind: "bot", name: "", character, bot: null })),
  ];
}

/** The dice: a bot of `pool` at random for every bot in the first `places` (partners, in
 * `teams`, share it) and new characters. */
export function rollBots(
  seats: readonly Seat[],
  places: number,
  pool: readonly string[],
  teams: boolean,
): Seat[] {
  const rolled = drawBots(
    seats.map((s, i) => i < places && s.kind === "bot"),
    pool,
    teams,
  );
  const people = seats.flatMap((s) => (s.kind === "human" ? [wearerOf(s.character)] : []));
  const faces = drawCharacters(
    CHARACTERS.filter((c) => !people.includes(c)),
    seats.length - people.length,
  );
  return seats.map((s, i) =>
    s.kind === "human" ? s : { ...s, bot: rolled[i] ?? s.bot, character: faces.pop()! },
  );
}

/** Give a seat a character; whoever had it takes this seat's, so no two look the same. */
export function withCharacter(seats: readonly Seat[], i: number, character: Character): Seat[] {
  return seats.map((s, j) => {
    if (j === i) return { ...s, character };
    return s.character === character ? { ...s, character: seats[i].character } : s;
  });
}
