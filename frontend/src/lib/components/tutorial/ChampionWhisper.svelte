<script lang="ts">
  import type { Marker } from "$lib/api/client";
  import MarkerBadge from "$lib/components/MarkerBadge.svelte";
  import { i18n, t } from "$lib/i18n.svelte";
  import type { Label } from "$lib/bots/roster";
  import type { Line } from "$lib/tutorial/whispers";

  // Casual play's assisted mode: the champion, small in a corner, whispers an aside about the
  // move it would make ("Pss... ancho de espadas y un tres, redoblaría la apuesta"). It keeps
  // company rather than instructs: no move buttons. Its badge hushes it and wakes it again.
  let { line, name, marker }: { line: Line | null; name: Label; marker: Marker } = $props();

  let hushed = $state(false);
</script>

{#if line}
  <aside
    class="theme-table pointer-events-auto fixed right-3 bottom-[45%] z-[58] flex max-w-[min(13rem,calc(100vw-1.5rem))] md:max-w-[15rem] items-end gap-1.5 md:right-5 md:bottom-40"
    aria-live="polite"
    data-testid="champion-whisper"
  >
    {#if !hushed}
      {#key line.es}
        <p
          class="whisper table-glass rounded-xl rounded-br-sm px-3 py-2 text-xs leading-snug text-amber-50/90 italic shadow-lg"
        >
          {line[i18n.locale]}
        </p>
      {/key}
    {/if}
    <button
      type="button"
      class="relative shrink-0 opacity-90 transition hover:opacity-100"
      title={name[i18n.locale]}
      aria-label={hushed ? t("assist.wake") : t("assist.hush")}
      aria-pressed={hushed}
      onclick={() => (hushed = !hushed)}
    >
      <span
        class="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-b from-amber-300 to-amber-600 shadow ring-1 ring-amber-200/50"
      >
        <img src="/ui/bot.svg" alt="" class="h-6 w-6" />
      </span>
      <MarkerBadge {marker} class="-top-1.5 -left-1.5 h-4 w-4" />
    </button>
  </aside>
{/if}

<style>
  .whisper {
    animation: whisper 0.35s ease-out both;
  }
  @keyframes whisper {
    from {
      opacity: 0;
      transform: translateY(4px);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .whisper {
      animation: none;
    }
  }
</style>
