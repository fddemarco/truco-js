/**
 * Where the offline engine's files are (`scripts/pyodide.mjs` puts them in static/pyodide/), and
 * how the worker reads them. Each part is in a folder named by its contents, so browsers keep it
 * until it changes; engine.json is the one file with a fixed name.
 */
export const ENGINE_URL = "/pyodide/engine.json";

export interface EngineParts {
  /** The folder of Pyodide, inside /pyodide/. */
  base: string;
  /** The memory of a Python that has already imported the games; null if the build couldn't make it. */
  snapshot: string | null;
  /** The app's: every part but the scripts in one zstd file, each from one byte to another. */
  pack?: { file: string; parts: Record<string, [from: number, to: number]> };
}

/** The parts of the app's engine, by name. */
export async function unpack(root: string, pack: NonNullable<EngineParts["pack"]>) {
  const { decompress } = await import("fzstd");
  const whole = decompress(
    await load(root + pack.file, async (res) => {
      if (!res.ok) throw new Error(`${res.url}: ${res.status}`);
      return new Uint8Array(await res.arrayBuffer());
    }),
  ) as Uint8Array<ArrayBuffer>;
  return new Map(
    Object.entries(pack.parts).map(([name, [from, to]]) => [name, whole.subarray(from, to)]),
  );
}

const TYPES: Record<string, string> = { wasm: "application/wasm", json: "application/json" };

/** Pyodide fetches its parts by itself: these it gets from here. Returns what ends it. */
export function serve(root: string, files: Map<string, Uint8Array<ArrayBuffer>>): () => void {
  const real = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const url = input instanceof Request ? input.url : String(input);
    const data = url.startsWith(root) ? files.get(url.slice(root.length)) : undefined;
    if (!data) return real(input, init);
    const type = TYPES[url.split(".").at(-1)!] ?? "application/octet-stream";
    return new Response(data, { headers: { "content-type": type } });
  };
  return () => void (globalThis.fetch = real);
}

/**
 * A file, read to the end by `read`. On a first visit the service worker is storing the same big
 * files at the same time, and the browser may fail one of the two requests over its cache: asked
 * for again past the cache, it comes.
 */
export async function load<T>(url: string, read: (res: Response) => Promise<T>): Promise<T> {
  try {
    return await read(await fetch(url));
  } catch {
    return read(await fetch(url, { cache: "no-store" }));
  }
}

/** A gzipped file's contents (the build compresses them: hosts only do it for known types). */
export async function gunzip(res: Response): Promise<Uint8Array<ArrayBuffer>> {
  if (!res.ok || !res.body) throw new Error(`${res.url}: ${res.status}`);
  const plain = res.body.pipeThrough(new DecompressionStream("gzip"));
  return new Uint8Array(await new Response(plain).arrayBuffer());
}
