import { describe, expect, it } from "vitest";
import { i18n, preferredLocale, setLocale, t } from "./i18n.svelte";

describe("i18n", () => {
  it("starts in the browser's language and switches locale", () => {
    // test-setup.ts gives the tests a Spanish-speaking browser.
    expect(i18n.locale).toBe("es");
    expect(t("nav.rules")).toBe("Reglamento");
    setLocale("en");
    expect(t("nav.rules")).toBe("Rules");
    expect(localStorage.getItem("locale")).toBe("en");
    setLocale("es");
  });

  it("takes the first preferred language the app speaks", () => {
    expect(preferredLocale(["en-US", "en"])).toBe("en");
    expect(preferredLocale(["es-AR", "en"])).toBe("es");
    expect(preferredLocale(["fr-FR", "EN-gb", "es"])).toBe("en");
  });

  it("falls back to Spanish when the browser asks for none of them", () => {
    expect(preferredLocale(["pt-BR", "it"])).toBe("es");
    expect(preferredLocale([])).toBe("es");
  });
});
