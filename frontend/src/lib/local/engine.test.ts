// @vitest-environment node
import { gzipSync, zstdCompressSync } from "node:zlib";
import { afterEach, expect, it, vi } from "vitest";
import { gunzip, load, serve, unpack } from "./engine";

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

it("gives Pyodide the parts of the app's pack, and the network the rest", async () => {
  const network = vi
    .fn()
    .mockImplementation(async (url: string) =>
      url.endsWith(".zst")
        ? new Response(new Uint8Array(zstdCompressSync("wasmlibrary")))
        : new Response("net"),
    );
  vi.stubGlobal("fetch", network);
  const pack = {
    file: "e.zst",
    parts: { "a.wasm": [0, 4], "lib.zip": [4, 11] } as Record<string, [number, number]>,
  };
  const end = serve("http://x/py/", await unpack("http://x/py/", pack));
  const wasm = await fetch("http://x/py/a.wasm");
  expect([wasm.headers.get("content-type"), await wasm.text()]).toEqual([
    "application/wasm",
    "wasm",
  ]);
  expect(await (await fetch("http://x/py/lib.zip")).text()).toBe("library");
  expect(await (await fetch("http://x/other")).text()).toBe("net");
  end();
  expect(await (await fetch("http://x/py/a.wasm")).text()).toBe("net");
});
