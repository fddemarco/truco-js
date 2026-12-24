/**
 * What this build has, switched feature by feature
 * (docs/adr/2026-12-24-one-code-base-two-builds.md). There are two builds:
 *
 * - The developer build has everything: the website, `pnpm dev`, and `pnpm build:app --developer`.
 *   Each flag starts as the website's visitors have it, and /dev changes it in that browser only.
 * - The user build (`pnpm build:app`, what goes to Google Play) has what FLAGS says for the app,
 *   and nothing in it can change that.
 *
 * To let the app's players have something, turn its `app` on here.
 */

/** Inside the phone's own app, whichever the build: its files are on the phone, with no server. */
export const IN_APP: boolean = import.meta.env.VITE_EDITION === "app";
export const DEVELOPER: boolean = import.meta.env.VITE_BUILD !== "user";

export interface Flag {
  /** What it switches, for /dev. */
  what: string;
  site: boolean;
  app: boolean;
  /** It needs the server, so the phone's app never has it, not even the developers'. */
  server?: true;
}
export const FLAGS = {
  everyGame: { what: "Todos los juegos (sin esto, los que la app tiene)", site: true, app: false },
  online: { what: "Salas y partidas online", site: true, app: false, server: true },
  voiceAndCamera: { what: "Cantar con la voz y señas con la cámara", site: true, app: false },
  shop: { what: "Tienda y fósforos por jugar", site: false, app: true },
  payments: { what: "Pagos con plata en la tienda", site: false, app: true },
  petsAtHome: { what: "Mascotas en el inicio del teléfono", site: false, app: true },
} as const satisfies Record<string, Flag>;
export type FlagName = keyof typeof FLAGS;
export type Flags = Record<FlagName, boolean>;

export const FLAG_NAMES = Object.keys(FLAGS) as FlagName[];
/** As the website's visitors have them, or as the app's players do. */
export const preset = (who: "site" | "app"): Flags =>
  Object.fromEntries(FLAG_NAMES.map((name) => [name, FLAGS[name][who]])) as Flags;

const KEY = "flags";

/** The flags of a build: only a developer's listens to what was `chosen` in /dev. */
export function resolve(
  build: { developer: boolean; inApp: boolean },
  chosen: Partial<Record<string, unknown>>,
): Flags {
  const flags = preset(build.inApp ? "app" : "site");
  if (!build.developer) return flags;
  for (const name of FLAG_NAMES) {
    const choice = chosen[name];
    const possible = !(build.inApp && (FLAGS[name] as Flag).server);
    if (typeof choice === "boolean" && possible) flags[name] = choice;
  }
  return flags;
}

function chosen(): Partial<Flags> {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return stored && typeof stored === "object" ? stored : {};
  } catch {
    return {}; // no storage, or not ours
  }
}

/** Read once: a change starts the app again (`chooseFlags`), so nobody has to watch them. */
export const flags: Readonly<Flags> = resolve({ developer: DEVELOPER, inApp: IN_APP }, chosen());

/** Whether something here was changed in /dev. */
export const flagsChanged: boolean = FLAG_NAMES.some(
  (name) => flags[name] !== FLAGS[name][IN_APP ? "app" : "site"],
);

/** Keep these flags in this browser, and start again with them. */
export function chooseFlags(next: Flags): void {
  localStorage.setItem(KEY, JSON.stringify(next));
  location.reload();
}
