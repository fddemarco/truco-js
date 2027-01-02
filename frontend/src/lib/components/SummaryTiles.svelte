<script lang="ts">
  import type { CardModel } from "$lib/api/client";
  import { cardName } from "$lib/cardText";
  import { tallyCards, type Suit } from "$lib/cards";
  import { t } from "$lib/i18n.svelte";
  import { luck, luckMedal, signed, type Summary } from "$lib/summary";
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
      | "even_luck"
      | "strongest_hand"
      | "best_tally"
      | "rounds"
      | "envido_king"
      | "loudest"
      | "liar"
      | "prudent";
    value?: number | string;
    cards?: CardModel[];
    vars?: Record<string, string | number>;
  };

  const words = (cards: { number: number; suit: string }[]) =>
    cards.map((c) => cardName(c.number, c.suit as Suit)).join(", ");
  const lucky = $derived(luck(s.strength, average));

  // In the general summary's order.
  const tiles = $derived<Tile[]>([
    // a match that was halfway when the points began to be counted has none
    ...(s.points == null ? [] : [{ key: "mvp" as const, value: s.points }]),
    { key: luckMedal(lucky), value: signed(lucky) },
    {
      key: "strongest_hand",
      cards: s.best_hand.cards,
      vars: { hand: s.best_hand.hand_no, cards: words(s.best_hand.cards) },
    },
    {
      key: "best_tally",
      cards: tallyCards(s.best_tally.cards),
      vars: {
        value: s.best_tally.value,
        hand: s.best_tally.hand_no,
        cards: words(s.best_tally.cards),
      },
    },
    { key: "rounds", value: s.rounds },
    { key: "envido_king", value: s.envidos },
    {
      key: "loudest",
      value: s.truco_calls + s.envido_calls,
      vars: { truco: s.truco_calls, envido: s.envido_calls },
    },
    { key: "liar", value: s.bluffs },
    {
      key: "prudent",
      value: s.no_quieros + s.decks,
      vars: { no: s.no_quieros, deck: s.decks, quiero: s.quieros },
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
    />
  {/each}
</ul>
