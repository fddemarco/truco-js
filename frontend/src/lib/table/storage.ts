/**
 * The games this browser takes part in, in localStorage: one entry per game with the seats it
 * holds, the host token if it created the game, the client-side bots it plays, and when it was
 * last used (old entries are pruned). Every table game shares it.
 */

const GAME_PREFIX = "game:";
export const GAME_KEEP_MS = 7 * 24 * 3600 * 1000;

interface StoredGame {
  seats: Record<number, string>;
  host?: string;
  // Client-side bots this browser plays (it created the game): seat -> token + roster key.
  bots?: Record<number, { token: string; name: string }>;
  // The seats one person plays at once, seeing the cards of all of them (a whole team).
  team?: number[];
  // The partido was kept on the server as training material ($lib/training): sent once.
  kept?: boolean;
  // Which game it is, while it is being played: the one to go back to from its home (./left.ts).
  playing?: string;
  // This browser's person in the game's room (ADR 0011): the same token as their seat's.
  room?: string;
  at: number;
}

function readGame(key: string): StoredGame | null {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return null;
    const data = JSON.parse(raw);
    if (data && typeof data === "object" && "seats" in data) return data as StoredGame;
    return { seats: data ?? {}, at: 0 }; // before the host token: just the seats
  } catch {
    return null;
  }
}

function writeGame(gameId: string, update: (game: StoredGame) => void): void {
  const game = readGame(GAME_PREFIX + gameId) ?? { seats: {}, at: 0 };
  update(game);
  game.at = Date.now();
  try {
    localStorage.setItem(GAME_PREFIX + gameId, JSON.stringify(game));
  } catch {
    // Storage unavailable: the token lives only in this page.
  }
}

export function loadTokens(gameId: string): Record<number, string> {
  return { ...(readGame(GAME_PREFIX + gameId)?.seats ?? {}) };
}

export function saveToken(gameId: string, seat: number, token: string): void {
  writeGame(gameId, (g) => (g.seats[seat] = token));
}

/** The seat was freed by the host: its token no longer works. */
export function forgetToken(gameId: string, seat: number): void {
  writeGame(gameId, (g) => delete g.seats[seat]);
}

export function loadRoom(gameId: string): string | null {
  return readGame(GAME_PREFIX + gameId)?.room ?? null;
}

export function saveRoom(gameId: string, token: string | null): void {
  writeGame(gameId, (g) => (token === null ? delete g.room : (g.room = token)));
}

/** The room started its game: this browser has that seat in it (null: none, it watches), and
 * nothing of the last one. */
export function takeSeat(gameId: string, seat: number | null, token: string): void {
  writeGame(gameId, (g) => {
    g.seats = seat === null ? {} : { [seat]: token };
    delete g.host;
    delete g.bots;
    delete g.team;
    delete g.kept;
  });
}

export function loadHost(gameId: string): string | null {
  return readGame(GAME_PREFIX + gameId)?.host ?? null;
}

export function saveHost(gameId: string, token: string): void {
  writeGame(gameId, (g) => (g.host = token));
}

/** The client-side bots this browser plays in a game (see $lib/bots/host). */
export function loadHostedBots(gameId: string): Record<number, { token: string; name: string }> {
  return { ...(readGame(GAME_PREFIX + gameId)?.bots ?? {}) };
}

export function saveHostedBots(
  gameId: string,
  bots: Record<number, { token: string; name: string }>,
): void {
  writeGame(gameId, (g) => (g.bots = bots));
}

/** The seats one person of this device plays at once (none: a seat each). */
export function loadTeam(gameId: string): number[] {
  return [...(readGame(GAME_PREFIX + gameId)?.team ?? [])];
}

export function saveTeam(gameId: string, seats: number[]): void {
  writeGame(gameId, (g) => (g.team = seats));
}

/** Whether this game was already kept as training material ($lib/training). */
export function loadKept(gameId: string): boolean {
  return readGame(GAME_PREFIX + gameId)?.kept === true;
}

export function saveKept(gameId: string): void {
  writeGame(gameId, (g) => (g.kept = true));
}

/**
 * Say that a game is being played, and which one it is; null once it is over. Only the last one
 * of each kind can be gone back to: playing it lets go of any other, which would otherwise come
 * back once this one is over.
 */
export function savePlaying(gameId: string, game: string | null): void {
  if (game !== null)
    for (const other of leftGames(game))
      if (other !== gameId) writeGame(other, (g) => delete g.playing);
  if ((readGame(GAME_PREFIX + gameId)?.playing ?? null) === game) return;
  writeGame(gameId, (g) => (game === null ? delete g.playing : (g.playing = game)));
}

/** The games of this kind that were left without an end, the last one first. */
export function leftGames(game: string): string[] {
  try {
    return Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i))
      .filter((key): key is string => !!key?.startsWith(GAME_PREFIX))
      .flatMap((key) => {
        const kept = readGame(key);
        return kept?.playing === game ? [{ id: key.slice(GAME_PREFIX.length), at: kept.at }] : [];
      })
      .sort((a, b) => b.at - a.at)
      .map(({ id }) => id);
  } catch {
    return [];
  }
}

/** Mark a game as in use, so it isn't pruned. */
export function touchGame(gameId: string): void {
  if (readGame(GAME_PREFIX + gameId)) writeGame(gameId, () => {});
}

/** Forget the games not used for `keepMs`; how many were dropped. */
export function pruneGames(now = Date.now(), keepMs = GAME_KEEP_MS): number {
  let dropped = 0;
  try {
    const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i));
    for (const key of keys) {
      if (!key?.startsWith(GAME_PREFIX)) continue;
      const game = readGame(key);
      if (game && game.at === 0) {
        writeGame(key.slice(GAME_PREFIX.length), () => {}); // older format: its clock starts now
      } else if (!game || game.at < now - keepMs) {
        localStorage.removeItem(key);
        dropped++;
      }
    }
  } catch {
    // Storage unavailable: nothing to prune.
  }
  return dropped;
}
