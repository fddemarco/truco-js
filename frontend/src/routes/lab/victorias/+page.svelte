<script lang="ts">
  import PageHeader from "$lib/components/PageHeader.svelte";
  import { t } from "$lib/i18n.svelte";
  import { CHARACTER_NAMES } from "$lib/avatar/avatar";
  import { SCENES } from "$lib/victory/scenes";
  import type { Scene } from "$lib/victory/scene";
  import Victory from "$lib/victory/Victory.svelte";

  // The MVP's victory scenes, to see them without winning a game: whole, or stopped at a second.
  let playing = $state<Scene | null>(null);
  let still = $state<{ scene: Scene; at: number } | null>(null);
</script>

<PageHeader title={t("lab.victorias")} back="/lab" />

<ul class="space-y-3">
  {#each SCENES as scene (scene.id)}
    <li class="card flex flex-wrap items-center gap-3">
      <div class="min-w-0 flex-1">
        <b>{CHARACTER_NAMES[scene.character]}</b>
        <p class="text-sm">«{scene.says}»</p>
      </div>
      <button class="btn btn-primary" onclick={() => (playing = scene)}
        >{t("lab.victorias.play")}</button
      >
      <button class="btn" onclick={() => (still = { scene, at: scene.gone - 0.2 })}
        >{t("lab.victorias.still")}</button
      >
    </li>
  {/each}
</ul>

{#if playing}
  <Victory
    scene={playing}
    name={CHARACTER_NAMES[playing.character]}
    onDone={() => (playing = null)}
  />
{:else if still}
  <Victory
    scene={still.scene}
    name={CHARACTER_NAMES[still.scene.character]}
    at={still.at}
    onDone={() => {}}
  />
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
