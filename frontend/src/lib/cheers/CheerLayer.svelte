<script lang="ts" generics="B extends Beat<any>">
  import { paceOf } from "$lib/animation";
  import { profile } from "$lib/profile.svelte";
  import type { Beat } from "$lib/table/beats";
  import { cheers as words } from "./cheer.svelte";
  import { drawing } from "./burst";
  import CheerBurst from "./CheerBurst.svelte";
  import { cheerFor, type GameCheers } from "./grade";
  import { WORDS } from "./words";

  // The words over a table: it watches the moves as they play, asks the game how great each one
  // is and shows what it earns. The player can switch them off (CheersSettings.svelte).
  let {
    cheers,
    beat,
    thinking,
    mySeats,
  }: {
    cheers: GameCheers<B>;
    beat: B | null;
    /** The move isn't on the table yet. */
    thinking: boolean;
    mySeats: readonly number[];
  } = $props();

  // The drawings are fetched once the table has had time for its own pictures.
  const FETCH_MS = 5000;
  $effect(() => {
    if (!profile.cheers) return words.clear(); // one on the table goes at once
    const later = setTimeout(() => {
      for (const word of Object.values(WORDS).flat()) {
        void drawing(word);
      }
    }, FETCH_MS);
    return () => clearTimeout(later);
  });

  let seen: number | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  $effect(() => {
    if (!beat || thinking || beat.id === seen) return;
    seen = beat.id;
    const earned = cheerFor(cheers, beat, mySeats);
    if (earned) timer = setTimeout(() => profile.cheers && words.shout(earned.level), earned.after);
  });
  $effect(() => () => {
    clearTimeout(timer);
    words.clear();
  });
</script>

{#if words.shown}
  {@const cheer = words.shown}
  {#key cheer.key}
    <CheerBurst {cheer} pace={paceOf(profile.timing)} onDone={() => words.done(cheer.key)} />
  {/key}
{/if}
