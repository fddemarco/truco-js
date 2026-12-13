<script lang="ts">
  import { t, type MessageKey } from "$lib/i18n.svelte";
  import {
    bindable,
    commandLabel,
    KEY_PRESETS,
    KEY_GROUPS,
    keyLabel,
    PRESET_BINDINGS,
    rebind,
    type Command,
    type KeyChoice,
  } from "$lib/keys";
  import { bindings, profile, updateProfile } from "$lib/profile.svelte";
  import { CONTROL_SCHEMES } from "$lib/controls";

  const TOUCH: MessageKey[] = [
    "controls.touch.cards",
    "controls.touch.cantos",
    "controls.touch.senas",
    "controls.touch.look",
  ];

  const CHOICES: KeyChoice[] = [...KEY_PRESETS, "custom"];

  const current = $derived(bindings());
  const custom = $derived(profile.keys === "custom");
  let capturing = $state<Command | null>(null);

  function choose(choice: KeyChoice) {
    capturing = null;
    if (choice === "custom" && profile.keys !== "custom") {
      // Custom starts from the keys in use, so nothing changes until the player edits it.
      updateProfile({ keys: "custom", customKeys: { ...current } });
    } else {
      updateProfile({ keys: choice });
    }
  }

  function resetTo(preset: (typeof KEY_PRESETS)[number]) {
    updateProfile({ customKeys: { ...PRESET_BINDINGS[preset] } });
  }

  // Capture the next key press for the command being edited.
  function capture(e: KeyboardEvent) {
    if (!capturing) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.code === "Escape") {
      capturing = null;
      return;
    }
    if (e.code === "Backspace" || e.code === "Delete") {
      updateProfile({ customKeys: { ...current, [capturing]: "" } });
      capturing = null;
      return;
    }
    if (!bindable(e.code)) return;
    updateProfile({ customKeys: rebind(current, capturing, e.code) });
    capturing = null;
  }
</script>

<svelte:window onkeydowncapture={capture} />

<div class="space-y-4">
  <!-- How the table is played: a desktop scheme, and the phone's gestures. -->
  <section class="grid gap-4 md:grid-cols-2" data-testid="controls">
    <div>
      <h3 class="mb-1 text-xs font-semibold tracking-wide text-slate-500 uppercase">
        {t("controls.title")}
      </h3>
      <div class="grid gap-2" role="radiogroup" aria-label={t("controls.title")}>
        {#each CONTROL_SCHEMES as scheme (scheme)}
          <button
            type="button"
            role="radio"
            aria-checked={profile.controls === scheme}
            class="rounded-xl border-2 p-3 text-left transition {profile.controls === scheme
              ? 'border-indigo-500 bg-indigo-50'
              : 'border-slate-200 hover:border-slate-300'}"
            onclick={() => updateProfile({ controls: scheme })}
          >
            <span class="block font-semibold">{t(`controls.${scheme}` as MessageKey)}</span>
            <span class="block text-xs text-slate-600"
              >{t(`controls.${scheme}.hint` as MessageKey)}</span
            >
          </button>
        {/each}
      </div>
    </div>
    <div>
      <h3 class="mb-1 text-xs font-semibold tracking-wide text-slate-500 uppercase">
        {t("controls.touchTitle")}
      </h3>
      <ul class="list-disc space-y-1 pl-5 text-sm text-slate-700">
        {#each TOUCH as key (key)}<li>{t(key)}</li>{/each}
      </ul>
    </div>
  </section>

  <div class="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label={t("keys.layout")}>
    {#each CHOICES as choice (choice)}
      <button
        type="button"
        role="radio"
        aria-checked={profile.keys === choice}
        class="rounded-xl border-2 p-3 text-left transition {profile.keys === choice
          ? 'border-indigo-500 bg-indigo-50'
          : 'border-slate-200 hover:border-slate-300'}"
        onclick={() => choose(choice)}
      >
        <span class="block font-semibold">{t(`keys.preset.${choice}` as MessageKey)}</span>
        <span class="block text-xs text-slate-600"
          >{t(`keys.preset.${choice}.hint` as MessageKey)}</span
        >
      </button>
    {/each}
  </div>

  {#if custom}
    <div class="flex flex-wrap items-center gap-2 text-sm">
      <span class="text-slate-600">{t("keys.customHelp")}</span>
      {#each KEY_PRESETS as preset (preset)}
        <button type="button" class="btn" onclick={() => resetTo(preset)}>
          {t("keys.resetTo", { name: t(`keys.preset.${preset}` as MessageKey) })}
        </button>
      {/each}
    </div>
  {/if}

  <div class="grid gap-4 md:grid-cols-2" data-testid="bindings">
    {#each KEY_GROUPS as group (group.title)}
      <section>
        <h3 class="mb-1 text-xs font-semibold tracking-wide text-slate-500 uppercase">
          {t(group.title)}
        </h3>
        <ul class="divide-y divide-slate-100 rounded-lg border border-slate-200">
          {#each group.commands as c (c)}
            <li class="flex items-center justify-between gap-2 px-3 py-1.5 text-sm">
              <span>{commandLabel(c)}</span>
              {#if custom}
                <button
                  type="button"
                  class="min-w-16 rounded-md border px-2 py-0.5 font-mono text-sm font-bold {capturing ===
                  c
                    ? 'animate-pulse border-amber-500 bg-amber-50'
                    : current[c]
                      ? 'border-slate-300 bg-slate-50'
                      : 'border-dashed border-red-300 text-red-600'}"
                  aria-label="{commandLabel(c)}: {current[c]
                    ? keyLabel(current[c])
                    : t('keys.unbound')}"
                  onclick={() => (capturing = capturing === c ? null : c)}
                >
                  {capturing === c ? t("keys.press") : current[c] ? keyLabel(current[c]) : "—"}
                </button>
              {:else}
                <kbd
                  class="min-w-8 rounded-md border border-slate-300 bg-slate-50 px-2 py-0.5 text-center font-mono font-bold"
                >
                  {keyLabel(current[c]) || "—"}
                </kbd>
              {/if}
            </li>
          {/each}
        </ul>
      </section>
    {/each}
  </div>
</div>
