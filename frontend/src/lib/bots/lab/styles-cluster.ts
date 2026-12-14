// Unsupervised: do the memory features separate the pool's styles? k-means on the memory
// vector after a whole partido against the champion, then the purity of each cluster.
import { build } from "../bots/index.ts";
import { Observation, observe } from "../bots/obs.ts";
import { Memory, MEMORY } from "../bots/rl.ts";
import { resolve } from "./catalog.ts";
import { Partido } from "../sim/partido.ts";
import { Rng } from "../sim/rng.ts";
const names =
  "odds2-pool-1,smart-tuned-1,caller,sheriff,mentiroso,envidioso,prolijo,cauteloso,ahorrativo,random,maniac,scorekeeper,mirror".split(
    ",",
  );
const rng = new Rng(9);
const obs = new Observation();
const me = build(resolve("rl-maniac2-mem"));
const X: number[][] = [];
const Y: number[] = [];
for (let b = 0; b < names.length; b++) {
  const opp = build(resolve(names[b]));
  for (let g = 0; g < 300; g++) {
    const mem = new Memory();
    me.reset?.();
    opp.reset?.();
    const p = new Partido(30, g & 1);
    while (!p.finished) {
      const d = p.deal(rng);
      while (!d.finished) {
        const o = observe(d, d.toAct, obs);
        if (d.toAct === 0) mem.see(o);
        d.apply((d.toAct === 0 ? me : opp).act(o, rng));
      }
      p.close();
    }
    const x = new Float32Array(MEMORY);
    mem.write(x, 0);
    X.push([...x].slice(1, 5));
    Y.push(b);
  }
}
// k-means, k = names.length, a few restarts
const k = names.length;
let bestPur = 0;
for (let rs = 0; rs < 5; rs++) {
  let C = Array.from({ length: k }, () => X[rng.int(X.length)].slice());
  let lab = new Array(X.length).fill(0);
  for (let it = 0; it < 50; it++) {
    lab = X.map((x) => {
      let bi = 0,
        bd = Infinity;
      C.forEach((c, i) => {
        const dd = c.reduce((s, v, j) => s + (v - x[j]) ** 2, 0);
        if (dd < bd) {
          bd = dd;
          bi = i;
        }
      });
      return bi;
    });
    C = C.map((c, i) => {
      const m = X.filter((_, n) => lab[n] === i);
      return m.length ? c.map((_, j) => m.reduce((s, x) => s + x[j], 0) / m.length) : c;
    });
  }
  let pure = 0;
  const rows: string[] = [];
  for (let i = 0; i < k; i++) {
    const cnt = new Map<number, number>();
    lab.forEach((l, n) => l === i && cnt.set(Y[n], (cnt.get(Y[n]) ?? 0) + 1));
    const top = [...cnt].sort((a, b) => b[1] - a[1]);
    if (top.length) {
      pure += top[0][1];
      rows.push(
        `${top
          .slice(0, 3)
          .map(([y, c]) => `${names[y]}:${c}`)
          .join(" ")}`,
      );
    }
  }
  if (pure > bestPur) {
    bestPur = pure;
    console.log((pure / X.length).toFixed(3));
    console.log(rows.join("\n"));
  }
}
// nearest-centroid accuracy per style (supervised upper bound)
const cent = names.map((_, b) => {
  const m = X.filter((_, n) => Y[n] === b);
  return m[0].map((_, j) => m.reduce((s, x) => s + x[j], 0) / m.length);
});
let ok = 0;
X.forEach((x, n) => {
  let bi = 0,
    bd = Infinity;
  cent.forEach((c, i) => {
    const dd = c.reduce((s, v, j) => s + (v - x[j]) ** 2, 0);
    if (dd < bd) {
      bd = dd;
      bi = i;
    }
  });
  if (bi === Y[n]) ok++;
});
console.log("nearest-centroid accuracy", (ok / X.length).toFixed(3));
cent.forEach((c, i) => console.log(names[i].padEnd(14), c.map((v) => v.toFixed(2)).join(" ")));
