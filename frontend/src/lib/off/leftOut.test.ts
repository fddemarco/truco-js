// @vitest-environment node
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { LEFT_OUT, swaps } from "../../../scripts/left-out.ts";

const lib = join(process.cwd(), "src/lib");
const features = (app: boolean) => ({ accounts: { app }, online: { app: false } });

it("swaps only the files of what is off, for ones that are there", () => {
  const off = swaps(lib, features(false));
  for (const [file, other] of off)
    expect([existsSync(file), existsSync(other)]).toEqual([true, true]);
  expect(off.has(join(lib, "account/SignIn.svelte"))).toBe(true);
  expect(swaps(lib, features(true)).has(join(lib, "account/SignIn.svelte"))).toBe(false);
  const retired = { ...features(true), accounts: { app: true, deprecated: true } };
  expect(swaps(lib, retired).size).toBe(off.size);
});

it("names features that are flags", () => {
  const { features } = JSON.parse(readFileSync(join(lib, "published.json"), "utf8"));
  expect(Object.keys(features)).toEqual(expect.arrayContaining(Object.keys(LEFT_OUT)));
});
