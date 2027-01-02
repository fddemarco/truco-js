/**
 * The learning path: levels in five tiers (basic, intermediate, advanced, champion, seminar), in the
 * order they are best taken. Each is one part of the game in a few short steps. Text is inline
 * markdown with LaTeX math in `$…$` (displayed: `$$…$$`), rendered by `./markdown`. Lesson text
 * is game content in both languages (like the rulebook pages); answers are checked with
 * `./truco` (cards, rounds, tally, points), never hard-coded where a rule can compute them.
 *
 * How to write a step (`content.test.ts` checks what it can): one idea, in a few short
 * sentences, about the game and nothing else (not the app, how a number was measured or what
 * someone asked), and a picture or a chart instead of a list of numbers. The rule a step
 * teaches is cited in a comment, not in its text. The seminar has rules of its own (`./seminar`).
 */
import type { Format, RuleMode } from "$lib/api/client";
import type { Signal } from "$lib/avatar/avatar";
import { flags } from "$lib/flags";
import type { Locale } from "$lib/i18n.svelte";
import { ADVANCED } from "./advanced";
import { BASIC } from "./basic";
import { CHAMPION_LEVELS } from "./champion";
import { INTERMEDIATE } from "./intermediate";
import { SEMINAR } from "./seminar";
import type { EnvidoCall } from "./truco";

export type Text = Record<Locale, string>;

/** Who played a card or took a round, seen from the learner. */
export type Who = "you" | "partner" | "rival";

/** The chart a step can show, drawn by `TutorialStat`. */
export type StatKey =
  | "tallyChart"
  | "tallyRivals"
  | "openerLast"
  | "cardOdds"
  | "envidoPoints"
  | "trucoPoints"
  | "breakEven"
  | "needed"
  | "bluff"
  | "singValue"
  | "singMap"
  | "envidoOdds"
  | "score"
  | "equilibrium"
  | "habits"
  | "habitsStrong"
  | "rivals"
  | "hiddenDeals"
  | "rivalPrice"
  | "sampleSize"
  | "mirrorStep"
  | "generations"
  | "signal"
  | "faltaRaise"
  | "cycle"
  | PaperBar;

/** The seminar's charts of what was measured, and not worked out (`./paper`). */
export const PAPER_BARS = [
  "ablation",
  "guesses",
  "oneHabit",
  "matches",
  "league",
  "origins",
] as const;
export type PaperBar = (typeof PAPER_BARS)[number];

/** The path's tiers: the basics, then strategy and the full table, then theory, then what the
 * strongest bot does with it, and last the theory of all of it, for whoever finished the story. */
export type Tier = "basic" | "intermediate" | "advanced" | "champion" | "seminar";
export const TIERS: Tier[] = ["basic", "intermediate", "advanced", "champion", "seminar"];

export type Step =
  /** Reading: a title, a short text (inline markdown), and optionally cards, a signal or a chart. */
  | { kind: "info"; title: Text; body: Text; cards?: string; signal?: Signal; stat?: StatKey }
  /** Which card or team takes this round? (7.2, 7.3, 7.6) */
  | { kind: "round"; prompt?: Text; plays: [Who, string][]; explain: Text }
  /** Who takes the hand after these rounds? (7.6) */
  | { kind: "hand"; rounds: (Who | "tie")[]; takenBy: "you" | "rival"; explain: Text }
  /** What is this hand's tally? (11.1) */
  | { kind: "tally"; hand: string; explain?: Text }
  /** How many points does this envido chain give? (Annex B, 11.9) */
  | {
      kind: "envido";
      chain: EnvidoCall[];
      accepted: boolean;
      scores?: [number, number];
      explain: Text;
    }
  /** A situation with options; `cardOptions` offers cards from the hand instead of text. */
  | {
      kind: "choice";
      prompt: Text;
      hand?: string;
      table?: [Who, string][];
      signal?: Signal;
      options?: Text[];
      cardOptions?: string;
      answer: number;
      explain: Text;
    };

export interface Level {
  id: string;
  tier: Tier;
  /** The card it wears on the path: they climb in truco value, up to the top three top cards. The
   * seminar comes after the last card, so its classes have a number. */
  card?: string;
  /** Two or three words: it goes under a card. */
  title: Text;
  /** One line, shown only for the level that comes next. */
  summary: Text;
  steps: Step[];
  /** A game against bots to try it out, at the end of the level. With `rival` (a key of
   * `bots/roster.ts`) it is against that bot. */
  practice: { format: Format; mode: RuleMode; rival?: string };
}

export const EVERY_LEVEL: Level[] = [
  ...BASIC,
  ...INTERMEDIATE,
  ...ADVANCED,
  ...CHAMPION_LEVELS,
  ...SEMINAR,
];
/** The ones on the path: without the interactive mode, its lesson isn't there, and without the
 * story, which opens it, neither is the seminar. */
export const LEVELS: Level[] = EVERY_LEVEL.filter(
  (level) =>
    (flags.interactive || level.practice.mode === "strict") &&
    (flags.story || level.tier !== "seminar"),
);

export function levelById(id: string): Level | undefined {
  return LEVELS.find((level) => level.id === id);
}
