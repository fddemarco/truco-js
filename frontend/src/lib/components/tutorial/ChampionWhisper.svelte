<script lang="ts" module>
  /** How long a whisper stays before it fades: a glance, not a lecture. */
  export const WHISPER_MS = 2000;
</script>

<script lang="ts">
  import type { Marker } from "$lib/api/client";
  import MarkerBadge from "$lib/components/MarkerBadge.svelte";
  import { i18n } from "$lib/i18n.svelte";
  import type { Label } from "$lib/bots/roster";
  import type { Line } from "$lib/tutorial/whispers";

  // Casual play's assisted mode: the champion, small in a corner, whispers an aside about the
  // move it would make ("Pss... ancho de espadas y un tres, redoblaría la apuesta") and is gone
  // after WHISPER_MS. It keeps company rather than instructs: no buttons.
  let { line, name, marker }: { line: Line | null; name: Label; marker: Marker } = $props();

  let shown = $state<Line | null>(null);
  $effect(() => {
    shown = line;
    if (!line) return;
    const timer = setTimeout(() => (shown = null), WHISPER_MS);
    return () => clearTimeout(timer);
  });
</script>

{#if shown}
  {#key shown}
    <aside
      class="theme-table pointer-events-none fixed right-3 bottom-[45%] z-[58] flex max-w-[min(13rem,calc(100vw-1.5rem))] items-end gap-1.5 md:right-5 md:bottom-40 md:max-w-[15rem]"
      aria-live="polite"
      title={name[i18n.locale]}
      data-testid="champion-whisper"
      style="--whisper-ms: {WHISPER_MS}ms"
    >
      <p
        class="table-glass rounded-xl rounded-br-sm px-3 py-2 text-xs leading-snug text-amber-50/90 italic shadow-lg"
      >
        {shown[i18n.locale]}
      </p>
      <span class="relative shrink-0">
        <span
          class="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-b from-amber-300 to-amber-600 shadow ring-1 ring-amber-200/50"
        >
          <img src="/ui/bot.svg" alt="" class="h-6 w-6" />
        </span>
        <MarkerBadge {marker} class="-top-1.5 -left-1.5 h-4 w-4" />
      </span>
    </aside>
  {/key}
{/if}

<style>
  /* In, a glance, then out: the fade ends as the timer drops it. */
  aside {
    animation: whisper var(--whisper-ms) ease-in-out both;
  }
  @keyframes whisper {
    0% {
      opacity: 0;
      transform: translateY(4px);
    }
    12%,
    78% {
      opacity: 1;
      transform: none;
    }
    100% {
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    aside {
      animation: none;
    }
  }
</style>
