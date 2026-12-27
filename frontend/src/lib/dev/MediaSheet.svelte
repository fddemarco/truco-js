<script lang="ts" module>
  export const TABS = {
    scenes: "Escenas del MVP",
    words: "Palabras de la mesa",
    images: "Imágenes",
    sounds: "Sonidos",
  };
  export type Tab = keyof typeof TABS;
</script>

<script lang="ts">
  import Sheet from "$lib/setup/Sheet.svelte";
  import Images from "./Images.svelte";
  import Scenes from "./Scenes.svelte";
  import Sounds from "./Sounds.svelte";
  import Words from "./Words.svelte";

  // Everything the app shows and plays, over /dev and without a game. Its words are in Spanish
  // only, like /dev's.
  let {
    tab = $bindable(),
    voices,
    onvoices,
    onClose,
  }: {
    tab: Tab;
    voices: Record<string, string[]>;
    onvoices: (character: string, words: string[]) => void;
    onClose: () => void;
  } = $props();
  /** Whose window the animations are seen in: the same in both tabs. */
  let phone = $state(false);
</script>

<Sheet title="Ver y escuchar" icon="eye" wide {onClose}>
  <div class="space-y-3">
    <div class="flex flex-wrap gap-2">
      {#each Object.entries(TABS) as [id, name] (id)}
        <button
          type="button"
          class="btn text-sm {tab === id ? 'btn-primary' : ''}"
          aria-pressed={tab === id}
          onclick={() => (tab = id as Tab)}>{name}</button
        >
      {/each}
    </div>
    {#if tab === "scenes"}
      <Scenes bind:phone {voices} onchange={onvoices} />
    {:else if tab === "words"}
      <Words bind:phone />
    {:else if tab === "images"}
      <Images />
    {:else}
      <Sounds />
    {/if}
  </div>
</Sheet>
