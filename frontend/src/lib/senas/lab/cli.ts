/**
 * `pnpm senas`: measure seña detectors on recorded traces (Node only, never imported by the
 * app). Traces come from `/lab/senas` ("Grabar sesión", then "Descargar").
 *
 *   pnpm senas info <trace...>
 *   pnpm senas eval <trace or dir...> [--detectors blendshapes,geometry,learned]
 *     [--uncalibrated] [--smooth 0.5] [--hold 250] [--only sena_05,ceno]
 *     [--hypothesis "..."] [--no-log]
 *
 * `eval` prints a table per detector and appends the run (hypothesis first) to
 * `notebook/experiments.md`.
 */
import { execSync } from "node:child_process";
import { appendFileSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, join } from "node:path";
import { DETECTORS, type DetectorKind } from "../detectors.ts";
import { evaluate, optionsLabel, resultTable, type EvalOptions } from "../evaluate.ts";
import { isGesture, type Gesture } from "../gestures.ts";
import { decodeTrace, type Trace } from "../trace.ts";

const NOTEBOOK = new URL("../notebook/experiments.md", import.meta.url);

function args(argv: string[]) {
  const flags: Record<string, string> = {};
  const rest: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const next = argv[i + 1];
      if (next === undefined || next.startsWith("--")) flags[a.slice(2)] = "1";
      else flags[a.slice(2)] = argv[++i];
    } else rest.push(a);
  }
  return { flags, rest };
}

function traceFiles(paths: string[]): string[] {
  return paths.flatMap((p) =>
    statSync(p).isDirectory()
      ? readdirSync(p)
          .filter((f) => f.endsWith(".senas.json.gz") || f.endsWith(".senas.json"))
          .sort()
          .map((f) => join(p, f))
      : [p],
  );
}

async function load(files: string[]): Promise<Trace[]> {
  return Promise.all(files.map(async (f) => decodeTrace(new Uint8Array(readFileSync(f)))));
}

function info(trace: Trace, file: string): string {
  const frames = trace.frames.length;
  const faces = trace.frames.filter((f) => f.bs).length;
  const secs = frames ? (trace.frames[frames - 1].t - trace.frames[0].t) / 1000 : 0;
  const withLm = trace.frames.filter((f) => f.lm).length;
  const withCrops = trace.frames.filter((f) => f.mouth && f.nose).length;
  const targets = [...new Set(trace.segments.map((s) => s.target))];
  return [
    `${basename(file)}: recorded ${trace.recordedAt}${trace.note ? ` (${trace.note})` : ""}`,
    `  ${frames} frames, ${secs.toFixed(0)} s, ${(frames / Math.max(1, secs)).toFixed(1)} fps, face in ${Math.round((100 * faces) / Math.max(1, frames))}%, landmarks ${withLm}, crops ${withCrops}`,
    `  ${trace.view.w}x${trace.view.h}, mirror ${trace.mirror}, ${trace.delegate ?? "?"}; ${trace.segments.length} prompts, reps ${new Set(trace.segments.map((s) => s.rep)).size}: ${targets.join(" ")}`,
  ].join("\n");
}

function gitRev(): string {
  try {
    return execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim();
  } catch {
    return "?";
  }
}

async function main() {
  const [cmd, ...argv] = process.argv.slice(2);
  const { flags, rest } = args(argv);
  if (!cmd || !rest.length || !["info", "eval"].includes(cmd)) {
    console.log("usage: pnpm senas info|eval <trace or dir...> [flags] (see lab/cli.ts)");
    process.exit(cmd ? 1 : 0);
  }
  const files = traceFiles(rest);
  const traces = await load(files);
  if (cmd === "info") {
    traces.forEach((t, i) => console.log(info(t, files[i])));
    return;
  }
  const kinds = (flags.detectors?.split(",") ?? [...DETECTORS]) as DetectorKind[];
  for (const k of kinds) if (!DETECTORS.includes(k)) throw new Error(`unknown detector ${k}`);
  const only = flags.only?.split(",").filter((g): g is Gesture => isGesture(g));
  const calibrated = !flags.uncalibrated;
  const sections: string[] = [];
  for (const kind of kinds) {
    if (kind === "learned" && !calibrated) continue;
    const options: EvalOptions = {
      kind,
      calibrated,
      smooth: flags.smooth ? Number(flags.smooth) : 0,
      holdMs: flags.hold ? Number(flags.hold) : undefined,
      candidates: only,
    };
    const t0 = performance.now();
    const r = evaluate(traces, options);
    const label = `${optionsLabel(options)}${r.inSample ? " (in sample: one repetition)" : ""}`;
    const table = resultTable(r);
    console.log(`\n${label} — ${((performance.now() - t0) / 1000).toFixed(1)} s\n${table}`);
    sections.push(`**${label}**\n\n${table}`);
  }
  if (!flags["no-log"]) {
    const entry = [
      `\n## ${new Date().toISOString().slice(0, 16).replace("T", " ")} · ${gitRev()}`,
      "",
      `Hypothesis: ${flags.hypothesis ?? "(none given)"}`,
      "",
      `Traces: ${files.map((f) => basename(f)).join(", ")}`,
      "",
      sections.join("\n\n"),
      "",
      "Verdict: ",
      "",
    ].join("\n");
    appendFileSync(NOTEBOOK, entry);
    console.log(`\nlogged to ${NOTEBOOK.pathname}`);
  }
}

await main();
