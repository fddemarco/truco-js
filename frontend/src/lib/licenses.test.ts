// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { packages, problem } from "../../scripts/licenses.mjs";

const all = packages();

describe("the licences of what ships", () => {
  it("lets us ship every package, and gives its notice", () => {
    expect(all.map(problem).filter(Boolean)).toEqual([]);
  });

  it("covers every dependency that isn't ours", () => {
    const { dependencies } = JSON.parse(readFileSync("package.json", "utf8"));
    const covered = all.map((p) => p.name.split(" ")[0]);
    const theirs = Object.keys(dependencies).filter(
      (name) => !dependencies[name].startsWith("workspace:"),
    );
    expect(covered).toEqual(expect.arrayContaining(theirs));
  });

  it("refuses a licence that would reach our code, and a package without its text", () => {
    const pkg = { name: "x 1.0.0", license: "MIT", text: "..." };
    expect(problem(pkg)).toBeNull();
    expect(problem({ ...pkg, license: "GPL-3.0-only" })).toContain("GPL-3.0-only");
    expect(problem({ ...pkg, text: "" })).toContain("no licence text");
  });
});
