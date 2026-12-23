<script lang="ts">
  import MenuList from "$lib/components/MenuList.svelte";
  import MenuRow from "$lib/components/MenuRow.svelte";
  import PageHeader from "$lib/components/PageHeader.svelte";
  import { i18n, t, type MessageKey } from "$lib/i18n.svelte";
  import { LEVELS, TIERS, levelById, type Level } from "$lib/tutorial/levels";
  import { nextLevel, progress, ready, resetProgress, stars } from "$lib/tutorial/progress.svelte";

  // The learning tree: four tiers, each level after the ones it builds on. Every level is
  // open; the next one unfinished is highlighted, and one whose prerequisites aren't done yet
  // says what comes first.
  const upNext = $derived(nextLevel());
  const tiers = $derived(
    TIERS.map((tier) => ({ tier, levels: LEVELS.filter((level) => level.tier === tier) })),
  );

  function hint(level: Level): string {
    const base = `${t(`learn.table.${level.table}` as MessageKey)} · ${level.summary[i18n.locale]}`;
    if (!level.requires.length) return base;
    const names = level.requires.map((id) => levelById(id)?.title[i18n.locale] ?? id).join(", ");
    return `${base} ${t("learn.requires", { levels: names })}.`;
  }
</script>

<section class="mx-auto max-w-2xl space-y-5">
  <PageHeader title={t("learn.title")} intro={t("learn.intro")} back="/truco" backLabel="Truco" />

  {#if upNext}
    <a
      href="/truco/learn/{upNext.id}"
      class="flex items-center justify-between gap-4 rounded-2xl bg-amber-400 px-5 py-4 text-amber-950 shadow-lg transition hover:-translate-y-0.5 hover:bg-amber-300"
    >
      <span>
        <span class="block text-xs font-bold tracking-wider uppercase">
          {t("learn.recommended")} · {t(`learn.tier.${upNext.tier}` as MessageKey)}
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

  <ol class="space-y-2" data-testid="learn-tree">
    {#each tiers as { tier, levels }, depth (tier)}
      <li class="relative pl-6" data-tier={tier}>
        <!-- The trunk: a rail down the tiers, with a knot per tier. -->
        <span
          class="absolute top-0 left-2 w-0.5 bg-slate-300 {depth === tiers.length - 1
            ? 'h-4'
            : 'h-full'}"
          aria-hidden="true"
        ></span>
        <span
          class="absolute top-2.5 left-[0.2rem] h-3.5 w-3.5 rounded-full border-2 border-white shadow {tier ===
          'basic'
            ? 'bg-emerald-500'
            : tier === 'intermediate'
              ? 'bg-amber-500'
              : tier === 'advanced'
                ? 'bg-rose-600'
                : 'bg-violet-600'}"
          aria-hidden="true"
        ></span>
        <h2 class="text-sm font-black tracking-wider text-slate-700 uppercase">
          {t(`learn.tier.${tier}` as MessageKey)}
        </h2>
        <p class="mb-2 text-xs text-slate-600">{t(`learn.tier.${tier}.intro` as MessageKey)}</p>
        <MenuList>
          {#each levels as level, i (level.id)}
            {@const done = progress.done[level.id]}
            <MenuRow
              title={level.title[i18n.locale]}
              hint={hint(level)}
              href="/truco/learn/{level.id}"
            >
              {#snippet lead()}
                <span
                  class="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-full text-sm font-black {done
                    ? 'bg-emerald-100 text-emerald-800'
                    : upNext?.id === level.id
                      ? 'bg-amber-300 text-amber-950'
                      : ready(level)
                        ? 'bg-slate-100 text-slate-600'
                        : 'bg-slate-50 text-slate-400'}"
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
      </li>
    {/each}
  </ol>

  <MenuList>
    <MenuRow
      title={t("learn.assisted.title")}
      hint={t("learn.assisted.hint")}
      href="/truco/learn/asistido"
    />
    <MenuRow
      title={t("learn.cheats.title")}
      hint={t("learn.cheats.intro")}
      href="/truco/learn/machete"
    />
  </MenuList>

  {#if Object.keys(progress.done).length}
    <div class="text-right">
      <button type="button" class="text-xs text-slate-600 underline" onclick={resetProgress}>
        {t("learn.reset")}
      </button>
    </div>
  {/if}
</section>
