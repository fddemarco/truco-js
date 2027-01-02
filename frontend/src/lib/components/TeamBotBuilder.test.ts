import { fireEvent, render, screen } from "@testing-library/svelte";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { loadTeamBots } from "$lib/bots/teams";
import TeamBotBuilder from "./TeamBotBuilder.svelte";

describe("TeamBotBuilder", () => {
  beforeEach(() => localStorage.clear());

  it("builds a core with a signal layer and keeps it in this browser", async () => {
    const onChange = vi.fn();
    render(TeamBotBuilder, { onChange });
    expect(screen.getByText("Todavía no armaste ninguno.")).toBeTruthy();
    await fireEvent.click(screen.getByRole("button", { name: /Nuevo bot/ }));
    const form = screen.getByRole("form");
    await fireEvent.change(form.querySelector("select[name=team-bot-core]")!, {
      target: { value: "caller" },
    });
    await fireEvent.change(form.querySelector("select[name=team-bot-layer]")!, {
      target: { value: "mute" },
    });
    await fireEvent.click(screen.getByRole("button", { name: "Pez" }));
    await fireEvent.submit(form);
    expect(onChange).toHaveBeenCalled();
    expect(loadTeamBots()).toMatchObject([
      { name: "Pagador callado", core: "caller", layer: "mute", marker: "fish" },
    ]);
    expect(screen.getByText("Se borra en 30 días")).toBeTruthy();
    // Its picture wears the marker.
    expect(screen.getByTestId("marker").dataset.marker).toBe("fish");
  });

  it("deletes a saved bot once confirmed", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    localStorage.setItem(
      "teamBots",
      JSON.stringify([{ id: "a", name: "Mío", core: "sheriff", layer: "live", at: Date.now() }]),
    );
    render(TeamBotBuilder);
    expect(screen.getByText("Mío")).toBeTruthy();
    await fireEvent.click(screen.getByRole("button", { name: "Borrar" }));
    expect(loadTeamBots()).toEqual([]);
    expect(screen.queryByText("Mío")).toBeNull();
  });
});
