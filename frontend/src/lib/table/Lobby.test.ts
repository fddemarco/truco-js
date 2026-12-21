import { fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { GameView } from "$lib/api/client";
import { CHARACTERS } from "$lib/avatar/avatar";
import Lobby from "./Lobby.svelte";

function lobby(seats: Partial<GameView["seats"][number]>[], started = false): GameView {
  return {
    started,
    team_names: ["A", "B"],
    seats: seats.map((s, i) => ({
      seat: i,
      team: i % 2,
      name: `P${i}`,
      character: CHARACTERS[i],
      kind: "human",
      joined: false,
      online: false,
      ...s,
    })),
  } as unknown as GameView;
}

const props = (view: GameView, over: Record<string, unknown> = {}) => ({
  view,
  mySeats: [],
  isHost: false,
  url: "http://x/play/g1",
  gameName: "truco",
  onJoin: vi.fn(),
  onReset: vi.fn(),
  ...over,
});

describe("Lobby", () => {
  it("counts down to the time the table closes if its seats don't fill", async () => {
    vi.useFakeTimers();
    try {
      const now = Date.now();
      const view = { ...lobby([{}, {}]), lobby_until: now + 90_500 } as GameView;
      // The server's clock is 10 s ahead of this device's.
      render(Lobby, props(view, { offset: 10_000 }));
      expect(screen.getByTestId("lobby-countdown").textContent).toContain("1:21");
      await vi.advanceTimersByTimeAsync(2000);
      expect(screen.getByTestId("lobby-countdown").textContent).toContain("1:19");
    } finally {
      vi.useRealTimers();
    }
  });

  it("shows no countdown once the game started or without a deadline", () => {
    render(Lobby, props({ ...lobby([{ joined: true }], true), lobby_until: 1 } as GameView));
    expect(screen.queryByTestId("lobby-countdown")).toBeNull();
    render(Lobby, props(lobby([{}])));
    expect(screen.queryByTestId("lobby-countdown")).toBeNull();
  });

  it("lets a newcomer join an open seat", async () => {
    const view = lobby([{ joined: true, online: true }, {}, { kind: "bot", joined: true }]);
    const p = props(view);
    render(Lobby, p);
    const buttons = screen.getAllByRole("button", { name: "Unirme" });
    expect(buttons).toHaveLength(1);
    await fireEvent.click(buttons[0]);
    expect(p.onJoin).toHaveBeenCalledWith(1);
  });

  it("offers to free other players' seats only to the host", async () => {
    const view = lobby([{ joined: true, online: true }, { joined: true }]);
    render(Lobby, props(view, { mySeats: [0] }));
    expect(screen.queryByRole("button", { name: "Liberar asiento" })).toBeNull();
  });

  it("the host frees a seat, never their own", async () => {
    const view = lobby([{ joined: true, online: true }, { joined: true }]);
    const p = props(view, { mySeats: [0], isHost: true });
    render(Lobby, p);
    const free = screen.getAllByRole("button", { name: "Liberar asiento" });
    expect(free).toHaveLength(1);
    await fireEvent.click(free[0]);
    expect(p.onReset).toHaveBeenCalledWith(1);
  });

  it("says when there's no seat left", () => {
    render(Lobby, props(lobby([{ joined: true }], true)));
    expect(screen.getByText(/No quedan asientos libres/)).toBeTruthy();
  });

  it("adds the game's word on each seat", () => {
    const view = lobby([{ joined: true }, {}]);
    render(Lobby, props(view, { seatNote: (seat: number) => (seat ? "Los Teros" : null) }));
    expect(screen.getByText(/Los Teros ·/)).toBeTruthy();
  });

  describe("sharing the link", () => {
    afterEach(() => vi.unstubAllGlobals());

    it("opens the system's share sheet with the invite and the link", async () => {
      const share = vi.fn().mockResolvedValue(undefined);
      vi.stubGlobal("navigator", { ...navigator, share });
      render(Lobby, props(lobby([{ joined: true }, {}])));
      await fireEvent.click(screen.getByRole("button", { name: "Compartir" }));
      expect(share).toHaveBeenCalledWith({
        text: "¡Sumate a mi partida de truco!",
        url: "http://x/play/g1",
      });
    });

    it("copies the link when the share sheet fails, not when it is closed", async () => {
      const writeText = vi.fn().mockResolvedValue(undefined);
      const share = vi
        .fn()
        .mockRejectedValueOnce(new DOMException("closed", "AbortError"))
        .mockRejectedValueOnce(new DOMException("denied", "NotAllowedError"));
      vi.stubGlobal("navigator", { ...navigator, share, clipboard: { writeText } });
      render(Lobby, props(lobby([{ joined: true }, {}])));
      const button = screen.getByRole("button", { name: "Compartir" });
      await fireEvent.click(button);
      expect(writeText).not.toHaveBeenCalled();
      await fireEvent.click(button);
      expect(writeText).toHaveBeenCalledWith("http://x/play/g1");
      expect(await screen.findByText("¡Copiado!")).toBeTruthy();
    });

    it("links to WhatsApp and Telegram where there is no share sheet", () => {
      vi.stubGlobal("navigator", { ...navigator, share: undefined });
      render(Lobby, props(lobby([{ joined: true }, {}])));
      expect(screen.queryByRole("button", { name: "Compartir" })).toBeNull();
      const text = encodeURIComponent("¡Sumate a mi partida de truco! http://x/play/g1");
      expect(screen.getByRole("link", { name: "WhatsApp" }).getAttribute("href")).toBe(
        `https://wa.me/?text=${text}`,
      );
      expect(screen.getByRole("link", { name: "Telegram" }).getAttribute("href")).toContain(
        "https://t.me/share/url?url=http%3A%2F%2Fx%2Fplay%2Fg1",
      );
    });

    it("names the game in the invite", async () => {
      const share = vi.fn().mockResolvedValue(undefined);
      vi.stubGlobal("navigator", { ...navigator, share });
      render(Lobby, props(lobby([{ joined: true }, {}]), { gameName: "escoba de 15" }));
      await fireEvent.click(screen.getByRole("button", { name: "Compartir" }));
      expect(share.mock.calls[0][0].text).toBe("¡Sumate a mi partida de escoba de 15!");
    });

    it("hides the invite once the game has started", () => {
      render(Lobby, props(lobby([{ joined: true }, {}], true)));
      expect(screen.queryByRole("button", { name: /Copiar enlace/ })).toBeNull();
    });
  });
});
