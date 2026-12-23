import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// What is held lives for the page, so each test loads a fresh copy of the module.
async function fresh() {
  vi.resetModules();
  return import("./cardPreload");
}

describe("preloadDeck", () => {
  let images: { src: string; onerror: (() => void) | null }[];

  beforeEach(() => {
    images = [];
    vi.stubGlobal(
      "Image",
      class {
        src = "";
        onerror = null;
        constructor() {
          images.push(this);
        }
      },
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  it("fetches every card of the deck once, however many tables open", async () => {
    const { preloadDeck } = await fresh();
    preloadDeck("spanish");
    preloadDeck("spanish");
    expect(images).toHaveLength(49);
    expect(new Set(images.map((i) => i.src)).size).toBe(49);
    expect(images.map((i) => i.src)).toContain("/cards/1-espada.webp");

    preloadDeck("english");
    expect(images).toHaveLength(49 + 55);
  });

  it("fetches the deck again when a new service worker takes the page over", async () => {
    const worker = new EventTarget();
    vi.stubGlobal("navigator", { serviceWorker: worker });
    const { preloadDeck } = await fresh();
    preloadDeck("spanish");
    worker.dispatchEvent(new Event("controllerchange"));
    expect(images).toHaveLength(98);
  });

  it("asks again for a card that didn't load", async () => {
    const { preloadDeck } = await fresh();
    preloadDeck("spanish");
    images[3].onerror?.();
    preloadDeck("spanish");
    expect(images).toHaveLength(50);
    expect(images[49].src).toBe(images[3].src);
  });
});
