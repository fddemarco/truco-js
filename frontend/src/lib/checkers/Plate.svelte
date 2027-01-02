<script lang="ts">
  import type { Snippet } from "svelte";
  import Avatar from "$lib/components/Avatar.svelte";
  import { t } from "$lib/i18n.svelte";
  import Piece from "./Piece.svelte";
  import type { CheckersSeatView } from "./types";

  // A player beside the board: who they are, their colour and what they have taken, with what
  // they are told and can press when they play on this device. `across`: they sit on the other
  // side of the phone, so it is drawn facing them.
  let {
    seat,
    taken,
    mine,
    on,
    across = false,
    line,
    children,
  }: {
    seat: CheckersSeatView;
    /** How many of the rival's pieces they have taken. */
    taken: number;
    mine: boolean;
    /** It is their turn. */
    on: boolean;
    across?: boolean;
    line: string;
    children?: Snippet;
  } = $props();
</script>

<section class="plate" class:across data-testid="plate-{seat.seat}">
  <div class="who" class:on>
    <Avatar character={seat.character} label={seat.name} class="w-10 shrink-0 sm:w-12" />
    <div class="min-w-0 flex-1">
      <p class="flex items-center gap-1.5 text-sm leading-tight font-bold">
        <span class="w-4 shrink-0"><Piece white={seat.white} /></span>
        <span class="truncate" class:text-amber-300={mine}>{seat.name}</span>
        <span class="sr-only">{t(seat.white ? "checkers.whites" : "checkers.blacks")}</span>
      </p>
      <div class="taken" role="img" aria-label={t("checkers.taken", { name: seat.name, n: taken })}>
        {#each { length: taken } as _, i (i)}
          <span><Piece white={!seat.white} /></span>
        {/each}
      </div>
    </div>
  </div>
  <p class="line" role="status" data-testid="line-{seat.seat}">{line}</p>
  {#if children}<div class="tools">{@render children()}</div>{/if}
</section>

<style>
  .plate {
    display: grid;
    gap: 0.4rem;
    width: 100%;
    min-width: 0;
  }
  .who {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    min-width: 0;
    padding: 0.3rem 0.7rem;
    border-radius: 0.9rem;
    background: var(--table-plate);
  }
  .who.on {
    box-shadow: 0 0 0 2px #fcd34d;
  }
  .taken {
    display: flex;
    height: 1.25rem;
    align-items: center;
  }
  .taken span {
    width: 1.25rem;
    flex: none;
  }
  .taken span + span {
    margin-left: -0.4rem;
  }
  .line {
    min-height: 1.5rem;
    text-align: center;
    font-size: 1rem;
    font-weight: 700;
    line-height: 1.5rem;
  }
  .tools {
    display: flex;
    gap: 0.4rem;
  }
  /* Two people with the phone lying between them; on a computer both look the same way. */
  @media (pointer: coarse) and (orientation: portrait) {
    .across {
      rotate: 180deg;
    }
  }
</style>
