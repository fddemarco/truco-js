import { fireEvent, render, screen } from "@testing-library/svelte";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Level } from "$lib/tutorial/levels";
import Lesson from "./Lesson.svelte";

vi.mock("$app/navigation", () => ({ goto: vi.fn() }));

const text = (es: string) => ({ es, en: es });
const level: Level = {
  id: "cartas",
  tier: "basic",
  card: "1e",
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
    expect(screen.getByRole("status").textContent).toContain("¡Esa es!");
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
    expect(screen.getByRole("status").textContent).toContain("¡Esa es!");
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
    expect(screen.getByTestId("thumbs").textContent).toContain("cada punto suma 6");
    await fireEvent.click(screen.getByRole("button", { name: "Querer" }));
    // The formulas are typeset with KaTeX.
    expect(screen.getByTestId("cheatsheet").querySelector(".katex")).toBeTruthy();
    expect(screen.getByTestId("cheatsheet").textContent).toContain("Querer");
    expect(screen.queryByTestId("lesson-step")).toBeNull();
    await fireEvent.click(screen.getByRole("button", { name: /Volver a la lección/ }));
    expect(screen.getByRole("status").textContent).toContain("¡Esa es!");
  });

  it("draws each ronda's result as a win, lose or draw marker, with the colour guide", () => {
    const mano: Level = {
      ...level,
      steps: [{ kind: "mano", rondas: ["you", "rival", "parda"], mano: "you", explain: text("") }],
    };
    render(Lesson, { level: mano });
    expect(screen.getByTestId("color-guide")).toBeTruthy();
    const rondas = screen.getByTestId("lesson-step").querySelectorAll("li [data-result]");
    expect([...rondas].map((m) => m.getAttribute("data-result"))).toEqual(
      expect.arrayContaining(["win", "lose", "draw"]),
    );
    expect(screen.getAllByRole("img", { name: "Parda" })).toHaveLength(2); // guide + ronda 3
  });

  it("offers a practice game against the level's rival, with the champion's hints", async () => {
    const practice = { ...level.practice, rival: "zorro" };
    render(Lesson, { level: { ...level, practice, steps: level.steps.slice(0, 1) } });
    await fireEvent.click(screen.getByRole("button", { name: /Continuar/ }));
    expect(screen.getByTestId("lesson-done").textContent).toContain("Un mano a mano contra Zorro");
  });

  it("answers once per step", async () => {
    render(Lesson, { level: { ...level, steps: level.steps.slice(1) } });
    await fireEvent.click(screen.getByRole("button", { name: "12 de oros" }));
    expect((screen.getByRole("button", { name: "7 de copas" }) as HTMLButtonElement).disabled).toBe(
      true,
    );
  });
});
