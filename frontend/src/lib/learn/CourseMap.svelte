<script lang="ts">
  import MenuList from "$lib/components/MenuList.svelte";
  import MenuRow from "$lib/components/MenuRow.svelte";
  import PageHeader from "$lib/components/PageHeader.svelte";
  import { i18n, t } from "$lib/i18n.svelte";
  import type { Course } from "./course";
  import { nextLevel, progressOf, resetProgress, stars } from "./progress.svelte";

  // A game's course: its levels in order, the next one unfinished first. Every level is open.
  let { course }: { course: Course } = $props();

  const mine = $derived(progressOf(course.game));
  const upNext = $derived(nextLevel(course));
  const home = $derived(`${course.base}/learn`);
</script>

<section class="mx-auto max-w-2xl space-y-5">
  <PageHeader
    title={t("learn.title")}
    intro={course.intro[i18n.locale]}
    back={course.base}
    backLabel={course.name}
  />

  {#if upNext}
    <a
      href="{home}/{upNext.id}"
      class="flex items-center justify-between gap-4 rounded-2xl bg-amber-400 px-5 py-4 text-amber-950 shadow-lg transition hover:-translate-y-0.5 hover:bg-amber-300"
      data-testid="up-next"
    >
      <span>
        <span class="block text-xs font-bold tracking-wider uppercase">
          {t("learn.recommended")}
        </span>
        <span class="block text-xl font-black">{upNext.title[i18n.locale]}</span>
      </span>
      <span class="text-lg font-black">
        {Object.keys(mine).length ? t("learn.continue") : t("learn.start")} →
      </span>
    </a>
  {:else}
    <p class="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900">{t("learn.allDone")}</p>
  {/if}

  <MenuList>
    {#each course.levels as level, i (level.id)}
      {@const done = mine[level.id]}
      <MenuRow
        title={level.title[i18n.locale]}
        hint="{level.summary[i18n.locale]} · {t('learn.steps', { n: level.steps.length })}"
        href="{home}/{level.id}"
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

  {#if Object.keys(mine).length}
    <div class="text-right">
      <button
        type="button"
        class="text-xs text-slate-600 underline"
        onclick={() => resetProgress(course.game)}
      >
        {t("learn.reset")}
      </button>
    </div>
  {/if}
</section>
