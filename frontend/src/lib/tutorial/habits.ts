/**
 * What the lab measured of the champion for its lessons: `habits.json`, written by
 * `pnpm lab habits` (`bots/lab/habits.ts`). The lessons and their charts read every number from
 * here, so measuring again after a promotion updates them, and `champion.test.ts` checks that
 * what the text claims still holds.
 */
import type { Locale } from "$lib/i18n.svelte";
import data from "./habits.json" with { type: "json" };

export type Worth = {
  /** Partidos lost without the habit, in points of a hundred, and the 95% margin. */
  table: [number, number];
  strong: [number, number];
};
export type Rate = { seen: number; share: number };
export type RivalRow = {
  /** Last ronda, my card loses, no truco sung yet: how often it sings. */
  bluff: Rate;
  /** How often that rival refuses there. */
  refuses: Rate;
  /** First-ronda truco with one good card and no brava, envido over: how often it accepts. */
  pays: Rate;
};
export type Habits = {
  bot: string;
  /** Duplicate partido pairs per rival behind each worth, and partidos behind the rates. */
  units: number;
  partidos: number;
  /** Partidos won with every habit on. */
  wins: { table: number; strong: number };
  worth: Record<string, Worth>;
  rates: Record<string, Rate>;
  rivals: Record<string, RivalRow>;
};

export const HABITS = data as unknown as Habits;

type Text = Record<Locale, string>;
const l = (es: string, en: string): Text => ({ es, en });

/** The habits the lessons teach, each switched off by the lab (`HABITS` in
 * `bots/bots/habits.ts`), under a name that says it by
 * itself: those worth 2 partidos in 100 or more against either group, and those that lose. */
export const SHOWN_HABITS: { id: string; name: Text }[] = [
  { id: "bluff", name: l("Farolear con cartas bajas", "Bluffing with low cards") },
  { id: "lastBluff", name: l("Farolear la última perdida", "Bluffing a lost last ronda") },
  { id: "pay", name: l("Querer trucos sin brava", "Accepting trucos with no brava") },
  { id: "fold", name: l("No querer con mano floja", "Refusing with a weak hand") },
  { id: "leadHigh", name: l("Abrir sin mostrar la mejor", "Opening without showing its best") },
  { id: "leadLow", name: l("Abrir con la única buena", "Opening with its only good card") },
  { id: "envidoFirst", name: l("Contestar el truco con envido", "Answering truco with envido") },
  { id: "real", name: l("Ir directo al real envido", "Going straight to real envido") },
  { id: "memory", name: l("Acordarse del rival", "Remembering the rival") },
];
