<script lang="ts">
  import { SPEEDS } from "$lib/animation";
  import { t, type MessageKey } from "$lib/i18n.svelte";
  import { profile, updateProfile } from "$lib/profile.svelte";

  /** The game speed: how long each move, announcement and deal stays on screen. */
</script>

<div class="space-y-3">
  <div class="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label={t("settings.speed")}>
    {#each SPEEDS as speed (speed)}
      <button
        type="button"
        role="radio"
        aria-checked={profile.speed === speed}
        class="rounded-xl border-2 p-3 text-left transition {profile.speed === speed
          ? 'border-indigo-500 bg-indigo-50'
          : 'border-slate-200 hover:border-slate-300'}"
        onclick={() => updateProfile({ speed })}
      >
        <span class="block font-semibold">{t(`speed.${speed}` as MessageKey)}</span>
        <span class="block text-xs text-slate-600">{t(`speed.${speed}.hint` as MessageKey)}</span>
      </button>
    {/each}
  </div>
  <p class="text-xs text-slate-500">{t("speed.note")}</p>
</div>
