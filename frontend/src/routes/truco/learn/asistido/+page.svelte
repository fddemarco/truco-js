<script lang="ts">
  import MarkerBadge from "$lib/components/MarkerBadge.svelte";
  import LearnHeader from "$lib/learn/LearnHeader.svelte";
  import { CHAMPION } from "$lib/bots/roster";
  import { i18n, t } from "$lib/i18n.svelte";
  import { ASSISTED_RIVALS, DEFAULT_ASSISTED_RIVAL, startAssisted } from "$lib/tutorial/practice";

  // Assisted mode: pick the rival (the champion at one of its levels) and start; at the table
  // the champion at full strength suggests every move (ChampionHint).
  let rival = $state(DEFAULT_ASSISTED_RIVAL);
  let starting = $state(false);
  let error = $state<string | null>(null);

  async function start() {
    starting = true;
    error = await startAssisted(rival);
    starting = false;
  }
</script>

<section class="mx-auto max-w-2xl space-y-5">
  <LearnHeader
    title={t("learn.assisted.title")}
    back="/truco/learn"
    backLabel={t("learn.backToPath")}
  />

  <p class="text-slate-700">{t("learn.assisted.intro")}</p>

  <div class="theme-table table-panel space-y-4 rounded-2xl p-4 sm:p-6">
    <div class="flex items-center gap-3">
      <span class="relative shrink-0">
        <span
          class="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-b from-amber-300 to-amber-600 shadow-inner"
        >
          <img src="/ui/bot.svg" alt="" class="h-10 w-10" />
        </span>
        <MarkerBadge marker={CHAMPION.marker} />
      </span>
      <p class="text-sm text-amber-50">
        <strong>{CHAMPION.label[i18n.locale]}</strong> · {t("play.elo", {
          elo: CHAMPION.elo,
        })}
      </p>
    </div>

    <div>
      <h2 class="text-sm font-black tracking-wider text-amber-200 uppercase">
        {t("learn.assisted.rival")}
      </h2>
      <p class="mb-2 text-xs text-amber-100/60">{t("learn.assisted.rivalHint")}</p>
      <ul class="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {#each ASSISTED_RIVALS as b (b.key)}
          {@const chosen = rival === b.key}
          <li>
            <button
              type="button"
              class="flex h-full w-full flex-col items-center gap-1 rounded-xl border-2 p-3 text-center transition {chosen
                ? 'border-amber-400 bg-amber-400/15'
                : 'border-amber-100/15 bg-black/20'}"
              aria-pressed={chosen}
              data-value={b.key}
              onclick={() => (rival = b.key)}
            >
              <span class="font-bold text-amber-50">{b.level?.[i18n.locale]}</span>
              <span
                class="rounded-full bg-black/30 px-2 py-0.5 text-xs font-semibold text-amber-200 tabular-nums"
                >{t("play.elo", { elo: b.elo })}</span
              >
            </button>
          </li>
        {/each}
      </ul>
    </div>

    <div class="flex items-center justify-end gap-3">
      {#if error}<p class="text-sm text-red-300" role="alert">{error}</p>{/if}
      <button type="button" class="btn btn-primary" disabled={starting} onclick={start}>
        {t("learn.assisted.start")}
      </button>
    </div>
  </div>
</section>
