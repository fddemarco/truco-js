<script lang="ts">
  import type { Marker } from "$lib/api/client";
  import { i18n, t } from "$lib/i18n.svelte";
  import { MARKERS, markerUrl } from "$lib/markers";

  // Pick one of the 30 markers, or none.
  let { value, onChange }: { value: Marker | null; onChange: (marker: Marker | null) => void } =
    $props();
</script>

<div class="flex flex-wrap gap-1.5" role="group" aria-label={t("markers.title")}>
  <button
    type="button"
    class="flex h-9 w-9 items-center justify-center rounded-full border-2 border-dashed text-xs {value ===
    null
      ? 'border-amber-400 ring-2 ring-amber-400'
      : 'border-slate-400/60'}"
    aria-pressed={value === null}
    aria-label={t("markers.none")}
    title={t("markers.none")}
    onclick={() => onChange(null)}>∅</button
  >
  {#each MARKERS as m (m.key)}
    <button
      type="button"
      class="h-9 w-9 rounded-full transition {value === m.key
        ? 'scale-110 ring-2 ring-amber-400 ring-offset-1'
        : 'opacity-80 hover:opacity-100'}"
      aria-pressed={value === m.key}
      aria-label={m[i18n.locale]}
      title={m[i18n.locale]}
      onclick={() => onChange(m.key)}
    >
      <img src={markerUrl(m.key)} alt="" class="h-9 w-9" />
    </button>
  {/each}
</div>
