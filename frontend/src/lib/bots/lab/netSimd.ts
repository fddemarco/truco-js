/**
 * The passes of a `DeepNet` in WASM SIMD (`netSimd.c`), for the lab's threads: most of the time
 * of a training goes on them. The browser's bots keep the TypeScript ones, which are quick
 * enough for one move and need no file.
 *
 * - The results are the same to the last bit (`netSimd.test.ts`), so a training with a seed
 *   learns the same net with either.
 * - Each net has an instance with its own copy of the weights: whoever changes them says so
 *   (`DeepNet.changed`). The gradient adds up in there too, until `DeepNet.settle`.
 * - After changing the C, `make net-simd` (it needs clang and lld).
 */

import { readFileSync } from "node:fs";
import { DeepNet, MOVES, type Passes, type Sparse } from "../bots/deep.ts";

type Exports = {
  memory: WebAssembly.Memory;
  __heap_base: WebAssembly.Global;
  forward(...at: number[]): void;
  backward(...at: number[]): void;
};

// Apart, or Vite takes the file for one the page loads.
const here = import.meta.url;
let compiled: WebAssembly.Module | null = null;

class SimdPasses implements Passes {
  private readonly wasm: Exports;
  private readonly hidden: number;
  private readonly w: Float32Array;
  private readonly g: Float32Array;
  private readonly at: Int32Array;
  private readonly value: Float32Array;
  private readonly offsets: Int32Array;
  /** h1, a2, h2, logits, dlogits, d1, d2. */
  private readonly s: Float32Array;
  private readonly logits: Float32Array;
  private readonly dlogits: Float32Array;

  constructor(net: DeepNet, inputs: number) {
    compiled ??= new WebAssembly.Module(readFileSync(new URL("./netSimd.wasm", here)));
    this.wasm = new WebAssembly.Instance(compiled).exports as unknown as Exports;
    const { memory } = this.wasm;
    const H = net.shape.hidden;
    this.hidden = H;
    const sizes = [net.w.length, net.w.length, inputs, inputs, 6, 5 * H + 2 * MOVES];
    const starts: number[] = [];
    let end = (this.wasm.__heap_base.value + 15) & ~15;
    for (const n of sizes) {
      starts.push(end);
      end = (end + n * 4 + 15) & ~15;
    }
    const missing = end - memory.buffer.byteLength;
    if (missing > 0) memory.grow(Math.ceil(missing / 65536));
    const floats = (k: number) => new Float32Array(memory.buffer, starts[k], sizes[k]);
    const ints = (k: number) => new Int32Array(memory.buffer, starts[k], sizes[k]);
    this.w = floats(0);
    this.g = floats(1);
    this.at = ints(2);
    this.value = floats(3);
    this.offsets = ints(4);
    this.s = floats(5);
    this.logits = this.s.subarray(3 * H, 3 * H + MOVES);
    this.dlogits = this.s.subarray(3 * H + MOVES, 3 * H + 2 * MOVES);
    const { w1, b1, w2, b2, wp, bp } = net.at;
    this.offsets.set([w1, b1, w2, b2, wp, bp]);
  }

  load(w: Float32Array): void {
    this.w.set(w);
  }

  private put(x: Sparse): void {
    const { at, value } = this;
    for (let k = 0; k < x.n; k++) {
      at[k] = x.at[k];
      value[k] = x.value[k];
    }
  }

  forward(x: Sparse, logits: Float32Array): void {
    this.put(x);
    const { w, at, value, offsets, s } = this;
    this.wasm.forward(
      w.byteOffset,
      at.byteOffset,
      value.byteOffset,
      x.n,
      offsets.byteOffset,
      s.byteOffset,
      this.hidden,
      MOVES,
    );
    for (let a = 0; a < MOVES; a++) logits[a] = this.logits[a];
  }

  backward(x: Sparse, dlogits: Float32Array): void {
    this.put(x);
    const { w, g, at, value, offsets, s } = this;
    for (let a = 0; a < MOVES; a++) this.dlogits[a] = dlogits[a];
    this.wasm.backward(
      w.byteOffset,
      g.byteOffset,
      at.byteOffset,
      value.byteOffset,
      x.n,
      offsets.byteOffset,
      s.byteOffset,
      this.hidden,
      MOVES,
    );
  }

  settle(g: Float32Array): void {
    for (let i = 0; i < g.length; i++) g[i] += this.g[i];
    this.g.fill(0);
  }
}

/** From now on, the nets of this thread that can use the SIMD passes do. */
export function useSimd(on = true): void {
  DeepNet.passes = on
    ? (net) => {
        const { hidden, history } = net.shape;
        // It reads no learned context, and takes the rows of the last layers in pairs.
        if (history !== "stats" || hidden % 2) return null;
        return new SimdPasses(net, net.at.b1 / hidden);
      }
    : null;
}
