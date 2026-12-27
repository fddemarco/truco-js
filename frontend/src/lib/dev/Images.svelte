<script lang="ts">
  import Icon from "$lib/components/Icon.svelte";
  import { foldersOf, nameOf, urlOf } from "./media";

  // Every picture, by folder, and one of them large.
  const folders = foldersOf("images");
  let folder = $state(Object.keys(folders)[0]);
  const files = $derived(folders[folder] ?? []);
  let large = $state<number | null>(null);
  const turn = (by: number) => {
    if (large !== null) large = (large + by + files.length) % files.length;
  };
</script>

<select class="input" aria-label="Carpeta" bind:value={folder} onchange={() => (large = null)}>
  {#each Object.entries(folders) as [name, inside] (name)}
    <option value={name}>{name} ({inside.length})</option>
  {/each}
</select>

{#if large !== null && files[large]}
  <div class="space-y-2">
    <div class="pattern relative h-[50dvh] rounded-xl">
      <img
        class="absolute inset-0 h-full w-full object-contain p-3"
        src={urlOf(files[large])}
        alt={nameOf(files[large])}
      />
    </div>
    <div class="flex items-center gap-2">
      <button type="button" class="btn" aria-label="Anterior" onclick={() => turn(-1)}
        ><Icon name="chevronLeft" /></button
      >
      <span class="min-w-0 flex-1 text-center text-sm break-all">{nameOf(files[large])}</span>
      <button type="button" class="btn" aria-label="Siguiente" onclick={() => turn(1)}
        ><Icon name="chevronRight" /></button
      >
    </div>
    <button type="button" class="btn w-full justify-center" onclick={() => (large = null)}
      >Ver todas</button
    >
  </div>
{:else}
  <ul class="grid grid-cols-3 gap-2 sm:grid-cols-5">
    {#each files as file, i (file)}
      <li>
        <button type="button" class="block w-full space-y-1" onclick={() => (large = i)}>
          <span class="pattern relative block aspect-square rounded-lg">
            <img
              class="absolute inset-0 h-full w-full object-contain p-1.5"
              src={urlOf(file)}
              alt=""
              loading="lazy"
            />
          </span>
          <span class="block truncate text-xs">{nameOf(file)}</span>
        </button>
      </li>
    {/each}
  </ul>
{/if}

<style>
  /* Under a picture with holes, so that both dark and light ones are seen. */
  .pattern {
    background: repeating-conic-gradient(#8b9a92 0 25%, #a3b0a9 0 50%) 0 0 / 1.25rem 1.25rem;
  }
</style>
