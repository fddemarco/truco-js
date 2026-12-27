<script lang="ts">
  import { onMount } from "svelte";
  import { avatarSrc } from "$lib/avatar/avatar";
  import Icon from "$lib/components/Icon.svelte";
  import PageHeader from "$lib/components/PageHeader.svelte";
  import { GAMES } from "$lib/games";
  import { t } from "$lib/i18n.svelte";
  import { rounds } from "./league";
  import { lookBack } from "./partido";
  import RocaSays from "./RocaSays.svelte";
  import { currentTier, isOpen, nextIn, story } from "./story.svelte";
  import { championOf, TIER_IDS, TIERS, type TierId } from "./tiers";

  // The four leagues, from the neighbourhood's to the world's: how each one goes, and only the
  // one the story goes on in is lit.
  const now = $derived(currentTier());

  onMount(() => void lookBack());

  function format(id: TierId): string {
    const { rivals, bestOf, target } = TIERS[id];
    return bestOf === 1
      ? t("truco.story.format", { rivals: rivals.length, target })
      : t("truco.story.formatBest", { rivals: rivals.length, best: bestOf, target });
  }
  function state(id: TierId): string {
    if (!isOpen(id)) {
      const before = TIER_IDS[TIER_IDS.indexOf(id) - 1];
      return t("truco.story.locked", { league: t(`truco.story.${before}`) });
    }
    const next = nextIn(id);
    if (next?.kind === "match" && (next.rival > 1 || next.won.some(Boolean) || id === now))
      return t("truco.story.playing", { n: next.rival, total: TIERS[id].rivals.length });
    if (next?.kind === "playoff") return t("truco.story.settling");
    if (story().beaten.includes(id))
      return t("truco.story.beaten", { name: championOf(TIERS[id]).name });
    if (story().won.includes(id)) return t("truco.story.wonLeague");
    return next?.kind === "lost" ? t("truco.story.ended") : t("truco.story.open");
  }
</script>

<div class="theme-table mx-auto max-w-3xl">
  <div class="table-panel space-y-5 rounded-2xl p-4 sm:p-6">
    <PageHeader
      title={t("truco.story.title")}
      back="/truco"
      backLabel={GAMES.find((g) => g.id === "truco")?.name}
    />
    <RocaSays text={t("truco.story.path.roca")} />
    <ol class="space-y-3">
      {#each TIER_IDS as id (id)}
        {@const open = isOpen(id)}
        <li>
          <a
            href={open ? `/truco/story/${id}` : undefined}
            class="tier"
            class:now={id === now}
            class:shut={!open}
            aria-disabled={!open || undefined}
            aria-current={id === now ? "step" : undefined}
            data-testid="tier-{id}"
          >
            <span class="min-w-0 flex-1">
              <span class="block text-xl font-black text-amber-50">{t(`truco.story.${id}`)}</span>
              <span class="block text-sm text-amber-100/80">{format(id)}</span>
              <span class="block text-sm font-semibold text-amber-300">{state(id)}</span>
            </span>
            <span class="faces" aria-hidden="true">
              {#each TIERS[id].rivals as rival (rival.id)}
                <img src={avatarSrc(rival.character)} alt="" />
              {/each}
            </span>
            {#if open}<Icon name="chevronRight" class="h-5 w-5 shrink-0 text-amber-200" />{/if}
          </a>
        </li>
      {/each}
    </ol>
  </div>
</div>

<style>
  .tier {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 1rem;
    border: 2px solid rgb(255 236 200 / 0.14);
    border-radius: 1rem;
    padding: 0.85rem 1rem;
    background: rgb(0 0 0 / 0.25);
  }
  .tier:not(.shut):hover {
    background: rgb(0 0 0 / 0.4);
  }
  .tier.now {
    border-color: var(--color-amber-400);
  }
  .tier.shut {
    cursor: default;
  }
  .tier.shut .faces {
    filter: grayscale(1) brightness(0.55);
  }
  .faces {
    display: flex;
    padding-left: 0.6rem;
  }
  .faces img {
    width: 2.5rem;
    height: 2.5rem;
    margin-left: -0.6rem;
    border: 2px solid rgb(28 14 5);
    border-radius: 50%;
    background: rgb(69 26 3);
    object-fit: cover;
  }
  /* The champion, the last one, is the one to beat. */
  .faces img:last-child {
    border-color: var(--color-amber-400);
  }
  /* On a phone the faces take a row of their own, under the words. */
  @media (max-width: 639px) {
    .faces {
      order: 1;
      width: 100%;
    }
  }
</style>
