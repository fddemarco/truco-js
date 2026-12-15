<script lang="ts">
  import MenuList from "$lib/components/MenuList.svelte";
  import MenuRow from "$lib/components/MenuRow.svelte";
  import PageHeader from "$lib/components/PageHeader.svelte";
  import { i18n, t, type MessageKey } from "$lib/i18n.svelte";
  import { LEVELS } from "$lib/tutorial/levels";
  import { nextLevel, progress, resetProgress, stars } from "$lib/tutorial/progress.svelte";

  // The learning path: every level is open, the next one unfinished is highlighted.
  const upNext = $derived(nextLevel());
</script>

<section class="mx-auto max-w-2xl space-y-5">
  <PageHeader title={t("learn.title")} intro={t("learn.intro")} back="/" />

  {#if upNext}
    <a
      href="/learn/{upNext.id}"
      class="flex items-center justify-between gap-4 rounded-2xl bg-amber-400 px-5 py-4 text-amber-950 shadow-lg transition hover:-translate-y-0.5 hover:bg-amber-300"
    >
      <span>
        <span class="block text-xs font-bold tracking-wider uppercase">
          {t("learn.recommended")} · {t("learn.level", { n: LEVELS.indexOf(upNext) + 1 })}
        </span>
        <span class="block text-xl font-black">{upNext.title[i18n.locale]}</span>
      </span>
      <span class="text-lg font-black">
        {progress.done[LEVELS[0].id] ? t("learn.continue") : t("learn.start")} →
      </span>
    </a>
  {:else}
    <p class="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900">{t("learn.allDone")}</p>
  {/if}

  <MenuList>
    {#each LEVELS as level, i (level.id)}
      {@const done = progress.done[level.id]}
      <MenuRow
        title={level.title[i18n.locale]}
        hint="{t(`learn.table.${level.table}` as MessageKey)} · {level.summary[i18n.locale]}"
        href="/learn/{level.id}"
      >
        {#snippet lead()}
          <span
            class="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-full text-sm font-black {done
              ? 'bg-emerald-100 text-emerald-800'
              : upNext?.id === level.id
                ? 'bg-amber-300 text-amber-950'
                : 'bg-slate-100 text-slate-600'}"
            aria-label={t("learn.level", { n: i + 1 })}
          >
            {i + 1}
            {#if done}
              <span class="text-[0.55rem] leading-none" aria-label="{stars(done)}/3"
                >{"★".repeat(stars(done))}</span
              >
            {/if}
          </span>
        {/snippet}
      </MenuRow>
    {/each}
  </MenuList>

  <MenuList>
    <MenuRow title={t("learn.cheats.title")} hint={t("learn.cheats.intro")} href="/learn/machete" />
  </MenuList>

  {#if Object.keys(progress.done).length}
    <div class="text-right">
      <button type="button" class="text-xs text-slate-500 underline" onclick={resetProgress}>
        {t("learn.reset")}
      </button>
    </div>
  {/if}
</section>
