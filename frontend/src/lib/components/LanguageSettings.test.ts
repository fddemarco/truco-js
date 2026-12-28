import { fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, expect, it } from "vitest";
import { i18n, setLocale } from "$lib/i18n.svelte";
import LanguageSettings from "./LanguageSettings.svelte";

afterEach(() => {
  setLocale("es");
  localStorage.clear();
});

it("lights the current language and switches to the other, remembering it", async () => {
  render(LanguageSettings);
  const es = screen.getByRole("button", { name: "Español" });
  const en = screen.getByRole("button", { name: "English" });
  expect(es.getAttribute("aria-pressed")).toBe("true");
  expect(en.getAttribute("aria-pressed")).toBe("false");
  await fireEvent.click(en);
  expect(i18n.locale).toBe("en");
  expect(localStorage.getItem("locale")).toBe("en");
  expect(en.getAttribute("aria-pressed")).toBe("true");
  expect(screen.getByRole("group", { name: "Language" })).toBeTruthy();
});
