<script lang="ts">
  import { flags } from "$lib/flags";
  import { i18n, t } from "$lib/i18n.svelte";
  import Fosforos from "$lib/shop/Fosforos.svelte";
  import { ACHIEVEMENTS, prizesOf } from "./award";
  import { reachedIn } from "./book.svelte";
  import { levelKey, MATERIALS } from "./levels";
  import { medalSrc } from "./medal";

  /** At a game's end, the achievements it won, the fósforos they paid, and the way to all of them. Nothing for none. */
  let { id, game }: { id: string; game: string } = $props();
  const won = $derived(flags.achievements ? (reachedIn(id) ?? []) : []);
  // Of two levels at once, the best.
  const medals = $derived(
    (ACHIEVEMENTS[game]?.list ?? []).flatMap((each) => {
      const level = each.levels.findLast((l) => won.includes(levelKey(game, each, l)));
      return level ? [{ each, level }] : [];
    }),
  );
  const wordFor = ({ each, level }: (typeof medals)[number]) =>
    level.material
      ? `${each.name[i18n.locale]}: ${MATERIALS[level.material][i18n.locale]}`
      : each.name[i18n.locale];
</script>

{#if medals.length}
  <a
    href="/{game}/achievements"
    class="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-black/35 py-0.5 pr-4 pl-1.5 font-bold text-amber-200 hover:bg-black/50"
    title={medals.map(wordFor).join(" · ")}
    data-testid="gained"
  >
    <span class="flex">
      {#each medals.slice(0, 4) as { each, level } (each.id)}
        <img src={medalSrc(level.material, each.glyph)} alt="" class="-ml-2 h-9 w-9 first:ml-0" />
      {/each}
    </span>
    {medals.length === 1 ? wordFor(medals[0]) : t("achievements.gained", { n: medals.length })}
    {#if flags.shop}<span class="ml-1 flex" data-testid="earned"
        >+<Fosforos n={prizesOf(won)} /></span
      >{/if}
  </a>
{/if}
