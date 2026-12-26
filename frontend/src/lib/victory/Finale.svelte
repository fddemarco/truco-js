<script lang="ts">
  import type { Finale } from "./mvp";
  import { sceneOf } from "./scenes";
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
  <Victory {scene} word={scene.words[finale.luck % scene.words.length]} {onDone} />
{/if}
