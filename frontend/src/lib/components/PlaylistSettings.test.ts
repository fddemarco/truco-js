import { inLocale } from "$lib/i18n.svelte";
import { fireEvent, render, screen, within } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nowPlaying, setPlaylist } from "$lib/audio.svelte";
import { DEFAULT_PROFILE, profile, updateProfile } from "$lib/profile.svelte";
import { ALL_SONGS, isOn, PLAYLISTS } from "$lib/songs";
import PlaylistSettings from "./PlaylistSettings.svelte";

const calm = PLAYLISTS.calm;
const [one, two, three] = calm;

describe("PlaylistSettings", () => {
  beforeEach(() => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockReturnValue();
    vi.spyOn(HTMLMediaElement.prototype, "load").mockReturnValue();
    updateProfile({ playlist: DEFAULT_PROFILE.playlist, muted: false });
    setPlaylist("menu");
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  /** The row of a playlist, which opens it. */
  const row = () => screen.getByRole("button", { name: /^Calma/ });
  const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

  it("ticks songs one by one, by style and all at once", async () => {
    render(PlaylistSettings);
    expect(screen.getByText(`${ALL_SONGS.length} de ${ALL_SONGS.length} canciones`)).toBeTruthy();
    expect(screen.queryByText(inLocale(one.title))).toBeNull(); // folded
    await fireEvent.click(row());
    await fireEvent.click(
      screen.getByRole("checkbox", { name: `${inLocale(one.title)}, en la playlist` }),
    );
    expect(isOn(one)).toBe(false);
    expect(row().textContent).toContain(`${calm.length - 1}/${calm.length}`);
    const all = screen.getByRole<HTMLInputElement>("checkbox", { name: "Todas las de Calma" });
    expect(all.indeterminate).toBe(true);
    await fireEvent.click(all);
    expect(calm.every(isOn)).toBe(true);
    await fireEvent.click(all);
    expect(calm.some(isOn)).toBe(false);
    expect(row().textContent).toContain("Sin música");
    const play = { name: "Reproducir Calma en toda la app" };
    expect(screen.getByRole<HTMLButtonElement>("button", play).disabled).toBe(true);
    await press("Desmarcar todas");
    expect(ALL_SONGS.some(isOn)).toBe(false);
    expect(screen.getByTestId("now-playing").textContent).toContain("No hay nada sonando");
    await press("Marcar todas");
    expect(profile.playlist.off).toEqual([]);
  });

  it("plays the song that is pressed, and the next of its style", async () => {
    render(PlaylistSettings);
    await fireEvent.click(row());
    await press(`Reproducir ${inLocale(two.title)}`);
    const bar = screen.getByTestId("now-playing");
    expect(bar.textContent).toContain(inLocale(two.title));
    expect(bar.textContent).toContain("Calma");
    const controls = within(screen.getByRole("region", { name: "Lo que suena" }));
    await fireEvent.click(controls.getByRole("button", { name: "Siguiente" }));
    expect(nowPlaying.song).toBe(three);
  });

  it("chooses a playlist for the whole app, all of them at random, or each game's", async () => {
    render(PlaylistSettings);
    const own = screen.getByRole("button", { name: /^Según el juego/ });
    expect(own.getAttribute("aria-pressed")).toBe("true");
    await press("Reproducir Tropical en toda la app");
    expect(profile.playlist.pick).toBe("tropical");
    expect(nowPlaying.song?.category).toBe("tropical");
    expect(own.getAttribute("aria-pressed")).toBe("false");
    await fireEvent.click(screen.getByRole("button", { name: /^Todo al azar/ }));
    expect(profile.playlist).toMatchObject({ pick: "all", shuffle: true });
    await press("Al azar");
    await press("Repetir la canción");
    expect(profile.playlist).toMatchObject({ pick: "all", shuffle: false, repeat: true });
    await fireEvent.click(own);
    expect(profile.playlist.pick).toBeNull();
  });

  it("says where each playlist plays", () => {
    render(PlaylistSettings);
    expect(row().textContent).toContain("Mahjong");
    expect(screen.getByRole("button", { name: /^Lounge/ }).textContent).toContain("Menús");
  });
});
