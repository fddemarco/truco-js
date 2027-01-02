<script lang="ts">
  import { CHARACTER_NAMES } from "$lib/avatar/names";
  import { fade } from "svelte/transition";
  import { avatarSrc, countryOf, type Character } from "$lib/avatar/avatar";
  import Flag from "$lib/avatar/Flag.svelte";
  import Icon from "$lib/components/Icon.svelte";
  import { i18n, t } from "$lib/i18n.svelte";
  import { homeOf, mapSrc, placeOf, roadOf, tripOf, whereIs, zoomOf } from "./journey";
  import { against } from "./league";
  import { nextIn, story, tierOf } from "./story.svelte";
  import { championOf, hasFlags, TIER_IDS, type TierId } from "./tiers";

  // The league's map: each rival in their town, and a dashed line to the next while
  // the player waits for the trip, who is then there at once: nothing moves on the way. It stays on the page while the league changes, so that going up a league zooms the map out.
  let {
    id,
    me,
    waiting,
  }: {
    id: TierId;
    me: { name: string; character: Character };
    /** The next rival is still to be reached. */
    waiting: boolean;
  } = $props();

  const tier = $derived(tierOf(id));
  const league = $derived(story().leagues[id]);
  const next = $derived(nextIn(id));
  const road = $derived(roadOf(id, tier.rivals));
  const going = $derived(next && "rival" in next ? next.rival : null);

  const at = $derived(whereIs(road, next, waiting));
  const trip = $derived(waiting ? tripOf(road, next) : null);

  /** The rival whose name is shown: the one tapped, or the one who comes next. */
  let tapped = $state<{ tier: TierId; rival: number } | null>(null);
  const shown = $derived(tapped?.tier === id ? tapped.rival : (going ?? tier.rivals.length));
  const who = $derived(tier.rivals[shown - 1]);
</script>

<section aria-label={t("truco.story.map", { league: t(`truco.story.${id}`) })}>
  <div class="map" data-testid="story-map">
    {#each TIER_IDS as each (each)}
      <img
        src={mapSrc(each)}
        alt=""
        class="layer"
        class:current={each === id}
        style:transform={zoomOf(each, id)}
      />
    {/each}
    {#key id}
      <div class="absolute inset-0" in:fade={{ delay: 900, duration: 400 }}>
        <svg viewBox="0 0 100 100" class="absolute inset-0 h-full w-full" aria-hidden="true">
          <circle class="home" cx={homeOf(id)[0]} cy={homeOf(id)[1]} r="1.1" />
          {#if trip}
            {@const [[x1, y1], [x2, y2]] = trip}
            <g class="trip" data-testid="story-trip">
              <line {x1} {y1} {x2} {y2} />
              <line {x1} {y1} {x2} {y2} class="dash" />
            </g>
          {/if}
        </svg>
        <ul>
          {#each tier.rivals as rival, i (rival.id)}
            {@const [x, y] = placeOf(id, rival)}
            {@const how = league ? against(tier, league, i + 1) : null}
            <li>
              <button
                type="button"
                class="pin {how ?? ''}"
                class:next={going === i + 1}
                class:shown={shown === i + 1}
                class:edge={x > 88}
                style:left="{x}%"
                style:top="{y}%"
                aria-pressed={shown === i + 1}
                aria-label="{CHARACTER_NAMES[rival.character]}, {rival.place[i18n.locale]}{how
                  ? `: ${t(`truco.story.map.${how}`)}`
                  : ''}"
                onclick={() => (tapped = { tier: id, rival: i + 1 })}
              >
                <span class="face"><img src={avatarSrc(rival.character)} alt="" /></span>
                {#if rival === championOf(tier)}
                  <span class="mark cup"><Icon name="trophy" class="h-full w-full" /></span>
                {:else if how}
                  <span class="mark {how}">{how === "won" ? "✓" : "✕"}</span>
                {/if}
              </button>
            </li>
          {/each}
        </ul>
        <span
          class="pin player"
          class:beside={at[1] > 82}
          style:left="{at[0]}%"
          style:top="{at[1]}%"
          title={me.name}
          data-testid="story-player"
        >
          <span class="face"><img src={avatarSrc(me.character)} alt="" /></span>
        </span>
      </div>
    {/key}
  </div>
  <p class="caption">
    <span class="truncate font-bold text-amber-50">{CHARACTER_NAMES[who.character]}</span>
    {#if hasFlags(id)}<Flag country={countryOf(who.character)} />{/if}
    <span class="ml-auto shrink-0 text-amber-100/85">{who.place[i18n.locale]}</span>
  </p>
</section>

<style>
  .map {
    position: relative;
    aspect-ratio: 1;
    overflow: hidden;
    border: 3px solid rgb(74 45 20);
    border-radius: 1rem 1rem 0 0;
    background: #a9c7bf;
    container-type: inline-size;
  }
  .layer {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    transition:
      transform 1.4s cubic-bezier(0.6, 0, 0.2, 1),
      opacity 0.7s ease 0.35s;
  }
  .layer.current {
    opacity: 1;
  }
  .home {
    fill: rgb(67 56 202);
    stroke: #fff;
    stroke-width: 0.4;
  }
  .trip line {
    stroke: #fffaf0;
    stroke-width: 2;
    stroke-linecap: round;
  }
  .trip .dash {
    stroke: rgb(67 56 202);
    stroke-width: 1.1;
    stroke-dasharray: 2.2 2.2;
  }
  /* The tip of a pin is its town: a rival's face is over it, and the player's under it. */
  .pin {
    --size: clamp(1.75rem, 9.5cqw, 3.25rem);
    --edge: rgb(255 244 220);
    position: absolute;
    display: block;
    width: var(--size);
    height: var(--size);
    transform: translate(-50%, -118%);
    transform-origin: 50% 118%;
  }
  .pin::after {
    position: absolute;
    top: 92%;
    left: 50%;
    border: calc(var(--size) * 0.14) solid transparent;
    border-top: calc(var(--size) * 0.24) solid var(--edge);
    border-bottom-width: 0;
    content: "";
    transform: translateX(-50%);
  }
  .face {
    display: block;
    width: 100%;
    height: 100%;
    overflow: hidden;
    border: 2px solid var(--edge);
    border-radius: 50%;
    background: rgb(69 26 3);
    box-shadow: 0 1px 4px rgb(0 0 0 / 0.45);
  }
  .face img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .pin.shown {
    z-index: 1;
    --edge: rgb(254 240 138);
  }
  .pin.next {
    z-index: 2;
    --size: clamp(2.25rem, 12cqw, 4.25rem);
    --edge: var(--color-amber-400);
  }
  .pin.won .face img,
  .pin.lost .face img {
    filter: grayscale(0.7) brightness(0.8);
  }
  .pin:focus-visible {
    z-index: 3;
    outline: none;
  }
  .pin:focus-visible .face {
    outline: 3px solid rgb(30 27 75);
    outline-offset: 1px;
  }
  .mark {
    position: absolute;
    right: -18%;
    bottom: -8%;
    display: grid;
    width: 1.1rem;
    height: 1.1rem;
    place-items: center;
    border-radius: 50%;
    background: rgb(21 128 61);
    color: #fff;
    font-size: 0.7rem;
    font-weight: 900;
    line-height: 1;
  }
  .edge .mark {
    right: auto;
    left: -18%;
  }
  .mark.lost {
    background: rgb(159 18 57);
  }
  .mark.cup {
    padding: 0.15rem;
    background: rgb(180 83 9);
  }
  .player {
    --edge: rgb(129 140 248);
    z-index: 2;
    pointer-events: none;
    transform: translate(-50%, 18%);
  }
  .player::after {
    top: auto;
    bottom: 92%;
    border: calc(var(--size) * 0.14) solid transparent;
    border-top-width: 0;
    border-bottom: calc(var(--size) * 0.24) solid var(--edge);
  }
  /* So far south there is no room under the town. */
  .player.beside {
    transform: translate(-130%, -50%);
  }
  .player.beside::after {
    display: none;
  }
  .caption {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    border-radius: 0 0 1rem 1rem;
    padding: 0.5rem 0.9rem;
    background: rgb(74 45 20);
  }
  @media (prefers-reduced-motion: reduce) {
    .layer {
      transition: none;
    }
  }
</style>
