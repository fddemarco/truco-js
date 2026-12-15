import { describe, expect, it } from "vitest";
import { ASSISTED_RIVALS, DEFAULT_ASSISTED_RIVAL, assistedSeats } from "./practice";

describe("assisted mode's game", () => {
  it("offers the champion's levels from the easiest, and starts with the easiest", () => {
    expect(ASSISTED_RIVALS.length).toBeGreaterThan(1);
    const elos = ASSISTED_RIVALS.map((b) => b.elo);
    expect(elos).toEqual([...elos].sort((a, b) => a - b));
    expect(DEFAULT_ASSISTED_RIVAL).toBe(ASSISTED_RIVALS[0].key);
  });

  it("seats the player first and the rival as a bot this browser plays", () => {
    const [me, rival] = assistedSeats(DEFAULT_ASSISTED_RIVAL, "Ana", "novato");
    expect(me).toMatchObject({ kind: "human", name: "Ana", character: "novato" });
    expect(rival).toMatchObject({ kind: "client_bot", client_bot: DEFAULT_ASSISTED_RIVAL });
    expect(rival.marker).toBeTruthy();
  });
});
