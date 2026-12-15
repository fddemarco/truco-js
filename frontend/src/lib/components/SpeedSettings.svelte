<script lang="ts">
  import { SPEEDS, TABLE_SIZES, tableSize, type TableSize } from "$lib/animation";
  import { t, type MessageKey } from "$lib/i18n.svelte";
  import { profile, updateProfile } from "$lib/profile.svelte";

  /**
   * The game speed by table size: how long each move, announcement and deal stays on screen.
   * At a table (`players` given) only that table's size shows.
   */
  let { players }: { players?: number } = $props();
  const sizes = $derived<readonly TableSize[]>(
    players === undefined ? TABLE_SIZES : [tableSize(players)],
  );
  const label = (size: TableSize) => size.replace("v", " v ");
</script>

<div class="space-y-4">
  {#each sizes as size (size)}
    <section class="space-y-2">
      <h3 class="text-xs font-semibold tracking-wide text-slate-500 uppercase">
        {t("speed.table", { size: label(size) })}
      </h3>
      <div
        class="grid gap-2 sm:grid-cols-3"
        role="radiogroup"
        aria-label={`${t("settings.speed")} ${label(size)}`}
      >
        {#each SPEEDS as speed (speed)}
          {@const on = profile.speeds[size] === speed}
          <button
            type="button"
            role="radio"
            aria-checked={on}
            class="rounded-xl border-2 p-3 text-left transition {on
              ? 'border-indigo-500 bg-indigo-50'
              : 'border-slate-200 hover:border-slate-300'}"
            onclick={() => updateProfile({ speeds: { ...profile.speeds, [size]: speed } })}
          >
            <span class="block font-semibold">{t(`speed.${speed}` as MessageKey)}</span>
            <span class="block text-xs text-slate-600"
              >{t(`speed.${speed}.hint` as MessageKey)}</span
            >
          </button>
        {/each}
      </div>
    </section>
  {/each}
  <p class="text-xs text-slate-500">{t("speed.note")}</p>
</div>
