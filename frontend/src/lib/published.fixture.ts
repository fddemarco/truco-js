/**
 * What the tests take as published, whatever really is (vitest-setup): /dev changes
 * `published.json`, and a switch moved there must not fail tests that aren't about it.
 */
import type { FlagName } from "./flags";
import type { Audience, Published } from "./published";

const site = { site: true, app: false };
const app = { site: false, app: true };
export default {
  features: {
    everyGame: site,
    online: site,
    voiceAndCamera: site,
    shop: app,
    payments: app,
    achievements: { site: false, app: false },
    story: { site: false, app: false },
    stickers: app,
    petsAtHome: app,
    victories: { site: true, app: true },
  } satisfies Record<FlagName, Record<Audience, boolean>>,
  games: { escoba: "soon", truco: "ready" },
  times: {},
  voices: {},
} satisfies Published;
