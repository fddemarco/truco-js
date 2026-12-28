<script lang="ts">
  import "@fontsource/ranchers/latin-400.css";
  import { APP_NAME } from "$lib/app";
  import { gamesIn, GROUPS, type Game } from "$lib/games";
  import Matchbook from "$lib/hub/Matchbook.svelte";
  import Matchbox from "$lib/hub/Matchbox.svelte";
  import MatchLettering from "$lib/hub/MatchLettering.svelte";
  import { PAINTED } from "$lib/hub/painted";
  import { flags, flagsChanged, IN_APP, DEVELOPER } from "$lib/flags";
  import { playersText, t } from "$lib/i18n.svelte";
  import NocturnaAtHome from "$lib/mascots/NocturnaAtHome.svelte";
  import PetAtHome from "$lib/mascots/PetAtHome.svelte";
  import { profile } from "$lib/profile.svelte";
  import ShopSign from "$lib/shop/ShopSign.svelte";
  import NoticeDialog from "$lib/table/NoticeDialog.svelte";
  import { takeNotice } from "$lib/table/notice";
  import HomeHeader from "./HomeHeader.svelte";
  import Icon from "./Icon.svelte";
  import InstallCard from "./InstallCard.svelte";

  // The app's home (/): a bar's table with a matchbox per game, since truco is scored with
  // matches, and the app's name laid out with them. By day the sun comes through the window; by
  // night the matches of the title are lit and give the table its light. Truco is one of the games, the
  // first: its box is a matchbook, taller than the others. A game still being built shows shut,
  // as coming soon. Each game's own home (/truco...) has its play, learn and rules.

  const groups = GROUPS.map((g) => ({ ...g, games: gamesIn(g.id) })).filter(
    (g) => g.games.length > 0,
  );

  // Why a table sent the player here, if it did. On a first visit the welcome dialog goes first.
  let notice = $state(takeNotice());
</script>

{#snippet entry(game: Game)}
  <div class="picture">
    {#if PAINTED[game.id]?.shape === "book"}<Matchbook {game} />{:else}<Matchbox {game} />{/if}
  </div>
  <div class="caption">
    <!-- The name is lettered on the box: here it is for whoever can't see it. -->
    <h3 class="sr-only">{game.name}</h3>
    <p class="text-[13px] leading-snug sm:text-sm">{t(game.hint)}</p>
    <p class="mt-0.5 text-[13px] font-bold sm:text-sm">
      {game.href ? playersText(game.players) : t("menu.soon")}
    </p>
  </div>
{/snippet}

<div class="hub relative mx-auto max-w-6xl" data-pet-table>
  <div class="dark" aria-hidden="true"></div>

  <HomeHeader />

  <section
    class="relative z-10 grid items-end gap-x-10 gap-y-4 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]"
  >
    <h1>
      <span class="sr-only">{APP_NAME}</span>
      <MatchLettering text={APP_NAME} />
    </h1>
    <div class="flex max-w-md flex-col self-stretch">
      {#if !flags.petsAtHome}<div class="nocturna"><NocturnaAtHome /></div>{/if}
      <p class="ink text-base sm:text-lg">{t(flags.online ? "hub.intro" : "hub.introLocal")}</p>
      {#if flags.petsAtHome || flags.shop}
        <div class="home-row">
          {#if flags.petsAtHome}<div class="pet"><PetAtHome /></div>{/if}
          {#if flags.shop}<ShopSign />{/if}
        </div>
      {/if}
    </div>
  </section>

  <div class="relative z-10 mt-6 empty:hidden"><InstallCard /></div>

  {#each groups as group (group.id)}
    <section class="mt-9" aria-labelledby="hub-{group.id}">
      <!-- Under the pet, when it looks over a box's edge. -->
      <h2 id="hub-{group.id}" class="ink relative z-1 mb-3 text-3xl">{t(group.title)}</h2>
      <ul
        class="grid grid-cols-2 gap-x-4 gap-y-6 sm:gap-x-7 sm:gap-y-8 md:grid-cols-3 lg:grid-cols-4"
      >
        {#each group.games as game (game.id)}
          <li>
            {#if game.href}
              <a href={game.href} class="box">{@render entry(game)}</a>
            {:else}
              <div class="box" aria-disabled="true">{@render entry(game)}</div>
            {/if}
          </li>
        {/each}
      </ul>
    </section>
  {/each}

  <nav class="relative z-10 mt-10 flex justify-center gap-2 pb-4" aria-label={t("nav.menu")}>
    <a
      href="/settings"
      class="inline-flex min-h-11 items-center gap-2 rounded-full bg-slate-950/45 px-5 font-semibold text-white backdrop-blur hover:bg-slate-950/65"
      ><Icon name="gear" class="h-5 w-5" />{t("home.settings")}</a
    >
    {#if flags.stickers}
      <a
        href="/stickers"
        class="inline-flex min-h-11 items-center gap-2 rounded-full bg-slate-950/45 px-5 font-semibold text-white backdrop-blur hover:bg-slate-950/65"
        >{t("stickers.title")}</a
      >
    {/if}
    {#if DEVELOPER && (IN_APP || flagsChanged)}
      <a
        href="/dev"
        class="inline-flex min-h-11 items-center rounded-full bg-slate-950/45 px-5 font-semibold text-white backdrop-blur hover:bg-slate-950/65"
        >Dev</a
      >
    {/if}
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
  /* By night, in the middle of the room between the corner's buttons and the words. */
  .nocturna {
    flex: 1;
    display: grid;
    place-items: center;
  }
  /* Who lives here, and the shop beside them. */
  .home-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    margin-top: 0.5rem;
  }
  .pet {
    width: min(13rem, 56%);
  }
  h2 {
    font-family: "Ranchers", "Arial Black", sans-serif;
    line-height: 1;
  }

  /* Every picture of a row stands on the same line, with the captions under it: truco's
     matchbook is taller than a box. */
  li {
    display: grid;
    grid-row: span 2;
    grid-template-rows: subgrid;
    row-gap: 0;
  }
  .picture {
    align-self: end;
  }
  .picture:has(:global(.book)) {
    width: 80%;
  }

  /* Over the night's dark: every box is as bright as the first, wherever it is on the table. */
  .box {
    position: relative;
    z-index: 1;
    display: grid;
    grid-row: span 2;
    grid-template-rows: subgrid;
    border-radius: 4px;
    outline-offset: 6px;
  }
  .box:focus-visible {
    outline: 3px solid var(--ink);
  }
  /* Coming soon: shut, and out of the lamp's light. Its words stay readable. */
  .box[aria-disabled="true"] .picture {
    opacity: 0.5;
    filter: saturate(0.45);
  }
  .box[aria-disabled="true"] .caption {
    opacity: 0.8;
  }
  .caption {
    padding: 0.7rem 8% 0 0.1rem;
  }
  /* Put down by hand, not by a grid. */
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
  .dark {
    position: absolute;
    inset: 0 calc(50% - 50vw);
    z-index: 0;
    pointer-events: none;
    mask-image: linear-gradient(transparent, #000 8rem);
    opacity: 0;
    transition: opacity 700ms ease-out 250ms;
    background: radial-gradient(
      56rem 44rem at 32% 9rem,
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
