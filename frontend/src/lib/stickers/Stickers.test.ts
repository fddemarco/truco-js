import { fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { emptyPurse, openPurse, purse, WELCOME } from "$lib/shop/purse.svelte";
import { album, GIFT, lookAtWhatsApp } from "./album.svelte";
import type { Pack } from "./packs";
import Stickers from "./Stickers.svelte";

const { app } = vi.hoisted(() => ({ app: { added: vi.fn(), add: vi.fn() } }));
vi.mock("./whatsapp", () => ({ hasWhatsApp: true, theWhatsApp: async () => app }));
vi.mock("./telegram.json", () => ({ default: { signals: "signals_by_ignitro", fire: "" } }));
vi.mock("$lib/flags", async (original) => ({
  ...(await original<typeof import("$lib/flags")>()),
  flags: { shop: true, stickers: true },
}));

const pack = (id: string, name: string): Pack => ({
  id,
  name,
  animated: false,
  version: "1",
  shown: ["a.webp"],
  stickers: [{ file: "a.webp", emojis: ["😉"], text: "winks" }],
});
const packs = [pack("signals", "Señas"), pack("fire", "Fuego")];
const whatsApps = () => screen.getAllByRole("button", { name: /^Agregar a WhatsApp/ });

beforeEach(() => {
  emptyPurse();
  album.added = [];
  app.added.mockReset().mockResolvedValue([]);
  app.add.mockReset().mockResolvedValue("added");
});
afterEach(emptyPurse);

describe("the stickers", () => {
  it("give the matchsticks with the first pack, and never again", async () => {
    render(Stickers, { packs });
    const offers = () => screen.queryAllByRole("button", { name: /ganás 500 fósforos/ });
    expect(offers()).toHaveLength(2);
    await fireEvent.click(whatsApps()[0]);
    await screen.findByText(new RegExp(`¡Ganaste ${GIFT} fósforos!`));
    expect(offers()).toHaveLength(0);
    expect(purse.matchsticks).toBe(WELCOME + GIFT);
    expect(screen.getByRole("button", { name: "Ya está en WhatsApp" })).toHaveProperty(
      "disabled",
      true,
    );

    await fireEvent.click(whatsApps()[0]);
    await vi.waitFor(() => expect(album.added).toEqual(["signals", "fire"]));
    await fireEvent.click(screen.getByRole("link", { name: /^Agregar a Telegram/ }));
    expect(purse.matchsticks).toBe(WELCOME + GIFT);
    expect(openPurse(localStorage.getItem("purse")).gifts).toEqual(["stickers"]);
  });

  it("give nothing when the player says no in WhatsApp", async () => {
    app.add.mockResolvedValue("cancelled");
    render(Stickers, { packs });
    await fireEvent.click(whatsApps()[0]);
    await vi.waitFor(() => expect(album.busy).toBe(false));
    expect(purse.matchsticks).toBe(WELCOME);
    expect(whatsApps()).toHaveLength(2);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("say so when there is no WhatsApp, or it fails", async () => {
    app.add.mockResolvedValueOnce("missing").mockRejectedValueOnce(new Error("invalid"));
    render(Stickers, { packs });
    await fireEvent.click(whatsApps()[0]);
    expect((await screen.findByRole("alert")).textContent).toContain("No encontramos WhatsApp");
    await fireEvent.click(whatsApps()[0]);
    await screen.findByText(/No se pudo agregar/);
    expect(purse.matchsticks).toBe(WELCOME);
  });

  it("give them later if the app was closed while the player was in WhatsApp", async () => {
    app.added.mockResolvedValue(["fire"]);
    expect(await lookAtWhatsApp(packs)).toBe(true);
    expect(await lookAtWhatsApp(packs)).toBe(false);
    expect(purse.matchsticks).toBe(WELCOME + GIFT);
  });

  it("give them for Telegram too, only for the packs that are there", async () => {
    render(Stickers, { packs });
    const link = screen.getByRole("link", { name: /^Agregar a Telegram/ });
    expect(link.getAttribute("href")).toBe("https://t.me/addstickers/signals_by_ignitro");
    link.addEventListener("click", (e) => e.preventDefault());
    await fireEvent.click(link);
    expect(purse.matchsticks).toBe(WELCOME + GIFT);
  });
});
