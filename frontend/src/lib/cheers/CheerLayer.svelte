<script lang="ts" generics="B extends Beat<any>">
  import { paceOf } from "$lib/animation";
  import { profile } from "$lib/profile.svelte";
  import type { Beat } from "$lib/table/beats";
  import { cheers as words } from "./cheer.svelte";
  import CheerBurst from "./CheerBurst.svelte";
  import { cheerFor, type GameCheers } from "./grade";

  // The words over a table: it watches the moves as they play, asks the game how great each one
  // is and shows what it earns.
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

  let seen: number | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  $effect(() => {
    if (!beat || thinking || beat.id === seen) return;
    seen = beat.id;
    const earned = cheerFor(cheers, beat, mySeats);
    if (earned) timer = setTimeout(() => words.shout(earned.level), earned.after);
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
