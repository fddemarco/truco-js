<script lang="ts" module>
  /** A place of a chart where the decision changes, numbered on it and explained under it. */
  export type Critical = { x: number; y: number; title: string; text: string };
</script>

<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import Num from "./Num.svelte";

  /** A chart's critical points in words, in the order of their numbers; tapping one moves the
   * reader's marker there. */
  let {
    points,
    onpick,
  }: { points: Pick<Critical, "title" | "text">[]; onpick?: (index: number) => void } = $props();
</script>

{#snippet words(point: Pick<Critical, "title" | "text">, i: number)}
  <Num n={i + 1} />
  <span><b class="text-amber-200">{point.title}</b> {point.text}</span>
{/snippet}

{#if points.length}
  <ol class="text-sm" aria-label={t("learn.chart.critical")} data-testid="critical-points">
    {#each points as point, i (i)}
      <li>
        {#if onpick}
          <button
            type="button"
            class="flex w-full gap-2 rounded-lg px-1.5 py-1.5 text-left transition hover:bg-black/30 focus-visible:outline-2 focus-visible:outline-amber-300"
            onclick={() => onpick(i)}>{@render words(point, i)}</button
          >
        {:else}
          <p class="flex gap-2 px-1.5 py-1.5">{@render words(point, i)}</p>
        {/if}
      </li>
    {/each}
  </ol>
{/if}
