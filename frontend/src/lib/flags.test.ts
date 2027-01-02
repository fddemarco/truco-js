// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import server from "./account/address.json";
import { FLAG_NAMES, FLAGS, resolve, type Flag } from "./flags";
import { emptyDraft, type Audience, type Draft, type Published } from "./published";

/** The real one: the tests' own is `published.fixture.ts`. */
const released = JSON.parse(readFileSync("src/lib/published.json", "utf8")) as Published;

const all = (on: boolean): Published => ({
  features: Object.fromEntries(FLAG_NAMES.map((name) => [name, { site: on, app: on }])),
  games: { truco: "ready" },
  times: {},
  voices: { roca: [on ? "finished" : "patience"] },
});
const everything: Draft = { ...all(true), games: { escoba: "ready" }, times: {} };
const look = (as: Audience, draft: Draft = emptyDraft()) => ({ as, draft });
const site = { developer: true, inApp: false };
const inFlags = (test: (flag: Flag) => boolean) =>
  Object.fromEntries(FLAG_NAMES.map((name) => [name, test(FLAGS[name])]));

describe("the flags of a build", () => {
  it("never change in the user build, whatever is stored on the phone", () => {
    const user = { developer: false, inApp: true };
    expect(resolve(user, all(false), look("site", everything))).toEqual({
      flags: inFlags(() => false),
      games: { truco: "ready" },
      voices: { roca: ["patience"] },
    });
  });

  it("are the site's in the site, with the draft over them", () => {
    const draft: Draft = {
      features: { shop: { site: true, app: false } },
      games: {},
      times: {},
      voices: {},
    };
    const { flags } = resolve(site, all(false), look("site", draft));
    expect(flags).toEqual({ ...inFlags(() => false), shop: true });
  });

  it("are the app's in a site that is looked at as the app, without what the app can't have", () => {
    const { flags, games, voices } = resolve(site, all(false), look("app", everything));
    expect(flags).toEqual(inFlags((flag) => !flag.notInApp));
    expect(games).toEqual({ escoba: "ready", truco: "ready" });
    expect(voices).toEqual({ roca: ["finished"] });
  });

  it("are off for everyone once deprecated", () => {
    const draft = { ...emptyDraft(), features: { shop: { deprecated: true } } };
    for (const as of ["site", "app"] as const)
      expect(resolve(site, all(true), look(as, draft)).flags.shop).toBe(false);
  });

  it("keep off in the developers' app only what needs the server", () => {
    const { flags } = resolve({ developer: true, inApp: true }, all(true), look("site"));
    expect(flags).toEqual(inFlags((flag) => !flag.server && flag.needs !== "online"));
  });

  it("have every game in the developers' app, and only the published ones in the players'", () => {
    const app = (developer: boolean) =>
      resolve({ developer, inApp: true }, all(false), look("app")).flags.everyGame;
    expect([app(true), app(false)]).toEqual([true, false]);
  });

  it("are off without the one they need, and when the build doesn't have their files", () => {
    const draft = { ...emptyDraft(), features: { online: { site: false } } };
    expect(resolve(site, all(true), look("site", draft)).flags.accounts).toBe(false);
    const { flags } = resolve({ ...site, leftOut: ["online"] }, all(true), look("site"));
    expect([flags.online, flags.accounts, flags.shop]).toEqual([false, false, true]);
  });
});

// These run on the pull request that /dev opens: what it asks for has to be possible.
describe("what is published", () => {
  it("says every flag there is, and no other", () => {
    expect(Object.keys(released.features).sort()).toEqual([...FLAG_NAMES].sort());
  });

  it("gives the app nothing it can't have", () => {
    for (const name of FLAG_NAMES)
      if ((FLAGS[name] as Flag).notInApp) expect(released.features[name].app, name).toBe(false);
  });

  it("has nothing without what it needs", () => {
    for (const name of FLAG_NAMES) {
      const { needs }: Flag = FLAGS[name];
      const [has, needed] = [released.features[name], needs && released.features[needs]];
      for (const who of ["site", "app"] as const)
        if (needed && has[who]) expect(needed[who], `${name} needs ${needs}`).toBe(true);
    }
  });

  it("deploys the API with the site only while the site has online games", () => {
    // Turned on? Put the server back too: docs/deployment.md, "Turning online play on".
    const vercel = JSON.parse(readFileSync("../vercel.json", "utf8"));
    expect("backend" in vercel.services).toBe(released.features.online.site);
  });

  it("asks the app's players to sign in only once it can, and never half of it", () => {
    if (!released.features.accounts.app) return;
    expect(released.features.shop.app).toBe(true);
    expect(server.url).toMatch(/^https:\/\/[^/]+$/);
    expect(server.googleClientId).toMatch(/\.apps\.googleusercontent\.com$/);
  });
});
