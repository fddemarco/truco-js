/**
 * A one-player game's state on this device (docs/adr/0013): one entry per game in
 * localStorage, `solo:<game>` for the game being played and `solo:<game>:<name>` for anything
 * else it keeps (its records, its options). The page saves after every move and restores when
 * it opens.
 *
 * What is stored can be old, edited or cut short, so each game says how to read its own back:
 * `parse` returns null for anything it doesn't take, and the entry then counts as missing.
 */
export interface SoloSave<T> {
  load(): T | null;
  save(value: T): void;
  clear(): void;
}

export function soloSave<T>(
  game: string,
  parse: (raw: unknown) => T | null,
  name = "",
): SoloSave<T> {
  const key = name ? `solo:${game}:${name}` : `solo:${game}`;
  return {
    load() {
      try {
        const text = localStorage.getItem(key);
        return text === null ? null : parse(JSON.parse(text));
      } catch {
        return null; // no storage, or not JSON
      }
    },
    save(value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {
        // Storage full or off: the game goes on, it just isn't kept.
      }
    },
    clear() {
      try {
        localStorage.removeItem(key);
      } catch {
        // Nothing was kept.
      }
    },
  };
}
