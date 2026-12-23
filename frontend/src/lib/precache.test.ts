import { describe, expect, it, vi } from "vitest";
import { AT_ONCE, cacheKey, fill, type Files } from "./precache";

function files(start: Record<string, string> = {}) {
  const held = new Map(Object.entries(start));
  const cache = {
    match: async (url: string) => (held.has(url) ? new Response(held.get(url)) : undefined),
    put: async (url: string, res: Response) => void held.set(url, await res.text()),
  } as unknown as Files;
  return { held, cache };
}
const immutable = (url: string) => url.startsWith("/_app/");

describe("filling a deploy's cache", () => {
  it("fetches what is new, and copies what can't have changed from the last deploy", async () => {
    const old = files({ "/_app/a.js": "a", "/cards/1.webp": "old art" });
    const { held, cache } = files();
    const fetch = vi.fn(async (url: string) => new Response(`new ${url}`));
    const urls = ["/_app/a.js", "/_app/b.js", "/cards/1.webp"];
    await fill({ cache, old: [old.cache], urls, optional: [], immutable, fetch });

    expect(fetch.mock.calls.flat().sort()).toEqual(["/_app/b.js", "/cards/1.webp"]);
    expect(Object.fromEntries(held)).toEqual({
      "/_app/a.js": "a",
      "/_app/b.js": "new /_app/b.js",
      "/cards/1.webp": "new /cards/1.webp",
    });
  });

  it("asks for a few files at a time", async () => {
    let out = 0;
    let most = 0;
    const fetch = async () => {
      most = Math.max(most, ++out);
      await new Promise((r) => setTimeout(r));
      out--;
      return new Response("");
    };
    const { held, cache } = files();
    const urls = Array.from({ length: 30 }, (_, i) => `/${i}`);
    await fill({ cache, old: [], urls, optional: [], immutable, fetch });
    expect(most).toBe(AT_ONCE);
    expect(held.size).toBe(30);
  });

  it("keeps an optional file only for whoever has it", async () => {
    const old = files({ "/_app/camera.wasm": "wasm" });
    const { held, cache } = files();
    const fetch = vi.fn(async () => new Response(""));
    const optional = ["/_app/camera.wasm", "/_app/other.wasm"];
    await fill({ cache, old: [old.cache], urls: [], optional, immutable, fetch });
    expect([...held.keys()]).toEqual(["/_app/camera.wasm"]);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("fails if a file is missing", async () => {
    const fetch = async () => new Response("", { status: 404 });
    const { cache } = files();
    await expect(
      fill({ cache, old: [], urls: ["/a"], optional: [], immutable, fetch }),
    ).rejects.toThrow("/a: 404");
  });
});

it("keys a file by its path, without the art's version", () => {
  expect(cacheKey("https://x.app/cards/4-copa.webp?v=abc")).toBe("/cards/4-copa.webp");
  expect(cacheKey("/")).toBe("/");
});
