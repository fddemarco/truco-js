import { render, screen } from "@testing-library/svelte";
import { expect, it, vi } from "vitest";
import LessonCard from "./LessonCard.svelte";
import { dealLesson } from "./table";

vi.mock("./table", () => ({ dealLesson: vi.fn(async () => ({ error: "No hay mesa" })) }));
vi.mock("$lib/local/localTable", () => ({ warmLocalTable: vi.fn() }));

it("tries once to go straight to the table, and says why it couldn't", async () => {
  render(LessonCard, { now: true, onStuck: vi.fn() });
  expect((await screen.findByRole("alert")).textContent).toBe("No hay mesa");
  await new Promise((done) => setTimeout(done));
  expect(dealLesson).toHaveBeenCalledOnce();
});
