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

/** The habits the lessons teach, and what the bot does instead with each one switched off
 * (`HABITS` in `bots/bots/habits.ts`). */
export const SHOWN_HABITS: { id: string; name: Text; instead: Text }[] = [
  {
    id: "bluff",
    name: l("Farolear con cartas bajas", "Bluffing with low cards"),
    instead: l(
      "Sin ella: no canta truco con un 12 o menos.",
      "Without it: no truco with a 12 or lower.",
    ),
  },
  {
    id: "lastBluff",
    name: l("Farolear la última perdida", "Bluffing a lost last ronda"),
    instead: l(
      "Sin ella: no canta si la carta del rival ya le gana.",
      "Without it: no truco once the rival's card beats its own.",
    ),
  },
  {
    id: "pay",
    name: l("Querer trucos sin brava", "Accepting trucos with no brava"),
    instead: l(
      "Sin ella: en la primera ronda solo quiere con una brava.",
      "Without it: in the first ronda it only accepts with a brava.",
    ),
  },
  {
    id: "fold",
    name: l("No querer con mano floja", "Refusing with a weak hand"),
    instead: l(
      "Sin ella: en la primera ronda quiere todos los trucos.",
      "Without it: in the first ronda it accepts every truco.",
    ),
  },
  {
    id: "leadHigh",
    name: l("Abrir sin mostrar la mejor", "Opening without showing its best"),
    instead: l(
      "Sin ella: abre siempre con la carta más alta.",
      "Without it: always opens with its highest card.",
    ),
  },
  {
    id: "leadLow",
    name: l("Abrir con la única buena", "Opening with its only good card"),
    instead: l(
      "Sin ella: abre siempre con la carta más baja.",
      "Without it: always opens with its lowest card.",
    ),
  },
  {
    id: "secondHigh",
    name: l("La carnada", "The bait"),
    instead: l(
      "Sin ella: si ganó la primera, sale con la más alta.",
      "Without it: after winning the first ronda it leads its higher card.",
    ),
  },
  {
    id: "tie",
    name: l("Empardar con una brava guardada", "Tying with a brava in hand"),
    instead: l(
      "Sin ella: gana la primera siempre que puede.",
      "Without it: wins the first ronda whenever it can.",
    ),
  },
  {
    id: "envidoFirst",
    name: l("Contestar el truco con envido", "Answering truco with envido"),
    instead: l("Sin ella: contesta solo el truco.", "Without it: only answers the truco."),
  },
  {
    id: "real",
    name: l("Real envido en vez de envido", "Real envido instead of envido"),
    instead: l("Sin ella: canta envido.", "Without it: sings envido."),
  },
  {
    id: "wait",
    name: l("Callar un tanto alto siendo mano", "Keeping quiet about a high tanto as mano"),
    instead: l(
      "Sin ella: con 27 o más canta real envido de entrada.",
      "Without it: with 27 or more it sings real envido at once.",
    ),
  },
  {
    id: "mazo",
    name: l("Irse al mazo", "Going to the mazo"),
    instead: l("Sin ella: juega todas las manos.", "Without it: plays every mano out."),
  },
  {
    id: "memory",
    name: l("Acordarse del rival", "Remembering the rival"),
    instead: l(
      "Sin ella: olvida cómo juega el rival en cada mano.",
      "Without it: forgets how the rival plays every mano.",
    ),
  },
];
