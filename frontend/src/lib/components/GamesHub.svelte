<script lang="ts">
  import "@fontsource/ranchers/latin-400.css";
  import { APP_NAME } from "$lib/app";
  import { GAMES, gamesIn, GROUPS, type GameEntry } from "$lib/games";
  import Matchbook from "$lib/hub/Matchbook.svelte";
  import Matchbox from "$lib/hub/Matchbox.svelte";
  import MatchLettering from "$lib/hub/MatchLettering.svelte";
  import { PAINTED } from "$lib/hub/painted";
  import { playersText, t } from "$lib/i18n.svelte";
  import { profile } from "$lib/profile.svelte";
  import NoticeDialog from "$lib/table/NoticeDialog.svelte";
  import { takeNotice } from "$lib/table/notice";
  import HomeCorner from "./HomeCorner.svelte";
  import Icon from "./Icon.svelte";
  import InstallCard from "./InstallCard.svelte";
  import ScreenButton from "./ScreenButton.svelte";

  // The app's home (/): a bar's table with a matchbox per game, since truco is scored with
  // matches, and the app's name laid out with them; under it, "¡Falta uno!", what a table shouts
  // when it is a player short. By day the sun comes through the window; by night the matches of the title are
  // lit and give the table its light. Truco's box is the big one. A game still being built shows
  // shut, as coming soon. Each game's own home (/truco...) has its play, learn and rules.

  const [first, ...others] = GAMES;
  const groups = GROUPS.map((g) => ({
    ...g,
    games: gamesIn(g.id).filter((game) => others.includes(game)),
  })).filter((g) => g.games.length > 0);

  // Why a table sent the player here, if it did. On a first visit the welcome dialog goes first.
  let notice = $state(takeNotice());
</script>

{#snippet entry(game: GameEntry, big: boolean)}
  {#if PAINTED[game.id]?.shape === "book"}<Matchbook {game} {big} />{:else}<Matchbox {game} />{/if}
  <div class="caption">
    <!-- The name is lettered on the box: here it is for whoever can't see it. -->
    <h3 class="sr-only">{game.name}</h3>
    <p class={big ? "text-base sm:text-lg" : "text-[13px] leading-snug sm:text-sm"}>
      {t(game.hint)}
    </p>
    <p class="mt-0.5 font-bold {big ? 'text-base' : 'text-[13px] sm:text-sm'}">
      {playersText(game.players)}{#if !game.href}. {t("menu.soon")}{/if}
    </p>
  </div>
{/snippet}

{#snippet box(game: GameEntry, big = false)}
  {#if game.href}
    <a href={game.href} class="box">{@render entry(game, big)}</a>
  {:else}
    <div class="box" aria-disabled="true">{@render entry(game, big)}</div>
  {/if}
{/snippet}

<div class="table-top" aria-hidden="true"><div class="sun"></div></div>

<div class="hub relative mx-auto max-w-6xl">
  <div class="dark" aria-hidden="true"></div>

  <!-- The header: its buttons stay in place over the table, which scrolls under them. Between them
       it is nothing, neither painted nor in the way of a tap. -->
  <header
    class="pointer-events-none sticky top-[env(safe-area-inset-top)] z-20 -mt-3 h-18 *:pointer-events-auto"
  >
    <ScreenButton
      class="absolute top-4 left-0 z-10 rounded-full bg-slate-950/45 p-2.5 text-white backdrop-blur hover:bg-slate-950/65"
    />
    <div class="absolute top-0 -right-4 left-0 h-0"><HomeCorner /></div>
  </header>

  <section class="grid items-center gap-x-10 gap-y-6 sm:grid-cols-2 sm:pb-2">
    <div class="relative z-10">
      <h1>
        <span class="sr-only">{APP_NAME}</span>
        <MatchLettering text={APP_NAME} />
      </h1>
      <p class="ink call mt-4 text-3xl sm:text-4xl">{t("hub.call")}</p>
      <p class="ink mt-2 max-w-md text-base sm:text-lg">{t("hub.intro", { n: GAMES.length })}</p>
    </div>
    <div class="first">{@render box(first, true)}</div>
  </section>

  <div class="relative z-10 mt-6 empty:hidden"><InstallCard /></div>

  {#each groups as group (group.id)}
    <section class="mt-9" aria-labelledby="hub-{group.id}">
      <h2 id="hub-{group.id}" class="ink relative z-10 mb-3 text-3xl">{t(group.title)}</h2>
      <ul
        class="grid grid-cols-2 gap-x-4 gap-y-6 sm:gap-x-7 sm:gap-y-8 md:grid-cols-3 lg:grid-cols-4"
      >
        {#each group.games as game (game.id)}
          <li>{@render box(game)}</li>
        {/each}
      </ul>
    </section>
  {/each}

  <nav class="relative z-10 mt-10 flex justify-center pb-4" aria-label={t("nav.menu")}>
    <a
      href="/settings"
      class="inline-flex min-h-11 items-center gap-2 rounded-full bg-slate-950/45 px-5 font-semibold text-white backdrop-blur hover:bg-slate-950/65"
      ><Icon name="gear" class="h-5 w-5" />{t("home.settings")}</a
    >
  </nav>
</div>

{#if notice && profile.name}
  <NoticeDialog {notice} onClose={() => (notice = null)} />
{/if}

<style>
  .hub {
    --ink: #2b1507;
    color: var(--ink);
  }
  .ink {
    color: var(--ink);
  }
  h2,
  .call {
    font-family: "Ranchers", "Arial Black", sans-serif;
    line-height: 1;
  }

  /* The table: the menus' wood, pale in the sun, with dark matches and dark text on it. */
  .table-top {
    position: fixed;
    inset: 0;
    z-index: -1;
    overflow: hidden;
    background:
      linear-gradient(rgb(243 200 138 / 0.66), rgb(232 184 118 / 0.66)),
      url("/ui/wood-grain.webp") 0 0 / 56rem,
      #c08a50;
  }
  /* The window's light across it, with the shadow of its bars. */
  .sun {
    position: absolute;
    inset: -30% -10%;
    transform: rotate(-24deg);
    background: linear-gradient(
      90deg,
      transparent 12%,
      rgb(255 244 214 / 0.5) 12.4% 26%,
      transparent 26.4% 28%,
      rgb(255 244 214 / 0.5) 28.4% 42%,
      transparent 42.4% 62%,
      rgb(255 244 214 / 0.36) 62.4% 76%,
      transparent 76.4% 78%,
      rgb(255 244 214 / 0.36) 78.4% 92%,
      transparent 92.4%
    );
  }

  /* Over the night's dark: every box is as bright as the first, wherever it is on the table. */
  .box {
    position: relative;
    z-index: 1;
    display: block;
    border-radius: 4px;
    outline-offset: 6px;
  }
  .box:focus-visible {
    outline: 3px solid var(--ink);
  }
  .caption {
    padding: 0.7rem 8% 0 0.1rem;
  }
  /* A matchbook is taller than a box: the first one leaves room for the games below. */
  .first:has(:global(.book)) {
    width: 100%;
    max-width: 20rem;
    justify-self: center;
  }
  @media (min-width: 640px) {
    .first:has(:global(.book)) {
      max-width: 22rem;
    }
  }
  /* Put down by hand, not by a grid. */
  .first :global(.matchbox) {
    transform: rotate(1.6deg);
  }
  li:nth-child(4n + 1) :global(.matchbox) {
    transform: rotate(-1.3deg);
  }
  li:nth-child(4n + 2) :global(.matchbox) {
    transform: rotate(0.8deg);
  }
  li:nth-child(4n + 3) :global(.matchbox) {
    transform: rotate(-0.5deg);
  }
  li:nth-child(4n) :global(.matchbox) {
    transform: rotate(1.5deg);
  }

  /* Night: the bar with its lights off, and the title's matches for a lamp. */
  :global(:root[data-theme="night"]) .hub {
    --ink: #f8e6bd;
  }
  :global(:root[data-theme="night"]) .table-top {
    background:
      linear-gradient(rgb(30 13 8 / 0.72), rgb(22 9 8 / 0.8)),
      url("/ui/wood-grain.webp") 0 0 / 56rem,
      #1a0d08;
  }
  :global(:root[data-theme="night"]) .sun {
    display: none;
  }
  .dark {
    position: absolute;
    inset: 0 calc(50% - 50vw);
    z-index: 0;
    pointer-events: none;
    mask-image: linear-gradient(transparent, #000 8rem);
    opacity: 0;
    transition: opacity 700ms ease-out 250ms;
    background: radial-gradient(
      56rem 44rem at 68% 14rem,
      rgb(255 150 50 / 0.16),
      rgb(20 8 12 / 0.12) 45%,
      rgb(14 6 12 / 0.38)
    );
  }
  :global(:root[data-theme="night"]) .dark {
    opacity: 1;
  }
  @media (prefers-reduced-motion: reduce) {
    .dark {
      transition: none;
    }
  }
</style>
