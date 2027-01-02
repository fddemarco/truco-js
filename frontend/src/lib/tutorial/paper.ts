/**
 * What the seminar's charts take from the paper about the bots
 * (`bots/notebook/research/2026-12-30-state-of-the-bots.md`), in shares and points. Nothing here is
 * worked out: `paper.test.ts` reads each number again from the paper's own tables, so change the
 * paper first. Its names are the keys of `learn.paper.*` in the messages.
 */

/** Table 3: points gained over the champion before, by what the network has (1 v 1). */
export const ABLATION = [
  { id: "old", pool: 3.6, heldOut: 5.4 },
  { id: "sees", pool: 5.9, heldOut: 20.4 },
  { id: "picks", pool: 9.7, heldOut: 24.3 },
  { id: "memory", pool: 10.2, heldOut: 23.1 },
  { id: "small", pool: 10.7, heldOut: 27.7 },
] as const;

/** Figure 2: matches won against rivals never met, by generation (3 v 3). */
export const GENERATIONS = {
  signals: [84.3, 88.6, 87.0, 85.2, 86.2, 88.5, 88.4, 88.7, 88.6],
  shared: [83.4, 91.8, 91.5, 91.8, 90.6, 91.1, 91.8],
};

/** Table 10: nats of error guessing the best card a partner has left. */
export const GUESSES = [
  { id: "out", rules: 2.33, itself: 2.35 },
  { id: "signals", rules: 1.95, itself: 2.03 },
  { id: "plays", rules: 1.87, itself: 1.96 },
] as const;

/** Table 13: the champion against its hunter, with one habit changed. */
export const ONE_HABIT = [
  { id: "none", wins: 26.9 },
  { id: "neverOpens", wins: 32.6 },
  { id: "acceptsFalta", wins: 65.7 },
  { id: "hunterNeverRaises", wins: 52.7 },
] as const;

/** Table 15: matches won by the row against the column (3 v 3 with signals). */
export const PLAYERS = [
  "gen9",
  "gen6",
  "gen2",
  "gen1",
  "hunter",
  "search",
  "tuned",
  "shover",
  "sheriff",
] as const;
export type Player = (typeof PLAYERS)[number];
export const MATCHES: (number | null)[][] = [
  [null, 52, 55, 64, 27, 80, 87, 88, 91],
  [48, null, 52, 64, 34, 76, 89, 88, 91],
  [45, 48, null, 77, 26, 84, 87, 87, 90],
  [36, 36, 23, null, 44, 66, 90, 86, 87],
  [73, 66, 74, 56, null, 56, 42, 44, 35],
  [20, 24, 16, 34, 44, null, 65, 66, 65],
  [13, 11, 13, 10, 58, 35, null, 62, 55],
  [12, 12, 13, 14, 56, 34, 38, null, 49],
  [9, 9, 10, 13, 65, 35, 45, 51, null],
];

/** The three that beat each other in a circle, and their table in shares. */
export const CIRCLE = ["gen9", "hunter", "tuned"] as const satisfies Player[];
export const CIRCLE_WINS: number[][] = CIRCLE.map((row) =>
  CIRCLE.map((column) => {
    const wins = MATCHES[PLAYERS.indexOf(row)][PLAYERS.indexOf(column)];
    return wins === null ? 0.5 : wins / 100;
  }),
);

/** Table 16 and section 12.3: what a fresh hunter wins (the mean of its runs). */
export const LEAGUE = [
  { id: "champion", runs: [72.6, 73.8, 73.6] },
  { id: "rule", runs: [70.1] },
  { id: "round1", runs: [64.9, 64.9] },
  { id: "round2", runs: [60.3] },
  { id: "round3", runs: [60.1] },
] as const;

/** Table 12 (points per match) and section 13 (points in six matches that people won). */
export const ORIGINS = {
  hunter: { envido: [18.3, 11.1], truco: [7.6, 7.4] },
  people: { envido: [93, 37], truco: [77, 78] },
} as const;
