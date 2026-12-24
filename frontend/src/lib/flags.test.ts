import { describe, expect, it } from "vitest";
import { FLAG_NAMES, preset, resolve } from "./flags";

const everything = Object.fromEntries(FLAG_NAMES.map((name) => [name, true]));

describe("the flags of a build", () => {
  it("never change in the user build, whatever is stored on the phone", () => {
    const flags = resolve({ developer: false, inApp: true }, everything);
    expect(flags).toEqual(preset("app"));
    expect(flags.online).toBe(false);
  });

  it("start in the site as its visitors have them, and change with what was chosen", () => {
    const site = { developer: true, inApp: false };
    expect(resolve(site, {})).toEqual(preset("site"));
    expect(resolve(site, { shop: true })).toEqual({ ...preset("site"), shop: true });
    expect(resolve(site, everything)).toEqual(everything);
  });

  it("ignore what isn't a flag or isn't yes or no", () => {
    const flags = resolve({ developer: true, inApp: false }, { shop: "yes", old: true });
    expect(flags).toEqual(preset("site"));
  });

  it("keep off in the developers' app what needs the server", () => {
    const flags = resolve({ developer: true, inApp: true }, everything);
    expect(flags).toEqual({ ...everything, online: false });
  });
});
