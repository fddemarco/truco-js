/**
 * A person (or an agent) against a bot, one move per command (`pnpm lab human ...`), seeing
 * only what a player at the table would: their own cards, the cards played, what was sung and
 * the tantos said aloud. The rival's hidden cards are never printed while the partido runs.
 *
 * A game is a seed and the player's moves (`notebook/human/<slug>.json`): every command replays
 * it from the start, so the bot (deterministic for a seed) answers the same way each time. When
 * the partido ends the file gets the whole record, in the golden games' per-mano shape (dealer,
 * every hand, every move as `[seat, code]`), so the lab can replay it, and `review` can show
 * both hands, what the champion would have played in the player's seat, and what the same mano
 * would have scored with the champion there instead.
 */

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as A from "../sim/actions.ts";
import { cardName } from "../sim/cards.ts";
import { Duel, logAction, logSeat, NOBODY, PARDA } from "../sim/duel.ts";
import { Partido } from "../sim/partido.ts";
import { mix, Rng } from "../sim/rng.ts";
import { build, Observation, observe, type BotSpec } from "../bots/index.ts";
import { nameOf, resolve } from "./catalog.ts";

export const HUMAN_DIR = fileURLToPath(new URL("../notebook/human/", import.meta.url));

/** One mano as played: the golden games' shape. */
export type ManoRecord = {
  dealer: number;
  cards: number[][];
  steps: [number, number][];
  score: [number, number];
};

export type HumanGame = {
  slug: string;
  /** The rival, as `resolve` names it, and its spec when the game started. */
  bot: string;
  spec: BotSpec;
  seed: number;
  target: number;
  /** The player's seat (0 or 1); the bot has the other. */
  seat: number;
  /** The player's moves, in order (sim codes). */
  moves: number[];
  started: string;
  /** Once the partido is over: the winner's seat, the final score and every mano. */
  winner?: number;
  score?: [number, number];
  manos?: ManoRecord[];
};

/** Where a replay stopped: waiting for the player (`duel`), or the partido is over. */
export type Replay = {
  partido: Partido;
  duel: Duel | null;
  manos: ManoRecord[];
  /** Lines from the player's side of the table, each tagged with the moves made before it. */
  lines: { after: number; text: string }[];
};

export function moveName(action: number): string {
  return A.actionName(action, cardName);
}

/** A move typed by the player: a card (`7-oro`), a canto (`truco`, `quiero`, `mazo`...). */
export function parseMove(text: string, legal: ArrayLike<number>, n: number): number {
  const t = text.trim().toLowerCase().replace(/ /g, "_");
  const alias: Record<string, string> = { mazo: "me_voy_al_mazo", real: "real_envido" };
  const want = alias[t] ?? t;
  for (let i = 0; i < n; i++) if (moveName(legal[i]) === want) return legal[i];
  const names = Array.from({ length: n }, (_, i) => moveName(legal[i]));
  throw new Error(`not a legal move: ${text} (legal: ${names.join(", ")})`);
}

function dealerOf(seed: number): number {
  return mix(seed, 2) & 1;
}

/** Replays a game's moves against its bot, stopping at the player's next turn. */
export function replay(g: HumanGame): Replay {
  const bot = build(g.spec);
  bot.reset?.();
  const rng = new Rng(mix(g.seed, 1));
  const obs = new Observation();
  const p = new Partido(g.target, dealerOf(g.seed));
  const manos: ManoRecord[] = [];
  const lines: Replay["lines"] = [];
  const me = g.seat;
  const who = (s: number) => (s === me ? "you" : g.bot);
  let made = 0;
  const say = (text: string) => lines.push({ after: made, text });
  const legal = new Int8Array(A.MAX_LEGAL);
  for (let k = 0; !p.finished; k++) {
    const d = p.deal(new Rng(mix(g.seed, k, 3)));
    const rec: ManoRecord = {
      dealer: p.dealer,
      cards: [0, 1].map((s) => [...d.dealt.slice(s * 3, s * 3 + 3)]),
      steps: [],
      score: [0, 0],
    };
    manos.push(rec);
    say(
      `--- mano ${k + 1}: you ${p.score[me]} - ${p.score[1 - me]} ${g.bot}, ` +
        `${d.mano === me ? "you are mano" : `${g.bot} is mano`}`,
    );
    say(`your cards: ${mine(d, me)} (tanto ${d.tantoOf(me)})`);
    while (!d.finished) {
      const s = d.toAct;
      let a: number;
      if (s === me) {
        if (made >= g.moves.length) return { partido: p, duel: d, manos, lines };
        const n = d.legal(legal);
        a = g.moves[made];
        if (!legal.slice(0, n).includes(a)) {
          throw new Error(`move ${made + 1} (${moveName(a)}) is not legal here`);
        }
        made++;
      } else a = bot.act(observe(d, s, obs), rng);
      const before = d.rondas;
      const settled = d.envidoDone;
      d.apply(a);
      rec.steps.push([s, a]);
      say(`  ${who(s)}: ${moveName(a)}`);
      if (d.rondas > before) say(`  ${rondaText(d, before, me, g.bot)}`);
      if (!settled && d.envidoDone) say(`  ${envidoText(d, me, g.bot)}`);
    }
    say(`  mano over: you +${d.points[me]}, ${g.bot} +${d.points[1 - me]}`);
    p.close();
    rec.score = [p.score[0], p.score[1]];
  }
  say(`=== partido over: ${p.winner === me ? "you win" : `${g.bot} wins`} ${scoreText(p, me)}`);
  return { partido: p, duel: null, manos, lines };
}

function mine(d: Duel, me: number): string {
  const cards: string[] = [];
  for (let i = me * 3; i < me * 3 + 3; i++) if (d.hand[i] >= 0) cards.push(cardName(d.hand[i]));
  return cards.join(" ");
}

function rondaText(d: Duel, ronda: number, me: number, bot: string): string {
  const r = d.results[ronda];
  const res = r === PARDA ? "parda" : r === me ? "you win it" : `${bot} wins it`;
  return `ronda ${ronda + 1}: ${res}`;
}

function saidText(d: Duel, me: number, bot: string): string {
  const t = (s: number) => (d.said[s] < 0 ? "son buenas" : String(d.said[s]));
  return `you ${t(me)}, ${bot} ${t(1 - me)}`;
}

function envidoText(d: Duel, me: number, bot: string): string {
  const said = d.envidoAccepted ? ` (tantos said: ${saidText(d, me, bot)})` : "";
  return `envido: ${d.envidoTeam === me ? "you" : bot} +${d.envidoPoints}${said}`;
}

function scoreText(p: Partido, me: number): string {
  return `${p.score[me]}-${p.score[1 - me]}`;
}

/** What the player sees now: the score, their cards, this mano so far and the legal moves. */
export function status(g: HumanGame, r: Replay): string {
  const d = r.duel;
  if (!d) return r.lines[r.lines.length - 1].text;
  const me = g.seat;
  const out: string[] = [];
  const legal = new Int8Array(A.MAX_LEGAL);
  const n = d.legal(legal);
  out.push(
    `score: you ${d.liveScore(me)} - ${d.liveScore(1 - me)} ${g.bot} (to ${g.target})` +
      `, ${d.mano === me ? "you are mano" : `${g.bot} is mano`}`,
  );
  out.push(`your cards: ${mine(d, me)} (tanto ${d.tantoOf(me)})`);
  const table: string[] = [];
  for (let i = 0; i < d.rondas * 2 + d.inRonda; i++) {
    table.push(`${d.playedBy[i] === me ? "you" : g.bot} ${cardName(d.played[i])}`);
  }
  if (table.length) out.push(`played: ${table.join(", ")}`);
  const sung: string[] = [];
  for (let i = 0; i < d.logLen; i++) {
    const a = logAction(d.log[i]);
    if (!A.isPlay(a)) sung.push(`${logSeat(d.log[i]) === me ? "you" : g.bot} ${moveName(a)}`);
  }
  if (sung.length) out.push(`sung: ${sung.join(", ")}`);
  if (d.envidoDone) {
    out.push(
      `envido settled: ${d.envidoAccepted ? `querido, ${saidText(d, me, g.bot)}` : "no querido"}`,
    );
  }
  const pending = d.answerableChanter();
  if (pending !== NOBODY)
    out.push(`to answer: ${g.bot}'s ${d.answeringEnvido() ? "envido" : "truco"}`);
  out.push(`legal: ${Array.from({ length: n }, (_, i) => moveName(legal[i])).join(" | ")}`);
  return out.join("\n");
}

export function path(slug: string): string {
  return `${HUMAN_DIR}${slug}.json`;
}

export function load(slug: string): HumanGame {
  return JSON.parse(readFileSync(path(slug), "utf8"));
}

export function save(g: HumanGame): void {
  mkdirSync(HUMAN_DIR, { recursive: true });
  writeFileSync(path(g.slug), JSON.stringify(g, null, 1) + "\n");
}

/** Starts a game: a fresh seed nobody has seen, the player's seat drawn from it. */
export function start(slug: string, bot: string, target: number, seed?: number): HumanGame {
  if (existsSync(path(slug))) throw new Error(`${slug} exists`);
  const s = seed ?? Math.floor(Math.random() * 2 ** 31);
  const spec = resolve(bot);
  const g: HumanGame = {
    slug,
    bot: nameOf(spec),
    spec,
    seed: s,
    target,
    seat: mix(s, 4) & 1,
    moves: [],
    started: new Date().toISOString(),
  };
  save(g);
  return g;
}

/** Plays the player's move; the bot answers until the player's next turn. Returns the lines
 * since the move. */
export function move(g: HumanGame, text: string): string {
  if (g.winner !== undefined) throw new Error(`${g.slug} is over`);
  const r = replay(g);
  const d = r.duel!;
  const legal = new Int8Array(A.MAX_LEGAL);
  const n = d.legal(legal);
  g.moves.push(parseMove(text, legal, n));
  const next = replay(g);
  if (!next.duel) {
    g.winner = next.partido.winner;
    g.score = [next.partido.score[0], next.partido.score[1]];
    g.manos = next.manos;
  }
  save(g);
  const said = next.lines.filter((l) => l.after === g.moves.length).map((l) => l.text);
  return [...said, "", status(g, next)].join("\n");
}

/** Each mano with both hands; at the player's decisions, the champion's pick in their seat;
 * and the mano replayed with the champion in the player's seat, same cards and score. */
export function review(g: HumanGame, advisorName = "champion"): string {
  if (!g.manos) throw new Error(`${g.slug} isn't over`);
  const me = g.seat;
  const out: string[] = [
    `${g.slug}: you ${g.winner === me ? "won" : "lost"} ${g.score![me]}-${g.score![1 - me]} against ${g.bot}`,
  ];
  const advisor = build(resolve(advisorName));
  advisor.reset?.();
  const obs = new Observation();
  const aRng = new Rng(mix(g.seed, 7));
  let total = 0;
  let disagree = 0;
  let decisions = 0;
  let before: [number, number] = [0, 0];
  for (const [k, m] of g.manos.entries()) {
    const d = new Duel().deal(m.cards.flat(), 1 - m.dealer, before[0], before[1], g.target);
    out.push(
      `\nmano ${k + 1} (${before[me]}-${before[1 - me]}, ${d.mano === me ? "you mano" : "you pie"})` +
        `: you ${m.cards[me].map(cardName).join(" ")} (${d.tantoOf(me)})` +
        ` | ${g.bot} ${m.cards[1 - me].map(cardName).join(" ")} (${d.tantoOf(1 - me)})`,
    );
    const steps: string[] = [];
    for (const [s, a] of m.steps) {
      let note = "";
      if (s === me) {
        const pick = advisor.act(observe(d, s, obs), aRng);
        decisions++;
        if (pick !== a) {
          disagree++;
          note = ` [${advisorName}: ${moveName(pick)}]`;
        }
      }
      steps.push(`${s === me ? "you" : g.bot}:${moveName(a)}${note}`);
      d.apply(a);
    }
    out.push(`  ${steps.join("  ")}`);
    const net = d.points[me] - d.points[1 - me];
    const ghost = ghostNet(g, m, before, k);
    total += net - ghost;
    out.push(
      `  you net ${sign(net)}; ${advisorName} in your seat: ${sign(ghost)}` +
        (net !== ghost ? `  (${sign(net - ghost)})` : ""),
    );
    before = m.score;
  }
  out.push(
    `\nyour net points minus the ${advisorName}'s in your seat, mano by mano: ${sign(total)}` +
      `; you and the ${advisorName} disagreed on ${disagree} of your ${decisions} decisions`,
  );
  return out.join("\n");
}

/** The mano's net points for the player's seat with the champion playing it instead (fresh
 * bots: no memory of the partido). */
function ghostNet(g: HumanGame, m: ManoRecord, score: [number, number], k: number): number {
  const me = g.seat;
  const bots = [build(resolve("champion")), build(g.spec)];
  const rngs = [new Rng(mix(g.seed, k, 8)), new Rng(mix(g.seed, k, 9))];
  const d = new Duel().deal(m.cards.flat(), 1 - m.dealer, score[0], score[1], g.target);
  const obs = new Observation();
  while (!d.finished) {
    const s = d.toAct;
    const i = s === me ? 0 : 1;
    d.apply(bots[i].act(observe(d, s, obs), rngs[i]));
  }
  return d.points[me] - d.points[1 - me];
}

function sign(n: number): string {
  return n > 0 ? `+${n}` : String(n);
}

/** Every game played: won, lost, unfinished. */
export function stats(): string {
  if (!existsSync(HUMAN_DIR)) return "no games yet";
  const games = readdirSync(HUMAN_DIR)
    .filter((f) => f.endsWith(".json"))
    .map((f) => load(f.slice(0, -5)));
  const lines = games.map((g) => {
    const res =
      g.winner === undefined
        ? `in play (${g.moves.length} moves)`
        : `${g.winner === g.seat ? "won" : "lost"} ${g.score![g.seat]}-${g.score![1 - g.seat]}`;
    return `${g.slug}: vs ${g.bot}, ${res}`;
  });
  const done = games.filter((g) => g.winner !== undefined);
  const won = done.filter((g) => g.winner === g.seat).length;
  lines.push(`${won} won of ${done.length} finished`);
  return lines.join("\n");
}
