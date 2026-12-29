import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { DeepNet, INPUTS, MOVES, Sparse, type Shape } from "../bots/deep.ts";
import { SHARED_INPUTS } from "../bots/teamdeep.ts";
import { Rng } from "../sim/rng.ts";
import { useSimd } from "./netSimd.ts";

afterEach(() => useSimd(false));

function inputs(rng: Rng, size: number): Sparse {
  const x = new Sparse(size);
  for (let i = 0; i < size; i++) if (rng.next() < 0.1) x.add(i, rng.next() < 0.5 ? 1 : rng.next());
  return x;
}

/** What a net gives over some positions, its weights moving halfway, and the gradient. */
function run(shape: Shape, simd: boolean): Float32Array[] {
  useSimd(simd);
  const rng = new Rng(5);
  const net = new DeepNet(shape).init(rng);
  let g = new Float32Array(net.w.length);
  const out = [g];
  for (let k = 0; k < 60; k++) {
    if (k === 30) {
      net.settle(g);
      for (let i = 0; i < net.w.length; i++) net.w[i] -= 0.1 * g[i];
      net.changed();
      g = new Float32Array(net.w.length);
      out.push(g);
    }
    const x = inputs(rng, shape.inputs ?? INPUTS);
    const mask = Uint8Array.from({ length: MOVES }, (_, a) =>
      a === 0 || rng.next() < 0.5 ? 1 : 0,
    );
    const p = new Float32Array(MOVES);
    net.forward(x, null, mask, p);
    net.backward(
      x,
      null,
      p.map((v) => v - rng.next()),
      g,
      null,
    );
    out.push(p, net.logits.slice());
  }
  net.settle(g);
  return out;
}

describe("the SIMD passes", () => {
  it("are compiled to a module that needs nothing from outside", () => {
    // Read here too, so that CI runs these tests when only the .wasm changes.
    const here = import.meta.url;
    const wasm = new WebAssembly.Module(readFileSync(new URL("./netSimd.wasm", here)));
    expect(WebAssembly.Module.imports(wasm)).toEqual([]);
  });

  it.each<[string, Shape]>([
    ["the team nets", { hidden: 32, history: "stats", inputs: SHARED_INPUTS }],
    ["the 1 v 1 champion's", { hidden: 128, history: "stats" }],
    ["a width that isn't a multiple of 4", { hidden: 26, history: "stats" }],
  ])("give the same as TypeScript's, to the last bit: %s", (_, shape) => {
    expect(run(shape, true)).toEqual(run(shape, false));
  });
});
