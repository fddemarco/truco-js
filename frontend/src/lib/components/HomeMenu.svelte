<script lang="ts">
  import "@fontsource/ranchers/latin-400.css";
  import type { Snippet } from "svelte";
  import { ACHIEVEMENTS, isWaiting } from "$lib/achievements/award";
  import { cardSrc } from "$lib/cards";
  import { flags } from "$lib/flags";
  import { GAMES } from "$lib/games";
  import Matchbook from "$lib/hub/Matchbook.svelte";
  import Matchbox from "$lib/hub/Matchbox.svelte";
  import { PAINTED } from "$lib/hub/painted";
  import PlaySign from "$lib/hub/PlaySign.svelte";
  import { playersText, t } from "$lib/i18n.svelte";
  import { setupOf } from "$lib/setup/games";
  import { storyFirst } from "$lib/story/first";
  import type BigChoice from "./BigChoice.svelte";
  import HomeHeader from "./HomeHeader.svelte";
  import PlayButtons from "./PlayButtons.svelte";
  import Waiting from "./Waiting.svelte";

  // A game's home on the hub's table: its box is the one just picked up there,
  // and says the game's name. Beside it, the ways to play
  // (PlayButtons), and a card for each thing that is one level down: the four, the worst of the
  // deck, to start learning, the ancho de espadas, which ends any argument, for the reglamento,
  // and a king for the achievements. Truco's story, where there is one, is the first of the signs.
  // A one-player game has no room or bots: it brings its own ways to play, drawn with `PlaySign`.
  let { game: id = "truco", play }: { game?: string; play?: Snippet<[typeof BigChoice]> } =
    $props();

  const game = $derived(GAMES.find((g) => g.id === id)!);
  const isTruco = $derived(id === "truco");
  const cards = $derived(
    [
      {
        href: `/${id}/learn`,
        src: cardSrc(4, "copa"),
        title: t("home.learn"),
        hint: t(isTruco ? "home.learnHint" : "gameHome.learnHint"),
        on: game.lessons !== false,
      },
      {
        href: `/${id}/rules`,
        src: cardSrc(1, "espada"),
        title: t("home.rules"),
        hint: t(isTruco ? "home.rulesHint" : "gameHome.rulesHint"),
        on: true,
      },
      {
        href: `/${id}/achievements`,
        src: cardSrc(12, "oro"),
        title: t("achievements.title"),
        hint: t("achievements.homeHint"),
        on: flags.achievements && !!ACHIEVEMENTS[id],
        waiting: isWaiting(id),
      },
    ].filter((card) => card.on),
  );
</script>

<div class="home relative mx-auto max-w-5xl">
  <HomeHeader back />

  <div class="layout">
    <h1 class="sr-only">{game.name}</h1>
    <div class="book">
      {#if PAINTED[id]?.shape === "book"}<Matchbook {game} big />{:else}<Matchbox {game} />{/if}
    </div>
    <div class="intro">
      <p>{t(isTruco ? "home.tagline" : game.hint)}</p>
      <p class="mt-1 font-bold">{playersText(game.players)}</p>
    </div>
    <div class="play">
      {#if play}{@render play(PlaySign)}{:else}<PlayButtons
          game={setupOf(id)}
          choice={PlaySign}
          {...isTruco ? storyFirst() : {}}
        />{/if}
    </div>
    <nav class="more" style:--cards={cards.length} aria-label={t("nav.menu")}>
      {#each cards as card (card.href)}
        <a href={card.href} class="card-link">
          <span class="picture">
            <img src={card.src} alt="" />
            {#if card.waiting}<Waiting label={t("achievements.waiting")} />{/if}
          </span>
          <span class="min-w-0">
            <span class="name">{card.title}</span>
            <span class="block text-sm leading-snug">{card.hint}</span>
          </span>
        </a>
      {/each}
    </nav>
  </div>
</div>

<style>
  .home {
    --ink: #2b1507;
    color: var(--ink);
  }
  :global(:root[data-theme="night"]) .home {
    --ink: #f8e6bd;
  }

  /* A phone: the book and what it is beside each other, then the menu. */
  .layout {
    display: grid;
    grid-template:
      "book intro" auto
      "play play" auto
      "more more" auto / 44% minmax(0, 1fr);
    gap: 1.25rem 1.1rem;
    align-items: center;
    max-width: 30rem;
    margin-inline: auto;
    padding-bottom: 1rem;
  }
  .book {
    grid-area: book;
    transform: rotate(-2.2deg);
  }
  .intro {
    grid-area: intro;
    font-size: clamp(1rem, 4.6vw, 1.125rem);
    line-height: 1.45;
  }
  .play {
    grid-area: play;
  }
  .more {
    grid-area: more;
    display: grid;
    gap: 1rem;
    margin-top: 0.25rem;
  }

  @media (min-width: 900px), (min-width: 640px) and (orientation: landscape) {
    /* In the middle of a tall window, under the header. */
    .home {
      display: flex;
      min-height: calc(100dvh - 3rem - var(--tab-bar, 0rem));
      flex-direction: column;
    }
    .layout {
      grid-template:
        "book intro" auto
        "book play" auto
        "more more" auto / minmax(0, min(23rem, 36vw)) minmax(0, 1fr);
      gap: 1.25rem clamp(1.5rem, 5vw, 3.5rem);
      width: 100%;
      max-width: none;
      margin-block: auto;
    }
    .intro {
      max-width: 34rem;
      align-self: end;
      font-size: clamp(1.125rem, 1.9vw, 1.5rem);
    }
    .play {
      align-self: start;
    }
    .more {
      grid-template-columns: repeat(var(--cards), 1fr);
      gap: clamp(1.25rem, 3.5vw, 2.5rem);
      align-items: center;
      margin-top: 1rem;
    }
  }

  /* A card put down on the table, with what it opens written beside it. */
  .card-link {
    display: flex;
    align-items: center;
    gap: 1rem;
    border-radius: 6px;
    outline-offset: 6px;
  }
  .card-link:focus-visible {
    outline: 3px solid var(--ink);
  }
  .picture {
    position: relative;
    width: 4rem;
    flex-shrink: 0;
  }
  .card-link img {
    width: 100%;
    border-radius: 5px;
    box-shadow: 0 0.2rem 0.5rem rgb(30 12 2 / 0.45);
    transform: rotate(-5deg);
    transition: transform 260ms cubic-bezier(0.3, 1.4, 0.5, 1);
  }
  .card-link:nth-child(2) img {
    transform: rotate(4deg);
  }
  .card-link:is(:hover, :focus-visible) img {
    transform: translateY(-0.35rem) rotate(0deg);
  }
  .name {
    display: block;
    font-family: "Ranchers", "Arial Black", sans-serif;
    font-size: 1.5rem;
    line-height: 1.1;
  }
  .card-link:hover .name {
    text-decoration: underline;
    text-decoration-thickness: 2px;
    text-underline-offset: 3px;
  }
  @media (prefers-reduced-motion: reduce) {
    .card-link img {
      transition: none;
    }
  }
</style>
