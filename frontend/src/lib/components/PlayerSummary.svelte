<script lang="ts">
  import type { PlayerSummary } from "$lib/api/client";
  import { cardName, type Suit } from "$lib/cards";
  import { t, type MessageKey } from "$lib/i18n.svelte";
  import StatTile from "./StatTile.svelte";

  interface Props {
    summary: PlayerSummary;
    /** The table's average hand, to read this player's cards against. */
    average: number;
    name: string;
    teamName: string;
    /** The general summary's facts this player leads, by key. */
    awards: string[];
  }

  let { summary: s, average, name, teamName, awards }: Props = $props();

  type Tile = {
    /** Its medallion and texts: `player.<key>`, `playerText.<key>`. */
    key:
      | "luckiest"
      | "strongest_hand"
      | "best_tanto"
      | "rondas"
      | "envido_king"
      | "loudest"
      | "liar"
      | "prudent";
    value?: number;
    cards?: { number: number; suit: string }[];
    note?: string;
    vars?: Record<string, string | number>;
  };

  const words = (cards: { number: number; suit: string }[]) =>
    cards.map((c) => cardName(c.number, c.suit as Suit)).join(", ");

  // The general summary's medallions, in its order, each with this player's own number.
  const tiles = $derived<Tile[]>([
    {
      key: "luckiest",
      value: s.strength,
      note: t("player.average", { value: average }),
      vars: { value: s.strength, average },
    },
    {
      key: "strongest_hand",
      cards: s.best_hand.cards,
      note: t("player.mano", { mano: s.best_hand.mano }),
      vars: { mano: s.best_hand.mano, cards: words(s.best_hand.cards) },
    },
    {
      key: "best_tanto",
      value: s.best_tanto.value,
      note: t("player.mano", { mano: s.best_tanto.mano }),
      vars: {
        value: s.best_tanto.value,
        mano: s.best_tanto.mano,
        cards: words(s.best_tanto.cards),
      },
    },
    { key: "rondas", value: s.rondas },
    { key: "envido_king", value: s.envidos },
    {
      key: "loudest",
      value: s.truco_cantos + s.envido_cantos,
      note: t("player.cantos", { truco: s.truco_cantos, envido: s.envido_cantos }),
      vars: { truco: s.truco_cantos, envido: s.envido_cantos },
    },
    { key: "liar", value: s.bluffs },
    {
      key: "prudent",
      value: s.no_quieros + s.mazos,
      note: t("player.folds", { no: s.no_quieros, mazo: s.mazos }),
      vars: { no: s.no_quieros, mazo: s.mazos, quiero: s.quieros },
    },
  ]);
</script>

<div class="flex flex-col gap-3">
  <div class="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5">
    <h3 class="min-w-0 truncate text-lg font-black">
      {name}
      <span class="text-sm font-semibold {s.seat % 2 ? 'text-rose-200' : 'text-indigo-200'}"
        >{teamName}</span
      >
    </h3>
    {#each awards as key (key)}
      <span
        class="inline-flex items-center gap-1 rounded-full bg-amber-400/15 py-0.5 pr-2.5 pl-0.5 text-xs font-bold text-amber-200 ring-1 ring-amber-300/40"
        data-testid="award"
      >
        <img src="/ui/stats/{key}.svg" alt="" class="h-5 w-5" />
        {t(`statTitle.${key}` as MessageKey)}
      </span>
    {/each}
  </div>
  <ul class="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
    {#each tiles as tile, i (tile.key)}
      <StatTile
        id="player-{s.seat}-{tile.key}"
        medal={tile.key}
        title={t(`player.${tile.key}`)}
        text={t(`playerText.${tile.key}`, { name, value: tile.value ?? "", ...tile.vars })}
        value={tile.value}
        cards={tile.cards}
        index={i}
      >
        {#if tile.note}<span class="text-xs text-amber-100/75">{tile.note}</span>{/if}
      </StatTile>
    {/each}
  </ul>
</div>
