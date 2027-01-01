/**
 * Holds `referee.ts` against the partidos of `games.py` (stdin), and the other way round: it must
 * agree with the engine on all of them, and catch each of the mistakes planted in their logs.
 */
import { createInterface } from "node:readline";
import { judge } from "./referee.ts";

const copy = (x) => structuredClone(x);
/** The mistakes an engine could make: each changes one line of the log, or returns false. */
const MISTAKES = {
  "a wrong envido": (es) => {
    const e = es.find((e) => e.event === "game.envido_resolved");
    return e && (e.fields.points += 1);
  },
  "a wrong mano": (es) => {
    const e = es.find((e) => e.event === "game.mano_finished");
    const [a, b] = JSON.parse(e.fields.points);
    e.fields.points = JSON.stringify([b + 1, a]);
    return true;
  },
  "a wrong scoreboard": (es) => {
    const e = es.filter((e) => e.event === "game.mano_finished").at(1);
    if (!e) return false;
    const [a, b] = JSON.parse(e.fields.score);
    return (e.fields.score = JSON.stringify([a ? a - 1 : 1, b]));
  },
  "a wrong flor": (es) => {
    const e = es.find((e) => e.event === "game.flor_resolved");
    return e && (e.fields.points += 1);
  },
  "an envido to who had less": (es) => {
    const e = es.find((e) => e.event === "game.envido_resolved" && e.fields.accepted);
    return e && ((e.fields.winner_seat = (e.fields.winner_seat + 1) % 2), true);
  },
  "a turn out of order": (es) => {
    const e = es.find((e) => e.event === "game.action" && e.fields.kind === "jugar");
    return e && ((e.fields.seat = (e.fields.seat + 1) % 2), true);
  },
  "a card twice": (es) => {
    const at = es.findIndex((e, i) => e.fields.card && es[i + 1]?.fields.card);
    return at >= 0 && (es[at + 1].fields.card = es[at].fields.card);
  },
  "the wrong dealer": (es) => {
    const e = es.filter((e) => e.event === "game.dealt").at(1);
    return e && ((e.fields.dealer = es.find((e) => e.event === "game.dealt").fields.dealer), true);
  },
  // What only the interactive has.
  "a reclamo judged wrong": (es) => {
    const e = es.find((e) => e.event === "game.reclamo");
    return e && ((e.fields.upheld = !e.fields.upheld), true);
  },
  "a pardon from who asked for it": (es) => {
    const e = es.find((e) => e.fields.kind === "aceptar_perdon");
    return e && ((e.fields.seat = (e.fields.seat + 1) % 2), true);
  },
  "a tanto out of turn": (es) => {
    const e = es.find((e) => e.fields.kind === "declarar");
    return e && ((e.fields.seat = (e.fields.seat + 1) % 2), true);
  },
  "a warning for nothing": (es) => {
    const at = es.findIndex((e) => e.event === "game.interference");
    return at >= 0 && es.splice(at - 1, 1);
  },
  "a card with a canto to answer": (es) => {
    // The quiero to a truco in turn comes after the card that followed it.
    const at = es.findIndex(
      (e, i) =>
        es[i - 1]?.fields.kind === "jugar" &&
        es[i - 1].fields.seat !== e.fields.seat &&
        e.fields.kind === "truco" &&
        es[i + 1]?.fields.kind === "quiero" &&
        es[i + 2]?.fields.kind === "jugar" &&
        es[i + 2].fields.seat === e.fields.seat,
    );
    if (at < 0) return false;
    [es[at + 1], es[at + 2]] = [es[at + 2], es[at + 1]];
    return true;
  },
};

let [partidos, manos, bad] = [0, 0, 0];
const kinds = {}; // manos of each size and version
const planted = Object.fromEntries(Object.keys(MISTAKES).map((m) => [m, [0, 0]]));
for await (const line of createInterface({ input: process.stdin })) {
  const { seed, format, rules, entries } = JSON.parse(line);
  partidos++;
  const ended = entries.filter((e) => e.event === "game.mano_finished").length;
  manos += ended;
  kinds[format.replace(/ \w+/, "")] = (kinds[format.replace(/ \w+/, "")] ?? 0) + ended;
  const wrong = judge(entries, rules);
  if (wrong.length && ++bad <= 10)
    console.log(`seed ${seed} (${format}, to ${rules.target}): ${wrong[0]}`);
  for (const [name, plant] of Object.entries(MISTAKES)) {
    const broken = copy(entries);
    if (!plant(broken)) continue;
    planted[name][0]++;
    if (judge(broken, rules).length) planted[name][1]++;
  }
}
console.log(`${partidos} partidos, ${manos} manos: they disagree on ${bad} partidos`);
console.log(`  ${Object.entries(kinds).sort().map(([k, n]) => `${k} ${n}`).join(", ")}`); // prettier-ignore
let missed = 0;
for (const [name, [made, caught]] of Object.entries(planted)) {
  console.log(`  ${name}: caught ${caught} of ${made}`);
  missed += made - caught;
}
process.exitCode = partidos && !bad && !missed ? 0 : 1;
