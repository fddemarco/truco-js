// @vitest-environment node
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { Rng } from "@games/lab/rng";
import { afterEach, describe, expect, it } from "vitest";
import { withLuck } from "$lib/local/game/luck";
import { Tables } from "$lib/local/game/tables";
import truco from "../offline";

/**
 * Whole matches that the Python session played, asked again of this engine: every answer and every
 * log line has to be the same (`experiments/golden_tables.py`, which says how to see what differs).
 * `GOLDEN=DIR` replays what that script wrote with `--full DIR`.
 */
type Asked = [
  waited: number,
  method: string,
  path: string,
  query: Record<string, string>,
  headers: Record<string, string>,
  body: unknown,
  hash: string,
];

const DIR = process.env.GOLDEN;
const GOLDEN = readFileSync(
  DIR ? `${DIR}/golden.jsonl` : new URL("./golden.jsonl", import.meta.url),
  "utf8",
)
  .trim()
  .split("\n")
  .map((line) => JSON.parse(line) as { seed: number; asked: Asked[] });

/** JSON with its keys in order. */
function sorted(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(sorted).join()}]`;
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  const keys = Object.keys(value).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${sorted((value as Record<string, unknown>)[k])}`).join()}}`;
}

/** Plays it all again; `restart`, closing the page every few requests. */
function replay({ seed, asked }: (typeof GOLDEN)[number], restart: number) {
  const rng = new Rng(seed);
  const logs: object[] = [];
  let now = 1_800_000_000_000;
  let given = 0;
  withLuck({
    rng: { random: () => rng.next(), below: (n) => rng.int(n) },
    now: () => now,
    token: () => `t${++given}`,
    log: (level, event, { reason: _, exc: __, ...fields }) =>
      logs.push({ ...fields, event, log_level: level === "warn" ? "warning" : level }),
  });
  const full = DIR && existsSync(`${DIR}/${seed}.json`);
  const answers = full ? JSON.parse(readFileSync(`${DIR}/${seed}.json`, "utf8")) : null;
  let tables = new Tables();
  tables.add(truco);
  let table: string | null = null;
  for (const [i, [waited, method, path, query, headers, body, hash]] of asked.entries()) {
    if (table && i % restart === restart - 1) {
      const data = tables.save(table);
      tables = new Tables();
      tables.add(truco);
      expect(tables.restore(table, data)).toBe(true);
    }
    now += waited;
    logs.length = 0;
    const sent = body === null ? null : JSON.stringify(body);
    const answer = tables.request({ method, path, query, headers, body: sent });
    table = answer.changed ?? table;
    const told = [answer.status, answer.status < 400 ? answer.body : null, answer.changed, logs];
    const text = sorted(told);
    if (createHash("sha1").update(text).digest("hex").slice(0, 10) === hash) continue;
    const where = `request ${i}: ${method} ${path} ${sent}`;
    if (answers) expect(JSON.parse(text), where).toEqual(answers[i]);
    expect.fail(`another answer to ${where}`);
  }
}

describe("the engine plays as the Python one", () => {
  afterEach(() => withLuck());

  it.each(GOLDEN.map((g) => [g.seed, g] as const))("match %i", (_, golden) => replay(golden, 7));
});
