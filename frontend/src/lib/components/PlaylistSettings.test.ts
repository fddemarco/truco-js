import { fireEvent, render, screen, within } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nowPlaying, setPlaylist } from "$lib/audio.svelte";
import { DEFAULT_PROFILE, profile, updateProfile } from "$lib/profile.svelte";
import { ALL_SONGS, GAME_MUSIC, isOn } from "$lib/songs";
import PlaylistSettings from "./PlaylistSettings.svelte";

const [one, two, three] = GAME_MUSIC.poker;

describe("PlaylistSettings", () => {
  beforeEach(() => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockReturnValue();
    vi.spyOn(HTMLMediaElement.prototype, "load").mockReturnValue();
    updateProfile({ playlist: DEFAULT_PROFILE.playlist, muted: false });
    setPlaylist("settings");
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  const poker = () => screen.getByRole("button", { name: /^Póker/ });

  it("ticks songs one by one, by game and all at once", async () => {
    render(PlaylistSettings);
    expect(screen.getByText(`${ALL_SONGS.length} de ${ALL_SONGS.length} canciones`)).toBeTruthy();
    expect(screen.queryByText(one.title)).toBeNull(); // folded
    await fireEvent.click(poker());
    await fireEvent.click(screen.getByRole("checkbox", { name: `${one.title}, en la playlist` }));
    expect(isOn(one)).toBe(false);
    expect(poker().textContent).toContain("2/3");
    const game = screen.getByRole<HTMLInputElement>("checkbox", { name: "Todas las de Póker" });
    expect(game.indeterminate).toBe(true);
    await fireEvent.click(game);
    expect([one, two, three].every(isOn)).toBe(true);
    await fireEvent.click(game);
    expect([one, two, three].some(isOn)).toBe(false);
    expect(poker().textContent).toContain("Sin música");
    await fireEvent.click(screen.getByRole("button", { name: "Desmarcar todas" }));
    expect(ALL_SONGS.some(isOn)).toBe(false);
    expect(screen.getByTestId("now-playing").textContent).toContain("No hay nada sonando");
    await fireEvent.click(screen.getByRole("button", { name: "Marcar todas" }));
    expect(profile.playlist.off).toEqual([]);
  });

  it("plays the song that is pressed, and the next", async () => {
    render(PlaylistSettings);
    await fireEvent.click(poker());
    await fireEvent.click(screen.getByRole("button", { name: `Reproducir ${two.title}` }));
    const bar = screen.getByTestId("now-playing");
    expect(bar.textContent).toContain(two.title);
    expect(bar.textContent).toContain("Póker");
    const controls = within(screen.getByRole("region", { name: "Lo que suena" }));
    await fireEvent.click(controls.getByRole("button", { name: "Siguiente" }));
    expect(nowPlaying.song).toBe(three);
  });

  it("keeps how it plays", async () => {
    render(PlaylistSettings);
    await fireEvent.click(screen.getByRole("radio", { name: /Mi playlist/ }));
    await fireEvent.click(screen.getByRole("button", { name: "Mezclar" }));
    await fireEvent.click(screen.getByRole("button", { name: "Repetir la canción" }));
    expect(profile.playlist).toMatchObject({ everywhere: true, shuffle: true, repeat: true });
    expect(screen.getByRole("button", { name: "Mezclar" }).getAttribute("aria-pressed")).toBe(
      "true",
    );
  });
});
