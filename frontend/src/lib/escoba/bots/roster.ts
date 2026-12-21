/**
 * Escoba's rated bots (`roster.json`, written by `pnpm games-lab escoba elo`) and the ones the
 * setup page offers to play in the browser, with their names at the table.
 */
import { rosterGroups, type BotChoiceGroup, type Roster } from "$lib/table/roster";
import data from "./roster.json" with { type: "json" };

export const ROSTER = data as Roster;

/** The browser bots offered at the table (the lab's names). */
export const OFFERED = ["pimc", "heur-tuned-1"] as const;

export const choiceGroups = (label: (name: string) => string): BotChoiceGroup[] =>
  rosterGroups(ROSTER, ["facil", "normal", "dificil"], OFFERED, label);
