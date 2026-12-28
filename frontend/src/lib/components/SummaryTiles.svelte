<script lang="ts">
  import { cardName, tantoCards, type Suit } from "$lib/cards";
  import { t } from "$lib/i18n.svelte";
  import { luck, signed, type Summary } from "$lib/summary";
  import StatTile from "./StatTile.svelte";

  /** One player's numbers, or a team's: the general summary's medallions, with the same names. */
  interface Props {
    /** Names the tiles' tooltips and test ids: `<id>-<medal>`. */
    id: string;
    summary: Summary;
    /** The table's average hand, to tell the lucky from the unlucky. */
    average: number;
    /** The player's name, or the team's. */
    name: string;
  }

  let { id, summary: s, average, name }: Props = $props();

  type Tile = {
    /** Its medallion and texts: `statTitle.<key>`, `playerText.<key>`. */
    key:
      | "mvp"
      | "luckiest"
      | "unluckiest"
      | "strongest_hand"
      | "best_tanto"
      | "rondas"
      | "envido_king"
      | "loudest"
      | "liar"
      | "prudent";
    value?: number | string;
    cards?: { number: number; suit: string }[];
    note?: string;
    vars?: Record<string, string | number>;
  };

  const words = (cards: { number: number; suit: string }[]) =>
    cards.map((c) => cardName(c.number, c.suit as Suit)).join(", ");
  const lucky = $derived(luck(s.strength, average));

  // In the general summary's order.
  const tiles = $derived<Tile[]>([
    // a partido that was halfway when the points began to be counted has none
    ...(s.points == null ? [] : [{ key: "mvp" as const, value: s.points }]),
    { key: lucky < 0 ? "unluckiest" : "luckiest", value: signed(lucky) },
    {
      key: "strongest_hand",
      cards: s.best_hand.cards,
      vars: { mano: s.best_hand.mano, cards: words(s.best_hand.cards) },
    },
    {
      key: "best_tanto",
      cards: tantoCards(s.best_tanto.cards),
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

<ul class="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
  {#each tiles as tile, i (tile.key)}
    <StatTile
      id="{id}-{tile.key}"
      medal={tile.key}
      title={t(`statTitle.${tile.key}`)}
      text={t(`playerText.${tile.key}`, { name, value: tile.value ?? "", ...tile.vars })}
      value={tile.value}
      cards={tile.cards}
      index={i}
    >
      {#if tile.note}<span class="text-xs text-amber-100/75">{tile.note}</span>{/if}
    </StatTile>
  {/each}
</ul>
