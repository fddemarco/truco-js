/**
 * A game registers itself: whatever the app needs of it is in a file of its own folder with an
 * agreed name (`lib/<id>/entry.ts`, `setup.ts`...), and what uses them all finds them with
 * `import.meta.glob`. So nothing lists the games, and two of them added at once don't touch the
 * same line (docs/adding-a-game.md).
 */
export function byGame<T>(files: Record<string, T>): Record<string, T> {
  return Object.fromEntries(
    Object.entries(files).map(([path, value]) => [path.split("/").at(-2), value]),
  );
}
