<script lang="ts">
  import { LOGO } from "$lib/cards";
  import { gamesIn, GROUPS, tileCards, type GameEntry } from "$lib/games";
  import { t } from "$lib/i18n.svelte";
  import HomeCorner from "./HomeCorner.svelte";
  import Icon from "./Icon.svelte";
  import InstallCard from "./InstallCard.svelte";
  import ScreenButton from "./ScreenButton.svelte";
  import { takeNotice } from "$lib/table/notice";

  // The app's home (/): a tile per game, grouped by kind, with the player's profile and the
  // shared settings in the corner. A game still being built shows as coming soon. Each game's
  // own home (/truco...) has its play, learn and rules.

  // Why a table sent the player here, if it did (a game whose seats didn't fill in time).
  let notice = $state(takeNotice());

  /** A fanned hand: each card turned a little more, centred on the middle one. */
  function fan(i: number, n: number): string {
    const mid = (n - 1) / 2;
    return `transform: translateX(${(i - mid) * 34}%) rotate(${(i - mid) * 9}deg)`;
  }
</script>

{#snippet tile(game: GameEntry)}
  {@const cards = tileCards(game)}
  <div class="flex h-full flex-col">
    <div
      class="felt relative flex h-28 items-end justify-center overflow-hidden rounded-t-2xl sm:h-36"
    >
      {#each cards as src, i (src)}
        <img
          {src}
          alt=""
          class="card absolute -bottom-4 h-20 w-auto rounded-md shadow-lg sm:-bottom-5 sm:h-28"
          style={fan(i, cards.length)}
          loading="lazy"
        />
      {/each}
      {#if !game.href}
        <span
          class="absolute top-2 right-2 rounded-full bg-black/45 px-2 py-0.5 text-[11px] font-semibold text-amber-50 backdrop-blur"
          >{t("menu.soon")}</span
        >
      {/if}
    </div>
    <div class="flex flex-1 flex-col gap-1 p-3 sm:p-4">
      <div class="flex items-center justify-between gap-2">
        <h3 class="text-lg leading-tight font-black text-amber-950 sm:text-xl">{game.name}</h3>
        {#if game.href}
          <Icon
            name="chevronRight"
            class="h-5 w-5 shrink-0 text-amber-900/80 transition group-hover:translate-x-0.5 group-hover:text-amber-900"
          />
        {/if}
      </div>
      <p class="text-xs text-amber-950 sm:text-sm">{t(game.hint)}</p>
      <p class="mt-auto pt-2 text-[11px] font-semibold tracking-wide text-amber-900 uppercase">
        {t("hub.players", { min: game.players[0], max: game.players[1] })}
      </p>
    </div>
  </div>
{/snippet}

<div class="mx-auto max-w-5xl space-y-6">
  <section
    class="hero relative overflow-hidden rounded-2xl px-4 pt-16 pb-6 shadow-xl sm:px-10 sm:py-12"
  >
    <ScreenButton
      class="absolute top-4 left-4 z-10 rounded-full bg-slate-950/45 p-2.5 text-white backdrop-blur hover:bg-slate-950/65"
    />
    <HomeCorner />
    <div
      class="paper mx-auto flex max-w-lg flex-col items-center rounded-2xl px-6 py-5 text-center shadow-lg"
    >
      <img src={LOGO} alt="Truco" width="232" height="72" class="h-12 w-auto sm:h-14" />
      <h1 class="mt-3 text-2xl font-black text-amber-950 sm:text-4xl">{t("hub.title")}</h1>
      <p class="mt-2 max-w-md font-medium text-amber-950">{t("hub.intro")}</p>
    </div>
  </section>

  {#if notice}
    <p
      class="flex items-center justify-between gap-3 rounded-xl bg-amber-100 px-4 py-3 text-sm font-medium text-amber-950 shadow ring-1 ring-amber-900/15"
      role="status"
    >
      {t("game.lobbyExpired")}
      <button
        class="shrink-0 rounded-full px-3 py-1 font-semibold hover:bg-amber-200"
        onclick={() => (notice = null)}>{t("help.close")}</button
      >
    </p>
  {/if}

  <InstallCard />

  {#each GROUPS as group (group.id)}
    <section aria-labelledby="hub-{group.id}">
      <h2 id="hub-{group.id}" class="mb-3 px-1 text-lg font-black text-slate-950">
        {t(group.title)}
      </h2>
      <ul class="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {#each gamesIn(group.id) as game (game.id)}
          <li>
            {#if game.href}
              <a
                href={game.href}
                class="group paper block h-full overflow-hidden rounded-2xl shadow-lg ring-1 ring-amber-900/10 transition hover:-translate-y-0.5 hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
                >{@render tile(game)}</a
              >
            {:else}
              <div
                class="paper soon h-full overflow-hidden rounded-2xl shadow ring-1 ring-amber-900/10"
                aria-disabled="true"
              >
                {@render tile(game)}
              </div>
            {/if}
          </li>
        {/each}
      </ul>
    </section>
  {/each}

  <nav class="flex justify-center pb-4" aria-label={t("nav.menu")}>
    <a
      href="/settings"
      class="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 font-semibold text-slate-700 shadow ring-1 ring-slate-200 hover:bg-slate-50"
      ><Icon name="gear" class="h-5 w-5" />{t("home.settings")}</a
    >
  </nav>
</div>

<style>
  .hero {
    background:
      url("/ui/banner.webp") center / cover,
      #efe4cc;
  }
  .paper {
    background: #f7efdc;
  }
  .felt {
    background:
      radial-gradient(ellipse at 50% 120%, rgb(255 255 255 / 0.12), transparent 60%), #1f5a3a;
  }
  .card {
    transform-origin: 50% 120%;
  }
  .soon .felt img {
    filter: saturate(0.35) brightness(0.85);
  }
</style>
