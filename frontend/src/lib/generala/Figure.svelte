<script lang="ts">
  import { i18n } from "$lib/i18n.svelte";
  import type { Text } from "$lib/learn/course";
  import DieFace from "$lib/stage/dice/DieFace.svelte";

  // What the lessons draw: rows of dice, the ones set aside with a ring.
  let {
    rows,
    small = false,
  }: {
    rows: { caption?: Text; dice: number[]; kept?: number[] }[];
    /** Beside others, as an option. */
    small?: boolean;
  } = $props();
</script>

<div class="flex w-full flex-col items-center gap-3">
  {#each rows as { caption, dice, kept = [] }, r (r)}
    <div class="text-center">
      {#if caption}
        <p class="mb-1.5 text-sm font-semibold opacity-80">{caption[i18n.locale]}</p>
      {/if}
      <div class="flex justify-center {small ? 'gap-1' : 'gap-2'}">
        {#each dice as n, i (i)}
          <span class="rounded-[22%] {kept.includes(i) ? 'ring-3 ring-amber-400' : ''}">
            <DieFace {n} class={small ? "w-7" : "w-11 sm:w-12"} />
          </span>
        {/each}
      </div>
    </div>
  {/each}
</div>
