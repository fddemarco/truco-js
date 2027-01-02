/** Who sits at a new table, from the request that creates it. */
import type { Marker } from "$lib/api/client";
import {
  CHARACTER_LABELS,
  CHARACTERS,
  readCharacter,
  wearerOf,
  type Character,
} from "../../avatar/avatar.ts";
import { choice, luck } from "./luck.ts";
import { invalid, type Seat } from "./platform.ts";

/** What every game's request says of a seat. */
interface SeatSetup {
  kind: "human" | "bot" | "client_bot";
  name?: string;
  character?: unknown;
  marker?: Marker | null;
  client_bot?: string | null;
}

/** The seats, with no character repeated and a name for who has none; `bot`, how the engine's own
 * bot of a seat plays. */
export function seatsOf<S extends SeatSetup, Bot>(
  setups: S[],
  bot: (setup: S) => Bot,
): Seat<Bot>[] {
  const bots = setups.map((setup) => (setup.kind === "bot" ? bot(setup) : null));
  const characters = assignCharacters(setups.map((s) => s.character));
  return setups.map((setup, i) => {
    const { kind, client_bot } = setup;
    if (kind === "client_bot" && !client_bot)
      throw invalid("a client_bot seat needs its client_bot name");
    const human = kind === "human";
    const unnamed = human ? `Jugador ${i + 1}` : CHARACTER_LABELS[characters[i]].en;
    return {
      kind: human ? "human" : "bot",
      name: setup.name?.trim() || unnamed,
      character: characters[i],
      marker: human ? null : (setup.marker ?? null),
      bot: bots[i],
      client_bot: kind === "client_bot" ? client_bot! : null,
      token: null,
      last_seen_ms: 0,
      look: null,
    };
  });
}

/**
 * Nobody looks like anybody else. The ones asked for are kept in seat order, and the rest draw one
 * that everybody has and that nobody wears, in whatever clothes.
 */
function assignCharacters(wanted: unknown[]): Character[] {
  const taken = new Set<Character>();
  const kept = wanted.map((value) => {
    if (value === null || value === undefined) return null;
    const character = readCharacter(value);
    if (!character) throw invalid(`nobody is called ${String(value)}`);
    if (taken.has(character)) return null;
    taken.add(character);
    return character;
  });
  return kept.map((character) => {
    if (character) return character;
    const wearers = new Set([...taken].map((c) => wearerOf(c)));
    const drawn = choice(
      luck.rng,
      CHARACTERS.filter((c) => !wearers.has(c)),
    );
    taken.add(drawn);
    return drawn;
  });
}
