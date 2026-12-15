import { fireEvent, render, screen } from "@testing-library/svelte";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Level } from "$lib/tutorial/levels";
import Lesson from "./Lesson.svelte";

vi.mock("$app/navigation", () => ({ goto: vi.fn() }));

const text = (es: string) => ({ es, en: es });
const level: Level = {
  id: "cartas",
  table: "1v1",
  title: text("Prueba"),
  summary: text(""),
  practice: { format: "pica_pica", mode: "strict" },
  steps: [
    { kind: "info", title: text("Hola"), body: text("Las **bravas**."), cards: "1e 1b" },
    {
      kind: "ronda",
      plays: [
        ["you", "7c"],
        ["rival", "12o"],
      ],
      explain: text("El 12 gana."),
    },
    { kind: "tanto", hand: "7e 6e 3b" },
  ],
};

describe("Lesson", () => {
  beforeEach(() => localStorage.clear());

  it("walks through the steps, checks answers and records the level", async () => {
    render(Lesson, { level });
    expect(screen.getByText("Hola")).toBeTruthy();
    await fireEvent.click(screen.getByRole("button", { name: /Continuar/ }));

    // A wrong pick shows the right card and the explanation.
    await fireEvent.click(screen.getByRole("button", { name: "7 de copas" }));
    expect(screen.getByRole("status").textContent).toContain("12 de oros");
    expect(screen.getByRole("status").textContent).toContain("El 12 gana.");
    await fireEvent.click(screen.getByRole("button", { name: /Continuar/ }));

    await fireEvent.input(screen.getByRole("spinbutton"), { target: { value: "33" } });
    await fireEvent.click(screen.getByRole("button", { name: "Comprobar" }));
    expect(screen.getByRole("status").textContent).toContain("¡Bien!");
    await fireEvent.click(screen.getByRole("button", { name: /Continuar/ }));

    expect(screen.getByTestId("lesson-done").textContent).toContain("1 de 2 respuestas correctas");
    expect(JSON.parse(localStorage.getItem("tutorial:progress")!)).toEqual({
      cartas: { correct: 1, total: 2 },
    });
  });

  it("goes back to earlier steps, keeping their answers and the score", async () => {
    render(Lesson, { level });
    expect(screen.queryByRole("button", { name: /Atrás/ })).toBeNull();
    await fireEvent.click(screen.getByRole("button", { name: /Continuar/ }));
    await fireEvent.click(screen.getByRole("button", { name: "12 de oros" }));
    await fireEvent.click(screen.getByRole("button", { name: /Continuar/ }));

    await fireEvent.click(screen.getByRole("button", { name: /Atrás/ }));
    expect(screen.getByRole("status").textContent).toContain("¡Bien!");
    expect((screen.getByRole("button", { name: "7 de copas" }) as HTMLButtonElement).disabled).toBe(
      true,
    );
    await fireEvent.click(screen.getByRole("button", { name: /Atrás/ }));
    expect(screen.getByText("Hola")).toBeTruthy();

    await fireEvent.click(screen.getByRole("button", { name: /Continuar/ }));
    await fireEvent.click(screen.getByRole("button", { name: /Continuar/ }));
    await fireEvent.input(screen.getByRole("spinbutton"), { target: { value: "1" } });
    await fireEvent.click(screen.getByRole("button", { name: "Comprobar" }));
    await fireEvent.click(screen.getByRole("button", { name: /Continuar/ }));
    expect(screen.getByTestId("lesson-done").textContent).toContain("1 de 2 respuestas correctas");
  });

  it("opens the cheatsheet without losing the lesson's place", async () => {
    render(Lesson, { level });
    await fireEvent.click(screen.getByRole("button", { name: /Continuar/ }));
    await fireEvent.click(screen.getByRole("button", { name: "12 de oros" }));
    await fireEvent.click(screen.getByRole("button", { name: "Machete" }));
    expect(screen.getByTestId("cheatsheet").textContent).toContain("(Q − N) / 2Q");
    expect(screen.queryByTestId("lesson-step")).toBeNull();
    await fireEvent.click(screen.getByRole("button", { name: /Volver a la lección/ }));
    expect(screen.getByRole("status").textContent).toContain("¡Bien!");
  });

  it("answers once per step", async () => {
    render(Lesson, { level: { ...level, steps: level.steps.slice(1) } });
    await fireEvent.click(screen.getByRole("button", { name: "12 de oros" }));
    expect((screen.getByRole("button", { name: "7 de copas" }) as HTMLButtonElement).disabled).toBe(
      true,
    );
  });
});
