import * as THREE from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const ratios = vi.hoisted(() => [] as number[]);
vi.mock("three", async (original) => {
  class WebGLRenderer {
    setPixelRatio(ratio: number) {
      ratios.push(ratio);
    }
    setSize() {}
    render() {}
    dispose() {}
  }
  return { ...(await original<typeof THREE>()), WebGLRenderer };
});
import { LIGHT, Surface } from "./light";
import { Stage } from "./stage";

/** The shaders three.js would compile for `material`. */
function shaders(material: Surface) {
  const { basic } = THREE.ShaderLib;
  const shader = { ...basic, uniforms: {} } as unknown as THREE.WebGLProgramParametersWithUniforms;
  material.onBeforeCompile(shader);
  return shader;
}

describe("the faked light", () => {
  // three.js may rename a part of its shaders, and a replacement that finds nothing says nothing.
  it("finds its place in three.js's shaders", () => {
    const { vertexShader, fragmentShader, uniforms } = shaders(new Surface());
    expect(vertexShader).toContain("vec3 restOf(vec3 n)");
    expect(vertexShader).toContain("vRest = restOf(n)");
    expect(fragmentShader).toContain("uniform float power;");
    expect(fragmentShader).toContain("lampLight * lit + rest");
    expect(fragmentShader).not.toContain("outgoingLight = reflectedLight");
    expect(uniforms.power).toBe(LIGHT.power);
  });

  it("shines only on what is smooth, and a copy shines the same", () => {
    expect(new Surface({ roughness: 1 }).defines).toBeUndefined();
    const metal = new Surface({ roughness: 0.3, metalness: 1, glow: "#ff0000" });
    const copy = metal.clone();
    expect(copy.defines).toEqual({ GLOSS: "" });
    expect([copy.roughness, copy.metalness, copy.glow.getHex()]).toEqual([0.3, 1, 0xff0000]);
  });
});

describe("a device that can't keep up", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("devicePixelRatio", 2);
    const brush: unknown = new Proxy({} as Record<string | symbol, unknown>, {
      get: (own, name) => own[name] ?? (() => brush),
      set: (own, name, value) => ((own[name] = value), true),
    });
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(brush as never);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  /** A table that moves for two seconds, with a frame every `ms`. */
  async function run(ms: number): Promise<number[]> {
    ratios.length = 0;
    let now = 0;
    vi.stubGlobal("requestAnimationFrame", (f: (now: number) => void) =>
      setTimeout(() => f((now += ms)), ms),
    );
    vi.stubGlobal("cancelAnimationFrame", clearTimeout);
    const canvas = document.createElement("canvas");
    Object.defineProperties(canvas, { clientWidth: { value: 390 }, clientHeight: { value: 800 } });
    const stage = new Stage(canvas, () => ({ top: 0, right: 0, bottom: 0, left: 0 }));
    void stage.wait(2);
    await vi.advanceTimersByTimeAsync(3000);
    stage.dispose();
    return [...ratios];
  }

  it("gets fewer pixels, and so do the tables after", async () => {
    expect(await run(16)).toEqual([2]);
    const late = await run(40);
    expect(late[0]).toBe(2);
    expect(late.at(-1)).toBe(0.7);
    expect(late.length).toBeLessThanOrEqual(4);
    expect(await run(16)).toEqual([0.7]);
  });
});
