import { fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, beforeEach, expect, it } from "vitest";
import { i18n } from "$lib/i18n.svelte";
import Cheatsheet from "./Cheatsheet.svelte";

const before = i18n.locale;
beforeEach(() => (i18n.locale = "es"));
afterEach(() => (i18n.locale = before));

it("opens with the quick counts, then shows one formula over its chart", async () => {
  render(Cheatsheet);
  expect(screen.getByTestId("thumbs").textContent).toContain("cada punto suma 6");
  await fireEvent.click(screen.getByRole("button", { name: "Querer" }));
  expect(screen.queryByTestId("thumbs")).toBeNull();
  // The formulas are typeset with KaTeX.
  expect(screen.getByTestId("cheatsheet").querySelector(".katex")).toBeTruthy();
  expect(screen.getByTestId("stat-breakEven")).toBeTruthy();
});
