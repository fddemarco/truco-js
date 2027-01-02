/** Throughput of the sim core: random legal moves, one core. `pnpm lab:bench [seconds]` */
import { MAX_LEGAL } from "../sim/actions.ts";
import { Match } from "../sim/match.ts";
import { Rng } from "../sim/rng.ts";

const seconds = Number(process.argv[2] ?? 5);
const rng = new Rng(1);
const legal = new Int8Array(MAX_LEGAL);
let hands = 0;
let matches = 0;
let moves = 0;
const start = performance.now();
const until = start + seconds * 1000;
while (performance.now() < until) {
  for (let k = 0; k < 100; k++) {
    const p = new Match(30, k & 1);
    while (!p.finished) {
      const d = p.deal(rng);
      while (!d.finished) {
        d.apply(legal[rng.int(d.legal(legal))]);
        moves++;
      }
      p.close();
      hands++;
    }
    matches++;
  }
}
const s = (performance.now() - start) / 1000;
const rate = (x: number) => Math.round(x / s).toLocaleString("en");
console.log(
  `pica-pica: ${rate(hands)} hands/s, ${rate(matches)} matches/s, ${rate(moves)} moves/s`,
);
