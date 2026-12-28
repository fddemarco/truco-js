/**
 * What the screens that set a table up (Partida local, a room) need to know of each game: its
 * options, how many can play and its bots. The screens and their floating menus are one for
 * every game; a game describes itself here (`SetupGame`) in its `lib/<id>/setup.ts`.
 */
import type { Component } from "svelte";
import type { RoomBot, RoomOptions } from "$lib/api/client";
import type { Character } from "$lib/avatar/avatar";
import type { BotCard, BotGroup } from "$lib/components/BotGrid.svelte";
import type { TableGameId } from "$lib/games";

export const PARTY_LEVELS = ["off", "suave", "normal", "caos"] as const;
export type PartyLevel = (typeof PARTY_LEVELS)[number];

export type Value = string | number;
export interface Choice {
  value: Value;
  label: string;
}

/** One option in Personalizar; its `set` answers the options with it changed. */
export type Field<O> = {
  id: string;
  label: string;
  hint?: string;
  /** Not as the game starts out: the button of the menu says so. */
  changed?: boolean;
} & (
  | { kind: "toggle"; on: boolean; set: (on: boolean) => O }
  | { kind: "choice"; options: Choice[]; value: Value; set: (value: Value) => O }
  /** Ready-made sets of the options below it: more names than fit in a bar. `value` null: a mix. */
  | { kind: "presets"; options: Choice[]; value: Value | null; set: (value: Value) => O }
  /** A page of its own, one level in. */
  | { kind: "page"; page: Component<{ options: O; onChange: (options: O) => void }> }
);

/** The part of a seat that says which bot plays it. */
export type BotSeat = Pick<RoomBot, "kind" | "bot_preset" | "client_bot" | "level" | "marker">;

/** The bots a table can seat. A choice is a string the game reads ("level:normal"). */
export interface BotMenu {
  /** What a remembered choice is remembered for: truco's differ by how many play. */
  key: string;
  /** The strongest that can be played: what every bot seat starts with. */
  champion: string;
  /** None for a bot that can't sit here, or not yet. */
  card(choice: string): BotCard | null;
  /** What a choice for every bot is called, and a line under it. */
  describe(choice: string): { title: string; sub: string };
  /** The few the menu offers first. */
  short: BotCard[];
  /** Every bot, in groups; `chosen` is listed even if it isn't usually. */
  groups(chosen: string): BotGroup[];
  /** The short list leaves some out. */
  more: boolean;
  /** Team bots can be built here ($lib/components/TeamBotBuilder). */
  builds: boolean;
  /** What the dice draw from. */
  dice: string[];
  seat(choice: string): BotSeat;
  /** The choice that a bot in a room is (`RoomSeat.bot`). */
  choiceOf(bot: string): string;
}

/** A place of a new table: a person of this device, or a bot. */
export type NewSeat = { name: string; character: Character } & ({ kind: "human" } | BotSeat);

/** What this player set up last. */
export interface LastTable<O> {
  options: O;
  /** The bot chosen, by `BotMenu.key`. */
  bots: Record<string, string>;
}

export interface SetupGame<O extends RoomOptions = RoomOptions> {
  id: TableGameId;
  /** As an invitation says it. */
  name: string;
  /** This player's last table, kept in this browser, or the game's usual one. */
  load(): LastTable<O>;
  save(last: LastTable<O>): void;

  /** The main choice, always in sight: how many play. */
  sizes(): Choice[];
  size(options: O): Value;
  /** What the main choice is called where it isn't how many play, and a line on what is set. */
  sizeLabel?(): string | null;
  sizeHint?(options: O): string | null;
  resize(options: O, size: Value): O;
  places(options: O): number;
  /** Two teams, on alternate places; else everyone plays alone. */
  teams(options: O): boolean;
  teamNames?(options: O): [string, string];
  renameTeams?(options: O, names: [string, string]): O;

  /** Who plays, for a guest who can't change it: "2 v 2", "4 jugadores". */
  title(options: O): string;
  /** What is set, in a few words each, the most telling first. */
  facts(options: O): string[];
  /** `local`: a game on this device. */
  fields(options: O, local: boolean): Field<O>[];
  /** Modo Fiesta, in the games that have it. */
  readonly party: { intro(options: O): string; note?(): string } | null;

  /** `local`: a game on this device, where some may still be shut. */
  bots(options: O, local?: boolean): BotMenu;
  /** Several people can play on one device, passing it between turns. */
  sharesDevice: boolean;
  /** On this device: this player plays for their partners too. */
  wholeTeam?(options: O): boolean;
  /** The request that creates the table on this device. */
  table(options: O, seats: NewSeat[]): { path: string; body: { seats: BotOrPerson[] } };
  /** Bring what the bot menu lists that isn't in the app; also after building a bot. */
  prepare?(): void;
}

type BotOrPerson = { kind: string; client_bot?: string | null };

/** Modo Fiesta's options are the same in every game that has it. */
type WithParty = { party?: { intensity?: string } | null };

export const partyOf = (options: RoomOptions): PartyLevel => {
  const intensity = (options as WithParty).party?.intensity;
  return PARTY_LEVELS.find((p) => p === intensity) ?? "off";
};

export const withParty = <O extends RoomOptions>(options: O, level: PartyLevel): O => ({
  ...options,
  party: level === "off" ? null : { intensity: level },
});
