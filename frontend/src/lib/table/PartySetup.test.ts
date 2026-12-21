import { fireEvent, render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import PartySetup from "./PartySetup.svelte";

describe("Modo Fiesta on a card game's setup page", () => {
  it("is off by default and warns that browser bots sit as server bots once on", async () => {
    render(PartySetup, { props: { value: "off", intro: "Cada 10 puntos", swapped: true } });
    expect(screen.getByText("Cada 10 puntos")).toBeTruthy();
    expect((screen.getByRole("radio", { name: /Apagado/ }) as HTMLInputElement).checked).toBe(true);
    expect(screen.queryByText(/no juegan el Modo Fiesta/)).toBeNull();
    await fireEvent.click(screen.getByRole("radio", { name: /Caos/ }));
    expect(screen.getByText(/no juegan el Modo Fiesta/)).toBeTruthy();
  });
});
