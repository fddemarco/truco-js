import { describe, expect, it } from "vitest";
import { t } from "$lib/i18n.svelte";
import { legacySettingsTab, settingsSummary } from "./menu";
import { DEFAULT_PROFILE } from "./profile.svelte";

describe("settings menu", () => {
  it("sends the old ?tab= links to their page", () => {
    expect(legacySettingsTab("keys")).toBe("controls");
    expect(legacySettingsTab("sound")).toBe("sound");
    expect(legacySettingsTab("nope")).toBeNull();
    expect(legacySettingsTab(null)).toBeNull();
  });

  it("sums up what each page is set to now", () => {
    const profile = { ...DEFAULT_PROFILE, name: "Ana", musicVolume: 0.4, sfxVolume: 0.8 };
    expect(settingsSummary("profile", profile, "es", t)).toMatch(/^Ana · /);
    expect(settingsSummary("sound", profile, "es", t)).toBe("Música 40% · Efectos 80%");
    expect(settingsSummary("sound", { ...profile, muted: true }, "es", t)).toBe("Todo silenciado");
    expect(settingsSummary("controls", { ...profile, keys: "custom" }, "es", t)).toBe(
      "Mantener para confirmar · teclado: Personalizada",
    );
    expect(settingsSummary("language", profile, "en", t)).toBe("English");
    expect(settingsSummary("inputs", { ...profile, camera: true }, "es", t)).toBe(
      "Voz: no · Cámara: sí",
    );
    expect(settingsSummary("speed", profile, "es", t)).toBe(
      "1v1 Instantánea · 2v2 Rápida · 3v3 Normal",
    );
    expect(settingsSummary("cards", profile, "es", t)).toBe("Pequeño · 100%");
    expect(settingsSummary("cards", { ...profile, cardScale: 1.35 }, "es", t)).toBe("135%");
  });
});
