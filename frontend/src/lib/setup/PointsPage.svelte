<script lang="ts">
  import { onMount } from "svelte";
  import { api, type GameOptions, type ScoringInfo } from "$lib/api/client";
  import ScoringEditor from "$lib/components/ScoringEditor.svelte";
  import { read, withScoring } from "./options";

  /** Truco's points of each canto, a page inside Personalizar. */
  interface Props {
    options: GameOptions;
    onChange: (options: GameOptions) => void;
  }
  let { options, onChange }: Props = $props();

  let info = $state<ScoringInfo | null>(null);
  onMount(async () => {
    info = (await api.GET("/api/games/scoring").catch(() => null))?.data ?? null;
  });
</script>

{#if info}
  <ScoringEditor
    {info}
    value={read(options).scoring}
    onChange={(scoring) => onChange(withScoring(options, scoring))}
  />
{:else}
  <p class="py-8 text-center text-amber-100/70">…</p>
{/if}
