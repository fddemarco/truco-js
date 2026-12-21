// @vitest-environment node
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// `pnpm import-art` runs in plain Node, without Vite's $lib alias or defines, and imports the
// deck and the avatars from src/lib. Run it for real (writing nothing) so a change there that
// only works under Vite fails here.
describe("pnpm import-art", () => {
  it("loads and scans assets/ under plain Node", () => {
    const script = fileURLToPath(new URL("../../scripts/import-art.mjs", import.meta.url));
    const run = spawnSync(process.execPath, [script, "--dry-run"], { encoding: "utf8" });
    expect(run.stderr).not.toMatch(/Error/);
    expect(run.status).toBe(0);
    expect(run.stdout).toMatch(/dry run: \d+ of \d+ image\(s\) have a source; nothing written/);
  }, 30_000);
});
