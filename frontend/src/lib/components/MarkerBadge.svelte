<script lang="ts">
  import type { Marker } from "$lib/api/client";
  import { i18n } from "$lib/i18n.svelte";
  import { markerName, markerUrl } from "$lib/markers";

  // A bot's marker, worn on top of its picture: the parent is `relative`; the badge sits on
  // its top left corner (the bot badge takes the bottom right).
  let {
    marker,
    class: klass = "-top-1 -left-1 h-6 w-6",
  }: { marker: Marker | null | undefined; class?: string } = $props();
</script>

{#if marker}
  <img
    class="pointer-events-none absolute z-10 drop-shadow {klass}"
    src={markerUrl(marker)}
    alt={markerName(marker, i18n.locale)}
    title={markerName(marker, i18n.locale)}
    data-testid="marker"
    data-marker={marker}
  />
{/if}
