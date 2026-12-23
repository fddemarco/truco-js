/**
 * Where the offline engine's files are (`scripts/pyodide.mjs` puts them in static/pyodide/), and
 * how the worker reads them. Each part is in a folder named by its contents, so browsers keep it
 * until it changes; engine.json is the one file with a fixed name.
 */
export const ENGINE_URL = "/pyodide/engine.json";

export interface EngineParts {
  /** The folder of Pyodide and the wheels, inside /pyodide/. */
  base: string;
  wheels: string[];
  /** The memory of a Python that has already started; null if the build couldn't make it. */
  snapshot: string | null;
  /** Packs of bytecode (`unpack`), to write beside the sources they were made from. */
  bytecode: string[];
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

/** The files in a pack: their index's length, the index ([path, length] each), their bytes. */
export function unpack(data: Uint8Array): [string, Uint8Array][] {
  const size = new DataView(data.buffer, data.byteOffset).getUint32(0, true);
  let at = 4 + size;
  const index = JSON.parse(new TextDecoder().decode(data.subarray(4, at))) as [string, number][];
  return index.map(([path, length]) => [path, data.subarray(at, (at += length))]);
}
