<script lang="ts">
  import { onDestroy } from "svelte";
  import CheerBurst from "$lib/cheers/CheerBurst.svelte";
  import type { Cheer } from "$lib/cheers/cheer.svelte";
  import { WORDS, type Level, type Word } from "$lib/cheers/words";
  import { solo } from "./solo";

  // The words that land on the table after a great play, with their voices.
  const all = Object.entries(WORDS).flatMap(([level, words]) =>
    words.map((word: Word) => ({ word, level: +level as Level })),
  );
  let shown = $state.raw<Cheer | null>(null);
  let key = 0;
  function shout(word: Word, level: Level) {
    shown = { word, level, key: ++key };
    solo.play(`/audio/cheers/${word.toLowerCase()}.ogg`);
  }
  onDestroy(solo.stop);
</script>

<div class="relative aspect-video overflow-hidden rounded-xl bg-green-950 [contain:layout_paint]">
  <!-- It is as large as the window asks for: the whole of it, smaller. -->
  <div class="absolute h-[170%] w-[170%] origin-top-left scale-[0.588]">
    {#if shown}
      {#key shown.key}
        <CheerBurst cheer={shown} pace={1} onDone={() => (shown = null)} />
      {/key}
    {/if}
  </div>
</div>
<div class="flex flex-wrap gap-2">
  {#each all as { word, level } (word)}
    <button type="button" class="btn" lang="en" onclick={() => shout(word, level)}>{word}</button>
  {/each}
</div>
