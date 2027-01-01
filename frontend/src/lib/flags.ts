/**
 * What this build has, switched feature by feature
 * (docs/adr/2026-12-24-one-code-base-two-builds.md). There are two builds:
 *
 * - The developer build has everything: the website, `pnpm dev`, and `pnpm build:app --developer`.
 *   It starts as the website's visitors have it, and /dev changes it in that browser only, until
 *   the changes are published (docs/adr/2026-12-26-dev-publishes-with-a-pull-request.md).
 * - The user build (`pnpm build:app`, what goes to Google Play) has what `published.json` says for
 *   the app, and nothing in it can change that.
 *
 * Whether each is on is in `published.json`, which /dev writes: here is only what they are.
 */
import released from "./published.json";
import {
  draftOf,
  emptyDraft,
  isEmpty,
  readDraft,
  withDraft,
  type Audience,
  type Draft,
  type Published,
} from "./published";

/** Inside the phone's own app, whichever the build: its files are on the phone, with no server. */
export const IN_APP: boolean = import.meta.env.VITE_EDITION === "app";
export const DEVELOPER: boolean = import.meta.env.VITE_BUILD !== "user";

/** The features whose files this build doesn't have (scripts/left-out.ts): /dev can't turn them on,
 * only publish them for the next one. */
declare const __LEFT_OUT__: string[] | undefined;
export const LEFT_OUT: readonly string[] = typeof __LEFT_OUT__ === "undefined" ? [] : __LEFT_OUT__;

export interface Flag {
  /** What it switches, for /dev. */
  what: string;
  /** It needs the server, so the phone's app never has it, not even the developers'. */
  server?: true;
  /** Why the app from Google Play can't have it yet: /dev says so instead of letting it be on. */
  notInApp?: string;
  /** The feature it is part of: without that one it is off too. */
  needs?: string;
  /** Where to try it, once it is on. */
  at: string;
}
export const FLAGS = {
  everyGame: {
    what: "Todos los juegos (sin esto, los que la app tiene)",
    notInApp: "sus juegos se eligen uno por uno, abajo",
    at: "/",
  },
  online: {
    what: "Todo lo que necesita el servidor: salas, partidas online y cuentas",
    server: true,
    notInApp: "la app no tiene servidor",
    at: "/truco",
  },
  interactive: {
    what: "El modo interactivo del truco, y su lección",
    notInApp: "va con las partidas online",
    needs: "online",
    at: "/truco/local",
  },
  voiceAndCamera: {
    what: "Cantar con la voz y señas con la cámara",
    notInApp: "faltan los permisos de Android y los modelos",
    at: "/settings",
  },
  accounts: {
    what: "Cuentas con Google: todos entran antes de jugar (con la tienda, y con el id de Google en lib/account/server.json)",
    notInApp: "falta su servidor público (docs/deployment.md)",
    needs: "online",
    at: "/settings/game",
  },
  shop: { what: "Tienda, y fósforos por los logros", at: "/shop" },
  payments: { what: "Pagos con plata en la tienda", at: "/shop" },
  sharing: { what: "Fósforos por compartir el juego, en la tienda", at: "/shop" },
  achievements: { what: "Logros, en los juegos que los tienen", at: "/truco/achievements" },
  story: { what: "Modo historia del truco", at: "/truco/story" },
  novataStory: {
    what: "Elegir a Novata en el modo historia (falta su propia historia)",
    needs: "story",
    at: "/truco/story",
  },
  stickers: { what: "Stickers para WhatsApp y Telegram", at: "/stickers" },
  petsAtHome: { what: "Mascotas en el inicio del teléfono", at: "/" },
  party: { what: "Modo Fiesta, en los juegos que lo tienen", at: "/truco/local" },
  victories: { what: "La escena del MVP al terminar un juego", at: "/truco/local" },
} as const satisfies Record<string, Flag>;
export type FlagName = keyof typeof FLAGS;
export type Flags = Record<FlagName, boolean>;

export const FLAG_NAMES = Object.keys(FLAGS) as FlagName[];

/** What was released with this build. */
export const PUBLISHED = released as Published & typeof released;

/**
 * What /dev keeps in this browser: the changes, as whom it looks at the app, and whether the tables
 * have the panel to set their times ($lib/components/TimesPanel).
 */
export interface Chosen {
  draft: Draft;
  as: Audience;
  tuning?: boolean;
}

/** The flags of a build: only a developer's listens to what was `chosen` in /dev. */
export function resolve(
  build: { developer: boolean; inApp: boolean; leftOut?: readonly string[] },
  published: Published,
  chosen: Chosen,
): { flags: Flags } & Pick<Published, "games" | "voices"> {
  const as = build.developer ? chosen.as : "app";
  const state = build.developer ? withDraft(published, chosen.draft) : published;
  const flags = Object.fromEntries(
    FLAG_NAMES.map((name) => {
      const flag: Flag = FLAGS[name];
      const { deprecated } = state.features[name];
      // The developers' app has every game, off or not: it is where they are tried on a phone.
      if (name === "everyGame" && build.developer && build.inApp) return [name, !deprecated];
      const impossible =
        deprecated ||
        build.leftOut?.includes(name) ||
        (build.inApp && flag.server) ||
        (as === "app" && flag.notInApp);
      return [name, !impossible && state.features[name][as]];
    }),
  ) as Flags;
  for (const name of FLAG_NAMES) {
    const { needs }: Flag = FLAGS[name];
    if (needs) flags[name] &&= flags[needs as FlagName];
  }
  return { flags, games: state.games, voices: state.voices };
}

const KEY = "flags.draft";
const HOME: Audience = IN_APP ? "app" : "site";

/** As it is kept now: the times change while the app runs. */
export function readChosen(): Chosen {
  try {
    const kept = Object(JSON.parse(localStorage.getItem(KEY) ?? "{}"));
    // Without what a release has already made true.
    const draft = draftOf(PUBLISHED, withDraft(PUBLISHED, readDraft(kept.draft)));
    const as = kept.as === "app" || kept.as === "site" ? kept.as : HOME;
    return { draft, as, tuning: kept.tuning === true };
  } catch {
    return { draft: emptyDraft(), as: HOME }; // no storage, or not ours
  }
}

/** Read once, as the app starts: after a change it has to start again, so nobody watches them. */
export const chosen: Readonly<Chosen> = readChosen();
const now = resolve({ developer: DEVELOPER, inApp: IN_APP, leftOut: LEFT_OUT }, PUBLISHED, chosen);
export const flags: Readonly<Flags> = now.flags;
/** The games the app has or announces, as this browser sees it. */
export const gamesInApp: Readonly<Published["games"]> = now.games;
/** The voices that the MVP's scenes can have, avatar by avatar. */
export const victoryVoices: Readonly<Published["voices"]> = now.voices;

/** Whether this browser isn't seeing what was released for it. */
export const flagsChanged: boolean = chosen.as !== HOME || !isEmpty(chosen.draft);

/** Keep this in this browser, for the next time the app starts. */
export function choose(next: Chosen): void {
  localStorage.setItem(KEY, JSON.stringify(next));
}
