/**
 * The arcade look's background: paint stirred slowly, drawn in a tiny WebGL canvas that the
 * page stretches with hard pixels. Few pixels and few frames on purpose: it runs behind a whole
 * game, so it must cost next to nothing. It says nothing about the game.
 */
import type { CardGame } from "./look.svelte";

/** Each game's paint: light, middle and dark. White text reads on all of them (paint.test.ts). */
export const PAINTS: Record<CardGame, readonly [string, string, string]> = {
  truco: ["#2b7564", "#1f5560", "#14313b"],
  escoba: ["#a8452f", "#7d3142", "#331a29"],
  chinchon: ["#8f5a1e", "#7a3f26", "#33201f"],
  conga: ["#7d4796", "#523579", "#241b3b"],
  chancho: ["#a8436f", "#77325f", "#301733"],
  casita: ["#336fa5", "#2b4c89", "#182441"],
  canasta: ["#3a5ba6", "#4b368a", "#1b1a3d"],
  poker: ["#a03636", "#63263f", "#281321"],
  solitario: ["#3f7a3d", "#276152", "#142f2b"],
};

/** The size of one painted pixel on the page, in CSS pixels, and the frames a second. */
export const PIXEL = 5;
const FPS = 12;

const VERTEX = "attribute vec2 at; void main() { gl_Position = vec4(at, 0.0, 1.0); }";
const FRAGMENT = `
precision highp float;
uniform vec2 size;
uniform float time;
uniform vec3 light, middle, dark;
void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * size) / min(size.x, size.y);
  // a slow turn, stronger near the middle, then the paint folded over itself
  float turn = 1.7 * exp(-1.3 * length(p)) + 0.02 * time;
  p = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * p * 2.2;
  for (float i = 1.0; i < 5.0; i += 1.0) {
    p.x += 0.62 / i * sin(i * 1.55 * p.y + 0.11 * time + i);
    p.y += 0.62 / i * cos(i * 1.55 * p.x - 0.09 * time);
  }
  float vein = 0.5 + 0.5 * sin(1.7 * p.x + 1.1 * p.y);
  // few flat tones instead of a gradient: it reads as paint
  float tone = floor(pow(vein, 0.8) * 6.0 + 0.5) / 6.0;
  vec3 paint = tone < 0.4 ? mix(dark, middle, tone / 0.4) : mix(middle, light, (tone - 0.4) / 0.6);
  vec2 edge = gl_FragCoord.xy / size - 0.5;
  paint *= 1.0 - 0.6 * dot(edge, edge);
  paint *= 1.0 - 0.07 * mod(floor(gl_FragCoord.y), 2.0); // the lines of an old screen
  gl_FragColor = vec4(paint, 1.0);
}`;

const rgb = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];

/**
 * Paints `canvas` until the returned function is called; null when the browser can't (the
 * canvas's own CSS background then stays). `still` paints one frame and again only on a resize.
 */
export function paint(
  canvas: HTMLCanvasElement,
  colours: readonly [string, string, string],
  still: boolean,
): (() => void) | null {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(program, "at");
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const [light, middle, dark] = colours.map(rgb);
  gl.uniform3f(uniform("light"), ...light);
  gl.uniform3f(uniform("middle"), ...middle);
  gl.uniform3f(uniform("dark"), ...dark);
  const size = uniform("size");
  const time = uniform("time");

  const draw = () => {
    gl.uniform1f(time, still ? 0 : performance.now() / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const fit = () => {
    canvas.width = Math.max(1, Math.ceil(window.innerWidth / PIXEL));
    canvas.height = Math.max(1, Math.ceil(window.innerHeight / PIXEL));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(size, canvas.width, canvas.height);
    draw();
  };
  fit();
  window.addEventListener("resize", fit);
  const timer = still ? 0 : window.setInterval(() => !document.hidden && draw(), 1000 / FPS);
  return () => {
    window.removeEventListener("resize", fit);
    window.clearInterval(timer);
  };
}
