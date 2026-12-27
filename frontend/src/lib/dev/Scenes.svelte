<script lang="ts">
  import { onDestroy } from "svelte";
  import { CHARACTER_NAMES, CHARACTERS } from "$lib/avatar/avatar";
  import Icon from "$lib/components/Icon.svelte";
  import { ENTRANCES, type Entrance } from "$lib/victory/build";
  import { sceneOf } from "$lib/victory/scenes";
  import { BUILT, MS, type Word } from "$lib/victory/types";
  import Victory from "$lib/victory/Victory.svelte";
  import { solo } from "./solo";

  // The MVP's scenes: whole, with each of the words, or stopped at a second, with any entrance;
  // and each sound by itself. The ticks choose which words are heard in the games.
  let {
    voices,
    onchange,
  }: {
    voices: Record<string, string[]>;
    onchange: (character: string, words: string[]) => void;
  } = $props();

  const NAMES: Record<Entrance, string> = {
    fade: "Aparece en su lugar",
    beneath: "Sube desde abajo",
  };
  const ways = Object.keys(ENTRANCES) as Entrance[];
  const own = CHARACTERS.map(sceneOf).filter((s) => s !== undefined);
  let which = $state(0);
  let enters = $state<Entrance>();
  const scene = $derived(enters ? { ...own[which], enters } : own[which]);
  const chosen = $derived(voices[scene.character] ?? []);

  /** In the shape of a phone, instead of a computer's. */
  let tall = $state(false);
  let at = $state(BUILT);
  let run = $state.raw<{ word?: Word } | null>(null);
  function play(word?: Word) {
    solo.stop();
    run = { word };
  }
  function listen(name: string) {
    run = null;
    solo.play(`/audio/victory/${name}.ogg`);
  }
  function turnTo(index: number) {
    solo.stop();
    run = null;
    which = index;
  }
  function choose(id: string, on: boolean) {
    const others = chosen.filter((w) => w !== id);
    onchange(scene.character, on ? [...others, id] : others);
  }
  onDestroy(solo.stop);
</script>

<div class="flex flex-wrap gap-2">
  <select
    class="input w-auto flex-1"
    aria-label="Avatar"
    value={which}
    onchange={(e) => turnTo(+e.currentTarget.value)}
  >
    {#each own as { character }, i (character)}
      <option value={i}>{CHARACTER_NAMES[character]}</option>
    {/each}
  </select>
  <select class="input w-auto flex-1" aria-label="Cómo entra" bind:value={enters}>
    <option value={undefined}>Entra como siempre</option>
    {#each ways as way (way)}<option value={way}>{NAMES[way]}</option>{/each}
  </select>
</div>

<!-- What is fixed to the window stays in this box. -->
<div
  class="relative mx-auto overflow-hidden rounded-xl bg-black [contain:layout_paint] {tall
    ? 'aspect-[412/915] h-[60dvh]'
    : 'aspect-video'}"
>
  {#key run ?? scene}
    <Victory
      {scene}
      word={run?.word}
      at={run ? null : at}
      framed
      onDone={() => {
        run = null;
      }}
    />
  {/key}
</div>
<label class="flex min-h-11 items-center gap-2 text-sm">
  <input type="checkbox" class="h-5 w-5" bind:checked={tall} /> Como en un teléfono
</label>
<label class="flex items-center gap-3 text-sm">
  Cuadro por cuadro
  <input
    class="min-w-0 flex-1"
    type="range"
    min="0"
    max={MS / 1000}
    step="0.01"
    aria-label="Segundo"
    bind:value={at}
    oninput={() => (run = null)}
  />
  <span class="tabular-nums">{at.toFixed(2)} s</span>
</label>

<ul class="divide-y divide-amber-100/15">
  <li class="flex min-h-12 items-center gap-2 py-1">
    <span class="flex-1 text-sm">Sin voz</span>
    <button type="button" class="btn text-sm" onclick={() => play()}>
      <Icon name="play" class="h-4 w-4" /> Escena</button
    >
    <button type="button" class="btn text-sm" onclick={() => listen(scene.character)}>
      <Icon name="music" class="h-4 w-4" /> Música</button
    >
  </li>
  {#each scene.words as word (word.id)}
    <li class="flex min-h-12 items-center gap-2 py-1">
      <label class="flex min-h-11 flex-1 items-center gap-2 text-sm">
        <input
          type="checkbox"
          class="h-5 w-5"
          checked={chosen.includes(word.id)}
          disabled={!word.recorded}
          onchange={(e) => choose(word.id, e.currentTarget.checked)}
        />
        <span lang="en">{word.says}</span>
      </label>
      {#if word.recorded}
        <button
          type="button"
          class="btn text-sm"
          aria-label="Escena: {word.says}"
          onclick={() => play(word)}
        >
          <Icon name="play" class="h-4 w-4" /> Escena</button
        >
        <button
          type="button"
          class="btn text-sm"
          aria-label="Voz: {word.says}"
          onclick={() => listen(`${scene.character}-${word.id}`)}
        >
          <Icon name="sound" class="h-4 w-4" /> Voz</button
        >
      {:else}
        <span class="text-sm opacity-70">sin grabar</span>
      {/if}
    </li>
  {/each}
</ul>
<p class="text-sm">
  Las marcadas son las que puede decir en los juegos: en cada partida, una. Sin ninguna, su escena
  va solo con la música. Se publican desde esta página, como los demás cambios.
</p>
