import { fireEvent, render, screen } from "@testing-library/svelte";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { answer, cardLabel, cards, l, levelOf, lowest, type Course } from "./course";
import { courseProblems } from "./check";
import Icon from "$lib/components/Icon.svelte";
import CourseMap from "./CourseMap.svelte";
import LessonPage from "./LessonPage.svelte";
import { completeLevel, nextLevel, progressOf, resetProgress, stars } from "./progress.svelte";

const { goto, createTable } = vi.hoisted(() => ({ goto: vi.fn(), createTable: vi.fn() }));
vi.mock("$app/navigation", () => ({ goto }));
vi.mock("$lib/table/create", () => ({ createTable }));

const course: Course = {
  game: "prueba",
  base: "/prueba",
  name: "Prueba",
  intro: l("Un curso.", "A course."),
  levels: [
    {
      id: "uno",
      title: l("Primero", "First"),
      summary: l("Lo básico.", "The basics."),
      practice: {
        path: "/api/prueba",
        body: ({ name }) => ({ seats: [{ kind: "human", name }, { kind: "bot" }] }),
      },
      steps: [
        {
          kind: "info",
          title: l("Hola", "Hi"),
          body: l("Las **cartas**.", "The **cards**."),
          rows: [{ caption: l("Mesa", "Table"), cards: cards("7o J1") }],
        },
        {
          kind: "choice",
          prompt: l("¿Cuál?", "Which?"),
          options: [{ cards: cards("1e") }, { text: l("Ninguna", "None") }],
          answer: 1,
          explain: l("Ninguna.", "None."),
        },
        {
          kind: "number",
          prompt: l("¿Cuánto?", "How much?"),
          answer: 7,
          explain: l("Siete.", "Seven."),
        },
      ],
    },
    {
      id: "dos",
      title: l("Segundo", "Second"),
      summary: l("Más.", "More."),
      practice: { path: "/api/prueba", body: () => ({ seats: [{ kind: "human" }] }) },
      steps: [{ kind: "info", title: l("Fin", "End"), body: l("Listo.", "Done.") }],
    },
  ],
};

describe("course helpers", () => {
  it("reads card codes, comodines included", () => {
    expect(cards("7o 12e  1b J2")).toEqual([
      { number: 7, suit: "oro" },
      { number: 12, suit: "espada" },
      { number: 1, suit: "basto" },
      { number: 2, suit: "comodin" },
    ]);
    expect(() => cards("13o")).toThrow();
    expect(cardLabel(cards("J1")[0])).toBe("comodín");
    expect(cardLabel(cards("3c")[0])).toBe("3 de copas");
  });

  it("finds the one right option, and refuses none or several", () => {
    expect(answer([1, 2, 3], (n) => n === 2)).toBe(1);
    expect(() => answer([1, 2, 3], (n) => n > 1)).toThrow();
    expect(() => answer([1, 2, 3], (n) => n > 5)).toThrow();
    expect(lowest([3, 1, 2], (n) => n)).toBe(1);
    expect(() => lowest([1, 1], (n) => n)).toThrow();
    expect(levelOf(course, "dos")?.id).toBe("dos");
  });

  it("finds a broken course", () => {
    expect(courseProblems(course)).toEqual([]);
    const broken: Course = {
      ...course,
      levels: [
        {
          ...course.levels[0],
          practice: { path: "", body: () => ({ seats: [{ kind: "bot" }] }) },
          steps: [
            {
              kind: "choice",
              prompt: l("", ""),
              options: [{}],
              answer: 3,
              explain: l("x", "x"),
              rows: [{ cards: [{ number: 13, suit: "oro" }] }],
            },
            { kind: "number", prompt: l("x", "x"), answer: 1.5, explain: l("x", "x") },
          ],
        },
        { ...course.levels[1], id: "uno", steps: [] },
      ],
    };
    expect(courseProblems(broken)).toEqual([
      "uno: practice needs one human",
      "uno step 1: missing text",
      "uno step 1: bad card",
      "uno step 1: fewer than two options",
      "uno step 1: answer out of range",
      "uno step 1: empty option",
      "uno step 2: answer not a whole number",
      "uno: repeated id",
      "uno: no steps",
    ]);
  });
});

describe("progress", () => {
  beforeEach(() => {
    localStorage.clear();
    resetProgress("prueba");
  });

  it("keeps each game's best score and suggests the next level", () => {
    expect(nextLevel(course)?.id).toBe("uno");
    completeLevel("prueba", "uno", 1, 2);
    completeLevel("prueba", "uno", 0, 2); // a worse replay keeps the best
    expect(progressOf("prueba").uno).toEqual({ correct: 1, total: 2 });
    expect(JSON.parse(localStorage.getItem("learn:prueba")!)).toEqual({
      uno: { correct: 1, total: 2 },
    });
    expect(nextLevel(course)?.id).toBe("dos");
    completeLevel("prueba", "dos", 0, 0);
    expect(nextLevel(course)).toBeUndefined();
    expect(progressOf("otro")).toEqual({});
  });

  it("gives stars by score", () => {
    expect(stars({ correct: 4, total: 4 })).toBe(3);
    expect(stars({ correct: 3, total: 4 })).toBe(2);
    expect(stars({ correct: 1, total: 4 })).toBe(1);
  });

  it("ignores stored junk", () => {
    localStorage.setItem("learn:junk", "[1]");
    expect(progressOf("junk")).toEqual({});
    localStorage.setItem("learn:bad", "{nope");
    expect(progressOf("bad")).toEqual({});
    localStorage.setItem("learn:mixed", JSON.stringify({ a: { correct: 2 }, b: "x" }));
    expect(progressOf("mixed")).toEqual({ a: { correct: 2, total: 2 } });
  });
});

describe("LessonPlayer", () => {
  beforeEach(() => {
    localStorage.clear();
    resetProgress("prueba");
    goto.mockReset();
    createTable.mockReset();
  });

  it("plays a level: reading, a wrong pick, a right number, then practice", async () => {
    render(LessonPage, { course, id: "uno" });
    expect(screen.getByText("Hola")).toBeTruthy();
    expect(screen.getAllByTestId("lesson-cards")).toHaveLength(1);
    await fireEvent.click(screen.getByRole("button", { name: /Continuar/ }));

    await fireEvent.click(screen.getByRole("button", { name: "1 de espadas" }));
    expect(screen.getByRole("status").textContent).toContain("No era esa.");
    expect(screen.getByRole("status").textContent).toContain("Respuesta: Ninguna.");
    // Back and forward keeps the answer.
    await fireEvent.click(screen.getByRole("button", { name: /Atrás/ }));
    await fireEvent.click(screen.getByRole("button", { name: /Continuar/ }));
    expect(screen.getByRole("status")).toBeTruthy();
    await fireEvent.click(screen.getByRole("button", { name: /Continuar/ }));

    const input = screen.getByRole("spinbutton");
    await fireEvent.input(input, { target: { value: "7" } });
    await fireEvent.click(screen.getByRole("button", { name: "Comprobar" }));
    expect(screen.getByRole("status").textContent).toContain("¡Esa es!");
    await fireEvent.keyDown(window, { key: "Enter" });

    expect(screen.getByTestId("lesson-done").textContent).toContain("1 de 2");
    expect(progressOf("prueba").uno).toEqual({ correct: 1, total: 2 });
    expect(screen.getByRole("link", { name: "Siguiente nivel" }).getAttribute("href")).toBe(
      "/prueba/learn/dos",
    );

    createTable.mockResolvedValueOnce({ error: "sin red" });
    await fireEvent.click(screen.getByRole("button", { name: "Practicar contra un bot" }));
    await vi.waitFor(() => expect(screen.getByText("sin red")).toBeTruthy());
    expect(createTable).toHaveBeenCalledWith(
      expect.objectContaining({
        path: "/api/prueba",
        people: [expect.any(String), null],
      }),
    );
    createTable.mockResolvedValueOnce({ id: "local.1" });
    await fireEvent.click(screen.getByRole("button", { name: "Practicar contra un bot" }));
    await vi.waitFor(() => expect(goto).toHaveBeenCalledWith("/play/local.1"));

    await fireEvent.click(screen.getByRole("button", { name: "Repetir" }));
    expect(screen.getByText("Hola")).toBeTruthy();
  });

  it("goes back to the course after the last level", async () => {
    completeLevel("prueba", "uno", 2, 2);
    render(LessonPage, { course, id: "dos" });
    await fireEvent.click(screen.getByRole("button", { name: /Continuar/ }));
    // The cross on top, and the button once there is no next level.
    const back = screen.getAllByRole("link", { name: "Volver al camino" });
    expect(back.map((link) => link.getAttribute("href"))).toEqual([
      "/prueba/learn",
      "/prueba/learn",
    ]);
  });

  it("says so when the level doesn't exist", () => {
    render(LessonPage, { course, id: "nada" });
    expect(screen.getByText(/Nivel no encontrado/)).toBeTruthy();
  });
});

describe("CourseMap", () => {
  beforeEach(() => {
    localStorage.clear();
    resetProgress("prueba");
  });

  it("reads a game's stored progress the first time it draws", () => {
    localStorage.setItem("learn:fresh", JSON.stringify({ uno: { correct: 2, total: 2 } }));
    render(CourseMap, { course: { ...course, game: "fresh" } });
    expect(screen.getByLabelText("3/3")).toBeTruthy();
    expect(screen.getByTestId("up-next").getAttribute("href")).toBe("/prueba/learn/dos");
  });

  it("lists the levels, the next one first, and resets", async () => {
    render(CourseMap, { course });
    expect(screen.getByTestId("up-next").getAttribute("href")).toBe("/prueba/learn/uno");
    expect(screen.getByTestId("up-next").textContent).toContain("Empezar");
    expect(screen.queryByText("Reiniciar progreso")).toBeNull();
    completeLevel("prueba", "uno", 2, 2);
    await vi.waitFor(() => expect(screen.getByTestId("up-next").textContent).toContain("Segundo"));
    expect(screen.getByLabelText("3/3")).toBeTruthy();
    completeLevel("prueba", "dos", 0, 0);
    await vi.waitFor(() => expect(screen.getByText(/No queda nada por enseñarte/)).toBeTruthy());
    await fireEvent.click(screen.getByText("Reiniciar progreso"));
    expect(screen.getByTestId("up-next").getAttribute("href")).toBe("/prueba/learn/uno");
  });
});

describe("a one-player game's course", () => {
  const solo: Course = {
    ...course,
    game: "solo",
    levels: [
      {
        ...course.levels[1],
        practice: { href: "/prueba/play" },
        steps: [
          {
            kind: "info",
            title: l("Fichas", "Tiles"),
            body: l("Mirá.", "Look."),
            figure: { component: Icon, props: { name: "dice", class: "the-figure" } },
          },
        ],
      },
    ],
  };

  it("draws the game's own figures, and practises on its page", async () => {
    goto.mockClear();
    const { container } = render(LessonPage, { course: solo, id: "dos" });
    expect(container.querySelector(".the-figure")).toBeTruthy();
    await fireEvent.click(screen.getByRole("button", { name: /Seguir|Continuar/ }));
    await fireEvent.click(screen.getByRole("button", { name: "Jugar una partida" }));
    expect(goto).toHaveBeenCalledWith("/prueba/play");
  });

  it("is checked like any other", () => {
    expect(courseProblems(solo)).toEqual([]);
    const bad = { ...solo, levels: [{ ...solo.levels[0], practice: { href: "prueba" } }] };
    expect(courseProblems(bad)).toEqual(["dos: practice needs a page"]);
  });
});
