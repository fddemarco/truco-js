<script lang="ts">
  import { CHARACTER_NAMES, CHARACTERS } from "$lib/avatar/avatar";
  import { ENTRANCES, type Entrance } from "./build";
  import { sceneOf } from "./scenes";
  import { BUILT, MS, type Scene, type Word } from "./types";
  import Victory from "./Victory.svelte";

  // The MVP's scenes without winning a game, for /dev (so its words are here): whole, with each of
  // the words, or stopped at a second. Any entrance can be tried on any of them.
  const NAMES: Record<Entrance, string> = {
    fade: "Aparece en su lugar",
    beneath: "Sube desde abajo",
  };
  const ways = Object.keys(ENTRANCES) as Entrance[];
  let enters = $state<Entrance>();
  const scenes = $derived(
    CHARACTERS.map(sceneOf)
      .filter((s) => s !== undefined)
      .map((s) => (enters ? { ...s, enters } : s)),
  );
  let playing = $state<{ scene: Scene; word: Word } | null>(null);
  let still = $state<{ scene: Scene; at: number } | null>(null);
</script>

<label class="block space-y-1">
  <span class="block text-sm font-semibold">Cómo entran</span>
  <select class="input" bind:value={enters}>
    <option value={undefined}>Cada uno como siempre</option>
    {#each ways as way (way)}<option value={way}>{NAMES[way]}</option>{/each}
  </select>
</label>
<ul class="space-y-4">
  {#each scenes as scene (scene.character)}
    <li class="flex flex-wrap items-center gap-2" aria-label={CHARACTER_NAMES[scene.character]}>
      <b class="w-full">{CHARACTER_NAMES[scene.character]}</b>
      {#each scene.words as word (word.id)}
        <button type="button" class="btn" lang="en" onclick={() => (playing = { scene, word })}
          >{word.says}</button
        >
      {/each}
      <button type="button" class="btn" onclick={() => (still = { scene, at: BUILT })}
        >Cuadro por cuadro</button
      >
    </li>
  {/each}
</ul>

{#if playing}
  <Victory scene={playing.scene} word={playing.word} onDone={() => (playing = null)} />
{:else if still}
  <Victory scene={still.scene} word={still.scene.words[0]} at={still.at} onDone={() => {}} />
  <div
    class="fixed inset-x-4 bottom-2 z-[80] flex items-center gap-3 rounded bg-black/70 p-2 text-white"
  >
    <input
      class="flex-1"
      type="range"
      min="0"
      max={MS / 1000}
      step="0.01"
      aria-label="Segundo"
      bind:value={still.at}
    />
    <span class="tabular-nums">{still.at.toFixed(2)} s</span>
    <button type="button" class="btn text-slate-900" onclick={() => (still = null)}>Cerrar</button>
  </div>
{/if}
