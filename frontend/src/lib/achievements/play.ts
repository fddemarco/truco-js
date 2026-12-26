/**
 * The achievements in Google Play Games, in the app from Google Play only
 * (docs/adr/2026-12-26-achievements-are-counted-on-the-phone.md). This phone's book is what counts:
 * Google Play is told the levels it has, each time, and nothing is ever read back from it. So a
 * phone without a connection or a player who never signs in loses nothing.
 *
 * `play.json` has what Google Play calls each level (`levelKey`), written by
 * `pnpm play-achievements ids`. While it is empty there is no Google Play here.
 */
import { DEVELOPER, flags, IN_APP } from "$lib/flags";
import { log } from "$lib/log";
import play from "./play.json";

/** android/app/src/main/java/app/ignitro/PlayGamesPlugin.java */
interface PlayGames {
  connected(): Promise<{ connected: boolean }>;
  connect(): Promise<{ connected: boolean }>;
  /** Those the player doesn't have yet. */
  unlock(options: { ids: string[] }): Promise<void>;
  show(): Promise<void>;
}

const IDS: Record<string, string> = play.ids;

/** Whether this build can talk to Google Play Games. The developers' app is another app to it. */
export const inPlayGames: boolean =
  IN_APP && !DEVELOPER && flags.achievements && !!play.projectId && Object.keys(IDS).length > 0;

let plugin: Promise<{ games: PlayGames }> | null = null;
/** In an object: a plugin answers to any name, `then` too, so a promise can't give it bare. */
const theGames = () =>
  (plugin ??= import("@capacitor/core").then((core) => ({
    games: core.registerPlugin<PlayGames>("PlayGames"),
  })));

/** Tell Google Play the levels reached, if the player is signed in there. True if they are. */
export async function sync(levels: readonly string[]): Promise<boolean> {
  if (!inPlayGames) return false;
  try {
    const { games } = await theGames();
    if (!(await games.connected()).connected) return false;
    const ids = levels.flatMap((level) => IDS[level] ?? []);
    if (ids.length) await games.unlock({ ids });
    return true;
  } catch (error) {
    log.warn("achievements.play_failed", { error: String(error) });
    return false;
  }
}

/** The player asks to sign in: Google Play shows its own screen. */
export async function connect(levels: readonly string[]): Promise<boolean> {
  try {
    const { games } = await theGames();
    return (await games.connect()).connected && (await sync(levels));
  } catch (error) {
    log.warn("achievements.play_failed", { error: String(error) });
    return false;
  }
}

/** Google Play's own list of them. */
export async function show(): Promise<void> {
  try {
    await (await theGames()).games.show();
  } catch (error) {
    log.warn("achievements.play_failed", { error: String(error) });
  }
}
