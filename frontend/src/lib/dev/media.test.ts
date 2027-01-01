import { existsSync } from "node:fs";
import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SCENES } from "$lib/victory/scenes";
import { foldersOf, urlOf } from "./media";
import MediaSheet, { type Tab } from "./MediaSheet.svelte";

describe("the app's files", () => {
  it("are all there, by kind and folder", () => {
    const [images, sounds] = [foldersOf("images"), foldersOf("sounds")];
    expect(images["avatars/roca"].length).toBeGreaterThan(5);
    expect(sounds["audio/victory"]).toContain("audio/victory/roca.ogg");
    for (const file of Object.values({ ...images, ...sounds }).flat())
      expect(existsSync(`static${urlOf(file)}`), file).toBe(true);
  });
  it("are split without losing the ones in no folder", () => {
    const files = ["a.png", "b/c.ogg", "b/d.svg"];
    expect(foldersOf("images", files)).toEqual({ "/": ["a.png"], b: ["b/d.svg"] });
    expect(foldersOf("sounds", files)).toEqual({ b: ["b/c.ogg"] });
  });
});

describe("the popup", () => {
  const played: string[] = [];
  beforeEach(() => {
    played.length = 0;
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {}))); // prettier-ignore
    vi.stubGlobal("Audio", class { constructor(public src: string) {} play() { played.push(this.src); return Promise.resolve(); } pause() {} }); // prettier-ignore
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });
  const open = (tab: Tab, voices = {}) => {
    const onvoices = vi.fn();
    render(MediaSheet, { tab, voices, onvoices, onClose: vi.fn() });
    return onvoices;
  };

  it("chooses the voices of an avatar, several or none", async () => {
    const onvoices = open("scenes", { tiburon: ["tasty"] });
    await fireEvent.click(screen.getByLabelText("Delicious."));
    expect(onvoices).toHaveBeenLastCalledWith("tiburon", ["tasty", "delicious"]);
    await fireEvent.click(screen.getByLabelText("Tasty."));
    expect(onvoices).toHaveBeenLastCalledWith("tiburon", []);
  });
  it("plays a scene in its box, and its sounds alone", async () => {
    open("scenes");
    await fireEvent.click(screen.getByLabelText("Escena: Delicious."));
    expect(screen.getByTestId("victory").dataset.scene).toBe("tiburon");
    expect(screen.queryByLabelText("Saltar")).toBeNull();
    await fireEvent.click(screen.getByLabelText("Voz: Delicious."));
    await fireEvent.click(screen.getByText("Música"));
    expect(played.slice(-2)).toEqual([
      "/audio/victory/tiburon-delicious.ogg",
      "/audio/victory/tiburon.ogg",
    ]);
  });
  it("doesn't choose what isn't recorded", async () => {
    const [word, other] = SCENES.find((s) => s.character === "voltio")!.words;
    const { recorded } = word;
    word.recorded = false; // as a new one is, until its take is here
    try {
      open("scenes");
      await fireEvent.change(screen.getByLabelText("Avatar"), { target: { value: "9" } });
      expect(screen.getByTestId("victory").dataset.scene).toBe("voltio");
      expect(screen.getByLabelText(word.says)).toHaveProperty("disabled", true);
      expect(screen.getByLabelText(other.says)).toHaveProperty("disabled", false);
    } finally {
      word.recorded = recorded;
    }
  });
  it("plays the words of the table", async () => {
    open("words");
    await fireEvent.click(screen.getByText("Inferno"));
    expect(played).toEqual(["/audio/cheers/inferno.ogg"]);
  });
  it("goes from a computer's window to a phone's, and stays there in the other tab", async () => {
    open("scenes");
    await fireEvent.click(screen.getByText("Ver en teléfono"));
    expect(document.querySelector<HTMLElement>(".stage")?.style.width).toBe("412px");
    await fireEvent.click(screen.getByText("Palabras de la mesa"));
    await fireEvent.click(screen.getByText("Ver en compu"));
    expect(document.querySelector<HTMLElement>(".stage")?.style.width).toBe("1280px");
  });
  it("shows a picture large, and the next one", async () => {
    open("images");
    const [first, second] = foldersOf("images")["avatars/roca"];
    await fireEvent.change(screen.getByLabelText("Carpeta"), { target: { value: "avatars/roca" } });
    await fireEvent.click(screen.getByText(first.split("/")[2]));
    expect(screen.getByRole("img", { hidden: true }).getAttribute("src")).toBe(urlOf(first));
    await fireEvent.click(screen.getByLabelText("Siguiente"));
    expect(screen.getByRole("img", { hidden: true }).getAttribute("src")).toBe(urlOf(second));
  });
  it("plays any sound", async () => {
    open("sounds");
    await fireEvent.change(screen.getByLabelText("Carpeta"), {
      target: { value: "audio/mahjong" },
    });
    const [file] = foldersOf("sounds")["audio/mahjong"];
    await fireEvent.click(screen.getByText(file.split("/")[2]));
    expect(document.querySelector("audio")?.getAttribute("src")).toBe(urlOf(file));
  });
});
