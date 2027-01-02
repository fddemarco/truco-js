/**
 * For the tests of the engines: whole matches that a game's Python session played, asked again of
 * its engine in TypeScript. Every answer and every log line has to be the same
 * (`experiments/golden_tables.py` records them).
 *
 * To see what differs, record with `--full DIR` and run the test with `GOLDEN=DIR`: it replays what
 * is there.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { Rng } from "@games/lab/rng";
import { afterEach, describe, expect, it } from "vitest";
import { withLuck } from "./luck";
import { Tables, type OfflineGame } from "./tables";

type Asked = [
  waited: number,
  method: string,
  path: string,
  query: Record<string, string>,
  headers: Record<string, string>,
  body: unknown,
  hash: string,
];
interface Golden {
  seed: number;
  asked: Asked[];
}

const DIR = process.env.GOLDEN;

/** JSON with its keys in order. */
function sorted(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(sorted).join()}]`;
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  const keys = Object.keys(value).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${sorted((value as Record<string, unknown>)[k])}`).join()}}`;
}

/** Where two answers start to differ, and what each has there: whole, they are too long to read. */
function difference(ours: unknown, theirs: unknown, at = ""): string | null {
  const [a, b] = [ours, theirs].map((v) => (v !== null && typeof v === "object" ? v : null));
  if (!a || !b) {
    const [x, y] = [ours, theirs].map((v) => JSON.stringify(v)?.slice(0, 300));
    return x === y ? null : `${at}: ${x}, and in Python ${y}`;
  }
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const found = difference(a[key as never], b[key as never], `${at}.${key}`);
    if (found) return found;
  }
  return null;
}

/** Plays it all again; `restart`, closing the page every few requests. */
function replay(entry: OfflineGame, { seed, asked }: Golden, restart: number) {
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
  tables.add(entry);
  let table: string | null = null;
  for (const [i, [waited, method, path, query, headers, body, hash]] of asked.entries()) {
    if (table && i % restart === restart - 1) {
      const data = tables.save(table);
      tables = new Tables();
      tables.add(entry);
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
    const differs = answers && difference(JSON.parse(text), answers[i]);
    expect.fail(`another answer to request ${i}: ${method} ${path} ${sent} ${differs ?? ""}`);
  }
}

/** `recorded`: the game's `golden.jsonl`. */
export function playsAsPython(entry: OfflineGame, recorded: string): void {
  const text = DIR ? readFileSync(`${DIR}/golden.jsonl`, "utf8") : recorded;
  const matches = text
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line) as Golden);
  describe(`${entry.id}'s engine plays as the Python one`, () => {
    afterEach(() => withLuck());

    it.each(matches.map((g) => [g.seed, g] as const))(
      "match %i",
      (_, golden) => replay(entry, golden, 7),
      30_000, // a long match takes seconds
    );
  });
}
