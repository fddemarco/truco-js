<script lang="ts">
  import PageHeader from "$lib/components/PageHeader.svelte";
  import { t } from "$lib/i18n.svelte";
  import { CHARACTERS, CHARACTER_NAMES } from "$lib/avatar/avatar";
  import { sceneOf } from "$lib/victory/scenes";
  import type { Scene, Word } from "$lib/victory/types";
  import Victory from "$lib/victory/Victory.svelte";

  // The MVP's victory scenes, to see them without winning a game: whole, with each of the words,
  // or stopped at a second.
  const scenes = CHARACTERS.map(sceneOf).filter((s) => s !== undefined);
  let playing = $state<{ scene: Scene; word: Word } | null>(null);
  let still = $state<{ scene: Scene; at: number } | null>(null);
</script>

<PageHeader title={t("lab.victorias")} back="/lab" />

<ul class="space-y-3">
  {#each scenes as scene (scene.character)}
    <li class="card flex flex-wrap items-center gap-2">
      <b class="w-full sm:w-28">{CHARACTER_NAMES[scene.character]}</b>
      {#each scene.words as word (word.id)}
        <button class="btn btn-primary" lang="en" onclick={() => (playing = { scene, word })}
          >{word.says}</button
        >
      {/each}
      <button class="btn" onclick={() => (still = { scene, at: scene.gone - 0.2 })}
        >{t("lab.victorias.still")}</button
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
      max={still.scene.ms / 1000}
      step="0.01"
      aria-label={t("lab.victorias.still")}
      bind:value={still.at}
    />
    <span class="tabular-nums">{still.at.toFixed(2)} s</span>
    <button class="btn" onclick={() => (still = null)}>{t("lab.victorias.close")}</button>
  </div>
{/if}
