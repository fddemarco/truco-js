import { gzipSync } from "node:zlib";
import { afterEach, expect, it, vi } from "vitest";
import { gunzip, load, unpack } from "./engine";

it("reads a pack of files as scripts/pyodide.mjs writes it", () => {
  const index = new TextEncoder().encode(
    JSON.stringify([
      ["/game/ñ.pyc", 3],
      ["/game/empty.pyc", 0],
      ["/game/b.pyc", 2],
    ]),
  );
  const pack = new Uint8Array(4 + index.length + 5);
  new DataView(pack.buffer).setUint32(0, index.length, true);
  pack.set(index, 4);
  pack.set([1, 2, 3, 4, 5], 4 + index.length);
  expect(unpack(pack).map(([path, data]) => [path, [...data]])).toEqual([
    ["/game/ñ.pyc", [1, 2, 3]],
    ["/game/empty.pyc", []],
    ["/game/b.pyc", [4, 5]],
  ]);
});

afterEach(() => vi.unstubAllGlobals());

it("asks again past the cache for a file that failed on the way", async () => {
  const cut = new Response(new ReadableStream({ start: (c) => c.error(new TypeError("cut")) }));
  const fetched = vi.fn().mockResolvedValueOnce(cut).mockResolvedValueOnce(new Response("hola"));
  vi.stubGlobal("fetch", fetched);
  expect(await load("/a.bin", (res) => res.text())).toBe("hola");
  expect(fetched.mock.calls).toEqual([["/a.bin"], ["/a.bin", { cache: "no-store" }]]);

  fetched.mockRejectedValue(new TypeError("Failed to fetch"));
  await expect(load("/a.bin", (res) => res.text())).rejects.toThrow("Failed to fetch");
});

it("opens a gzipped file, and refuses a missing one", async () => {
  const res = new Response(new Uint8Array(gzipSync("hola")));
  expect(new TextDecoder().decode(await gunzip(res))).toBe("hola");
  await expect(gunzip(new Response("", { status: 404 }))).rejects.toThrow("404");
});
