<script lang="ts">
  import { victoryVoices } from "$lib/flags";
  import type { Finale } from "./mvp";
  import { sceneOf } from "./scenes";
  import { wordFor } from "./types";
  import Victory from "./Victory.svelte";

  // The scene of the MVP at the end of a game (mvp.ts says who): fetched only when there is one.
  let { finale, onDone }: { finale: Finale; onDone: () => void } = $props();

  // svelte-ignore state_referenced_locally
  const scene = sceneOf(finale.character);
  $effect(() => {
    if (!scene) onDone();
  });
</script>

{#if scene}
  <Victory {scene} word={wordFor(scene, finale.luck, victoryVoices[scene.character])} {onDone} />
{/if}
