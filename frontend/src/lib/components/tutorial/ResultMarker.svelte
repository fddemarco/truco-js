<script lang="ts">
  import type { Result } from "$lib/tutorial/lesson";

  /**
   * A round marker for a result seen from your side: win (blue, a check), lose (red, a
   * cross) or draw (gray, an equals sign: parda). The label is read out and shown on hover.
   */
  let {
    result,
    label,
    class: cls = "h-8 w-8",
  }: { result: Result; label: string; class?: string } = $props();

  const STYLE: Record<Result, string> = {
    // Shades the table theme doesn't remap (it remaps white, slate and some reds).
    win: "bg-sky-500 text-neutral-50 ring-sky-200/60",
    lose: "bg-red-500 text-neutral-50 ring-red-300/60",
    draw: "bg-neutral-500 text-neutral-50 ring-neutral-300/60",
  };
</script>

<span
  class="inline-flex shrink-0 items-center justify-center rounded-full ring-2 {STYLE[result]} {cls}"
  role="img"
  aria-label={label}
  title={label}
  data-result={result}
>
  <svg
    viewBox="0 0 24 24"
    class="h-3/5 w-3/5"
    fill="none"
    stroke="currentColor"
    stroke-width="3.5"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    {#if result === "win"}
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    {:else if result === "lose"}
      <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
    {:else}
      <path d="M6 9.5h12M6 14.5h12" />
    {/if}
  </svg>
</span>
