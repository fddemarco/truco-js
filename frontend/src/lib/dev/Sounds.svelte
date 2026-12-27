<script lang="ts">
  import Icon from "$lib/components/Icon.svelte";
  import { foldersOf, nameOf, urlOf } from "./media";

  // Every sound, by folder: the last one asked for plays in the bar on top.
  const folders = foldersOf("sounds");
  let folder = $state(Object.keys(folders)[0]);
  let playing = $state<string | null>(null);
  let player = $state<HTMLAudioElement>();
  function play(file: string) {
    if (playing === file && player) player.currentTime = 0;
    playing = file;
    void player?.play()?.catch(() => {});
  }
</script>

<audio
  class="w-full"
  controls
  autoplay
  bind:this={player}
  src={playing ? urlOf(playing) : undefined}
></audio>
<select class="input" aria-label="Carpeta" bind:value={folder}>
  {#each Object.entries(folders) as [name, inside] (name)}
    <option value={name}>{name} ({inside.length})</option>
  {/each}
</select>
<ul class="grid gap-2 sm:grid-cols-2">
  {#each folders[folder] ?? [] as file (file)}
    <li>
      <button
        type="button"
        class="btn w-full justify-start {playing === file ? 'btn-primary' : ''}"
        onclick={() => play(file)}><Icon name="play" class="h-4 w-4" /> {nameOf(file)}</button
      >
    </li>
  {/each}
</ul>
