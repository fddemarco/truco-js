<script lang="ts">
  import { page } from "$app/state";
  import ControlScheme from "$lib/components/ControlScheme.svelte";
  import CharacterPicker from "$lib/components/CharacterPicker.svelte";
  import HowToPlay from "$lib/components/HowToPlay.svelte";
  import KeyBindings from "$lib/components/KeyBindings.svelte";
  import LanguageSettings from "$lib/components/LanguageSettings.svelte";
  import LookSettings from "$lib/components/LookSettings.svelte";
  import ThemeSettings from "$lib/components/ThemeSettings.svelte";
  import PageHeader from "$lib/components/PageHeader.svelte";
  import SoundSettings from "$lib/components/SoundSettings.svelte";
  import VoiceCameraSettings from "$lib/components/VoiceCameraSettings.svelte";
  import SpeedSettings from "$lib/components/SpeedSettings.svelte";
  import CardSizeSettings from "$lib/components/CardSizeSettings.svelte";
  import { t, type MessageKey } from "$lib/i18n.svelte";
  import { isSettingsSection } from "$lib/menu";
  import { profile, updateProfile } from "$lib/profile.svelte";

  // One settings page, opened from the hub (/settings). Changes apply as they are made: there
  // is no save button, and the back link returns to the hub.
  const section = $derived(isSettingsSection(page.params.section) ? page.params.section : null);
</script>

<div
  class="mx-auto space-y-5 {section === 'howto' || section === 'controls'
    ? 'max-w-4xl'
    : 'max-w-2xl'}"
>
  <PageHeader
    title={section ? t(`settings.${section}` as MessageKey) : t("settings.title")}
    back="/settings"
    backLabel={t("settings.title")}
  />

  <div class="card">
    {#if section === "profile"}
      <div class="space-y-4">
        <label class="block max-w-sm">
          <span class="text-sm font-semibold">{t("profile.name")}</span>
          <input
            class="input mt-1"
            maxlength="40"
            value={profile.name}
            onchange={(e) => {
              if (e.currentTarget.value.trim()) updateProfile({ name: e.currentTarget.value });
            }}
          />
        </label>
        <div>
          <p class="mb-1 text-sm font-semibold">{t("profile.character")}</p>
          <CharacterPicker
            value={profile.character}
            onChange={(c) => c && updateProfile({ character: c })}
          />
        </div>
      </div>
    {:else if section === "controls"}
      <!-- One block per input method: the keys, then how cards, cantos and señas are played. -->
      <div class="space-y-6">
        <section class="space-y-3" aria-labelledby="controls-keyboard">
          <h2 id="controls-keyboard" class="font-semibold">{t("settings.controls.keyboard")}</h2>
          <KeyBindings />
        </section>
        <section class="space-y-3" aria-labelledby="controls-touch">
          <h2 id="controls-touch" class="font-semibold">{t("controls.touchTitle")}</h2>
          <ControlScheme />
        </section>
      </div>
    {:else if section === "inputs"}
      <VoiceCameraSettings />
    {:else if section === "speed"}
      <SpeedSettings />
    {:else if section === "look"}
      <LookSettings />
    {:else if section === "cards"}
      <CardSizeSettings />
    {:else if section === "sound"}
      <SoundSettings />
    {:else if section === "language"}
      <LanguageSettings />
    {:else if section === "theme"}
      <ThemeSettings />
    {:else if section === "howto"}
      <HowToPlay />
    {:else}
      <p role="alert">{t("settings.notFound")}</p>
    {/if}
  </div>
</div>
