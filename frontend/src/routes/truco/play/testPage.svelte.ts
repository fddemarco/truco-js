// A reactive stand-in for `$app/state`'s page in tests: `goto` moves its URL.
export const page = $state({ url: new URL("http://x/play") });

export function goto(path: string): Promise<void> {
  page.url = new URL(path, page.url);
  return Promise.resolve();
}
