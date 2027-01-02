<script lang="ts">
  import { HAND_KINDS } from "$lib/game";

  /**
   * The kind of hand as an icon: a full table (everyone plays, around the table) is a pair of
   * arrows going round, a duel de pica-pica (one against the one across) two arrows meeting.
   * Its name (Spanish in every language) is the label and the tooltip.
   */
  interface Props {
    kind: string;
    class?: string;
  }
  let { kind, class: cls = "size-3.5" }: Props = $props();
  const name = $derived(HAND_KINDS[kind] ?? kind);
</script>

<span class="flex" title={name}>
  <svg
    viewBox={kind === "pica_pica" ? "0 0 34 24" : "0 0 24 24"}
    class="{cls} {kind === 'pica_pica' ? 'aspect-[34/24] w-auto' : ''}"
    fill="none"
    stroke="currentColor"
    stroke-width="2.25"
    stroke-linecap="round"
    stroke-linejoin="round"
    role="img"
    aria-label={name}
  >
    {#if kind === "pica_pica"}
      <!-- two arrows meeting in the middle, a gap between them -->
      <path d="M2 12h10" />
      <path d="M8 7.5l4.5 4.5L8 16.5" />
      <path d="M32 12H22" />
      <path d="M26 7.5L21.5 12l4.5 4.5" />
    {:else}
      <!-- two arrows going round -->
      <path d="M20 11a8 8 0 0 0-14.3-4.9" />
      <path d="M5.2 2.8v3.6h3.6" />
      <path d="M4 13a8 8 0 0 0 14.3 4.9" />
      <path d="M18.8 21.2v-3.6h-3.6" />
    {/if}
  </svg>
</span>
