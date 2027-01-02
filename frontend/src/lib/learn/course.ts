/**
 * The tutorial kit any game can use: a course is a list of levels, each a few steps (reading,
 * a question with options, or a number to type) and a practice game at the end. A game writes
 * only its levels, with answers computed by its own rules where a rule decides them (`answer`
 * checks that exactly one option is right), and the kit plays them (`LessonPlayer`, `Course`).
 * Truco's learning tree (`$lib/tutorial`) is older and richer; it stays its own.
 */
import { t } from "$lib/i18n.svelte";
import type { Component } from "svelte";
import type { Character } from "$lib/avatar/avatar";
import { cardName } from "$lib/cardText";
import { type Suit } from "$lib/cards";
import type { Locale } from "$lib/i18n.svelte";

export type Text = Record<Locale, string>;
export const l = (es: string, en: string): Text => ({ es, en });

/** A card on screen: a Spanish card, or a joker (suit `joker`, number 1 or 2). */
export interface Card {
  number: number;
  suit: string;
}

const SUITS: Record<string, string> = { o: "coin", c: "cup", e: "sword", b: "club" };

/** Cards from codes: `7o 12e 1b`, and `J1` / `J2` for the jokers. */
export function cards(codes: string): Card[] {
  return codes
    .split(/\s+/)
    .filter(Boolean)
    .map((code) => {
      const joker = code.match(/^J([12])$/);
      if (joker) return { number: Number(joker[1]), suit: "joker" };
      const m = code.match(/^(1[0-2]|[1-9])([ocebOCEB])$/);
      if (!m) throw new Error(`bad card code ${code}`);
      return { number: Number(m[1]), suit: SUITS[m[2].toLowerCase()] };
    });
}

export const cardLabel = (c: Card) =>
  c.suit === "joker" ? t("card.joker") : cardName(c.number, c.suit as Suit);

/** A row of cards with a caption above it (the table, your hand, a game...). */
export interface CardRow {
  caption?: Text;
  cards: Card[];
}

/** Anything a game draws in its lessons besides cards (tiles, a small board): its component. */
export interface Figure {
  component: Component<any>;
  props: Record<string, unknown>;
}

/** An answer: words, cards or the game's own figure (`text` then names it). */
export interface Option {
  text?: Text;
  cards?: Card[];
  figure?: Figure;
}

export type Step =
  | { kind: "info"; title: Text; body: Text; rows?: CardRow[]; figure?: Figure }
  | {
      kind: "choice";
      prompt: Text;
      rows?: CardRow[];
      figure?: Figure;
      options: Option[];
      /** The right option's index. */
      answer: number;
      explain: Text;
    }
  | {
      kind: "number";
      prompt: Text;
      rows?: CardRow[];
      figure?: Figure;
      answer: number;
      explain: Text;
    };

/** A seat of a practice table: the learner (`human`) or a bot. */
export interface PracticeSeat {
  kind: "human" | "bot" | "client_bot";
}

/**
 * A game against bots to try a level out: the game's create route and its body for the
 * learner's name and character (one `human` seat, the rest bots), played on this device.
 */
export interface TablePractice {
  path: string;
  body: (me: { name: string; character: Character | null }) => { seats: PracticeSeat[] };
}

/** A one-player game's practice: the page that starts it. */
export interface SoloPractice {
  href: string;
}

export type Practice = TablePractice | SoloPractice;

export interface Level {
  id: string;
  title: Text;
  summary: Text;
  steps: Step[];
  practice: Practice;
}

/** What a path of levels needs: a game's lessons can be played in some other way than steps. */
export interface LearnPath {
  /** The game's id, which keys the progress on this device. */
  game: string;
  /** Its home, e.g. `/escoba`: lessons live under `<base>/learn`. */
  base: string;
  /** A line on what the course teaches. */
  intro: Text;
  levels: Pick<Level, "id" | "title" | "summary">[];
}

export interface Course extends LearnPath {
  levels: Level[];
}

/**
 * The index of the one option `right` accepts. Throws when none or several are right, so a
 * lesson whose answer the rules don't single out fails its tests instead of misleading.
 */
export function answer<T>(options: T[], right: (option: T) => boolean): number {
  const hits = options.flatMap((o, i) => (right(o) ? [i] : []));
  if (hits.length !== 1) throw new Error(`${hits.length} right options, expected one`);
  return hits[0];
}

export const isQuestion = (step: Step) => step.kind !== "info";

export const levelOf = (course: Course, id: string) => course.levels.find((x) => x.id === id);

/** The index of the option with the lowest score; throws on a tie, as `answer` does. */
export function lowest<T>(options: T[], score: (option: T) => number): number {
  const scores = options.map(score);
  const min = Math.min(...scores);
  return answer(scores, (s) => s === min);
}
