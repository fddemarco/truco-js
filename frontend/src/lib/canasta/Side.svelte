<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import CardFace from "./Card.svelte";
  import { meldWidth } from "./layout";
  import Meld from "./Meld.svelte";
  import type { CanastaSideView, Card, Lay } from "./types";

  // A side's part of the felt: its name, what it needs, its red threes and its juegos, sized so
  // that all of them fit. The viewer's also shows the juegos set aside to open with.
  let {
    side,
    name,
    canastasToCut,
    aside = [],
    fresh = [],
    pickable = () => false,
    onPick = () => {},
    onTakeBack = () => {},
  }: {
    side: CanastaSideView;
    name: string;
    canastasToCut: number;
    /** Juegos set aside to open with. */
    aside?: Lay[];
    /** Numbers of the juegos the move on screen touched. */
    fresh?: number[];
    /** Whether a juego takes the cards picked in the hand. */
    pickable?: (number: number) => boolean;
    onPick?: (number: number) => void;
    onTakeBack?: (number: number) => void;
  } = $props();

  let width = $state(0);
  let height = $state(0);
  const sizes = $derived([...side.melds, ...aside].map((m) => m.cards.length));
  const card = $derived(meldWidth(width, height, sizes, 74));
  const reds = $derived(side.red_threes as Card[]);
</script>

<section class="flex min-h-0 min-w-0 flex-1 flex-col gap-1.5">
  <header class="flex h-6 items-center gap-2 text-xs whitespace-nowrap text-emerald-50/85">
    <span class="truncate font-bold text-emerald-50">{name}</span>
    <span class="tabular-nums"
      >{side.opened
        ? side.canastas < canastasToCut
          ? t("canasta.canastas", { n: side.canastas, of: canastasToCut })
          : t("canasta.enough", { n: side.canastas })
        : t("canasta.opensWith", { n: side.minimum })}</span
    >
    {#if reds.length}
      <span
        class="flex"
        role="img"
        aria-label={t("canasta.redThrees", { n: reds.length })}
        title={t("canasta.redThrees", { n: reds.length })}
      >
        {#each reds as c, i (i)}
          <CardFace card={c} class="w-4 {i ? '-ml-1' : ''}" />
        {/each}
      </span>
    {/if}
  </header>
  <div class="relative min-h-0 flex-1" bind:clientWidth={width} bind:clientHeight={height}>
    <div
      class="absolute inset-0 flex items-start gap-x-[calc(var(--c)*0.13)]"
      style="--c: {card}px"
    >
      {#each side.melds as m (m.number)}
        <Meld
          number={m.number}
          cards={m.cards as Card[]}
          width={card}
          fresh={fresh.includes(m.number)}
          onpick={pickable(m.number) ? () => onPick(m.number) : null}
        />
      {/each}
      {#each aside as lay (`aside-${lay.number}`)}
        <Meld
          number={lay.number}
          cards={lay.cards}
          width={card}
          ghost
          onpick={() => (pickable(lay.number) ? onPick(lay.number) : onTakeBack(lay.number))}
        />
      {/each}
    </div>
  </div>
</section>
