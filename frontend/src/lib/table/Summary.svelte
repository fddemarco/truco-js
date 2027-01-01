<script lang="ts">
  import { onMount, type Snippet } from "svelte";
  import { play } from "$lib/audio.svelte";
  import StatTile from "$lib/components/StatTile.svelte";
  import { t } from "$lib/i18n.svelte";
  import { off } from "$lib/view";
  import EndScreen from "./EndScreen.svelte";
  import type { End } from "./summary";

  // The end of any game but truco, which has more to say (GameOver): the result, the score and what
  // stood out. `more` is what each game has to show at length, in a tab of its own.
  interface Props {
    view: { id: string; game: string };
    end: End;
    cards?: boolean;
    more?: { label: string; body: Snippet };
    nav?: Snippet;
  }
  let { view, end, cards, more, nav }: Props = $props();
  const uid = $props.id();

  const TABS = ["general", "more"] as const;
  let tab = $state<(typeof TABS)[number]>("general");
  let list = $state<HTMLElement>();
  onMount(() => {
    if (end.outcome !== "neutral") play(end.outcome);
  });

  function arrows(e: KeyboardEvent) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    tab = tab === "general" ? "more" : "general";
    list?.querySelectorAll<HTMLElement>("[role=tab]")[TABS.indexOf(tab)]?.focus();
  }
  const panel = (id: (typeof TABS)[number]) =>
    more && { role: "tabpanel", "aria-labelledby": `${uid}-${id}`, ...off(tab !== id) };
</script>

<EndScreen {view} outcome={end.outcome} title={end.title} {cards} {nav}>
  {#snippet score()}
    <p
      class="flex flex-wrap items-baseline justify-center gap-x-4 font-bold"
      data-testid="final-score"
    >
      {#each end.sides as side, i (i)}
        <span class="whitespace-nowrap {side.won ? 'text-amber-300' : 'text-amber-50/80'}"
          >{#if side.won}<span aria-hidden="true">🏆 </span>{/if}{side.name}
          <b class="text-lg font-black tabular-nums sm:text-2xl">{side.score}</b></span
        >
      {/each}
    </p>
  {/snippet}

  {#if more}
    <div
      class="mt-3 flex gap-1 border-b border-amber-200/20"
      role="tablist"
      tabindex="-1"
      aria-label={t("end.tabs")}
      bind:this={list}
      onkeydown={arrows}
    >
      {#each TABS as id (id)}
        <button
          type="button"
          role="tab"
          id="{uid}-{id}"
          aria-selected={tab === id}
          tabindex={tab === id ? 0 : -1}
          class="min-h-11 flex-1 rounded-t-lg border-b-2 px-1 text-sm font-semibold {tab === id
            ? 'border-amber-300 text-amber-200'
            : 'border-transparent text-amber-50/70 hover:text-amber-50'}"
          onclick={() => (tab = id)}>{id === "general" ? t("end.general") : more.label}</button
        >
      {/each}
    </div>
  {/if}
  <div class="mt-3 grid min-h-0 overflow-y-auto *:[grid-area:1/1]">
    <div {...panel("general")}>
      <ul class="flex flex-wrap justify-center gap-2.5 *:w-[calc(50%-0.35rem)] sm:*:w-[31%]">
        {#each end.tiles as { id, ...tile }, index (id)}
          <StatTile id="end-{id}" {...tile} {index} />
        {/each}
      </ul>
    </div>
    {#if more}<div class="min-w-0" {...panel("more")}>{@render more.body()}</div>{/if}
  </div>
</EndScreen>
