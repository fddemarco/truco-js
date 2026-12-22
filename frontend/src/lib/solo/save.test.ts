import { afterEach, describe, expect, it } from "vitest";
import { soloSave } from "./save";

const parse = (raw: unknown) =>
  typeof raw === "object" && raw !== null && typeof (raw as { n?: unknown }).n === "number"
    ? (raw as { n: number })
    : null;

describe("soloSave", () => {
  afterEach(() => localStorage.clear());

  it("keeps a game's state, and forgets it when told", () => {
    const save = soloSave("demo", parse);
    expect(save.load()).toBeNull();
    save.save({ n: 3 });
    expect(soloSave("demo", parse).load()).toEqual({ n: 3 });
    save.clear();
    expect(save.load()).toBeNull();
  });

  it("keeps games, and a game's other entries, apart", () => {
    soloSave("a", parse).save({ n: 1 });
    soloSave("b", parse).save({ n: 2 });
    soloSave("a", parse, "records").save({ n: 3 });
    expect(soloSave("a", parse).load()).toEqual({ n: 1 });
    expect(soloSave("a", parse, "records").load()).toEqual({ n: 3 });
  });

  it("counts anything it can't read as missing", () => {
    localStorage.setItem("solo:demo", "{broken");
    expect(soloSave("demo", parse).load()).toBeNull();
    localStorage.setItem("solo:demo", '{"n":"three"}');
    expect(soloSave("demo", parse).load()).toBeNull();
  });
});
