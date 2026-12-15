<script lang="ts">
  import { CONTROL_SCHEMES } from "$lib/controls";
  import { t, type MessageKey } from "$lib/i18n.svelte";
  import { profile, updateProfile } from "$lib/profile.svelte";

  /**
   * How the table is played, beside the keys: `scheme` picks keyboard first or mouse first on a
   * computer; `touch` lists the phone's gestures (a phone always plays by touch).
   */
  let { part }: { part: "scheme" | "touch" } = $props();

  const TOUCH: MessageKey[] = [
    "controls.touch.cards",
    "controls.touch.cantos",
    "controls.touch.answers",
    "controls.touch.senas",
    "controls.touch.look",
  ];
</script>

{#if part === "scheme"}
  <div class="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label={t("controls.title")}>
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
{:else}
  <ul class="list-disc space-y-1 pl-5 text-sm text-slate-700" data-testid="touch-gestures">
    {#each TOUCH as key (key)}<li>{t(key)}</li>{/each}
  </ul>
{/if}
