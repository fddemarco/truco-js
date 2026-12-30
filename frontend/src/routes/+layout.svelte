<script lang="ts">
  import { onMount } from "svelte";
  import { afterNavigate } from "$app/navigation";
  import { page } from "$app/state";
  import {
    playlistFor,
    quietWhenHidden,
    setPlaylist,
    startMusic,
    syncMusicVolume,
  } from "$lib/audio.svelte";
  import TabBar, { hasTabs } from "$lib/components/TabBar.svelte";
  import Tooltip from "$lib/components/Tooltip.svelte";
  import WelcomeDialog from "$lib/components/WelcomeDialog.svelte";
  import { flags, IN_APP } from "$lib/flags";
  import PurseChip from "$lib/shop/PurseChip.svelte";
  import { openTill } from "$lib/shop/till.svelte";
  import Unlocked from "$lib/achievements/Unlocked.svelte";
  import { inPlayGames, sync } from "$lib/achievements/play";
  import { account, openAccounts } from "$lib/account/account.svelte";
  import SignIn from "$lib/account/SignIn.svelte";
  import { accountsHere } from "$lib/account/token";
  import { installReport } from "$lib/table/debugReport";
  import { installGlobalHandlers, log } from "$lib/log";
  import { APP_LOGO, APP_NAME } from "$lib/app";
  import { i18n, t } from "$lib/i18n.svelte";
  import { GAMES, isPlayPath } from "$lib/games";
  import { profile } from "$lib/profile.svelte";
  import { watchScreen } from "$lib/screen.svelte";
  import { theme, watchTheme } from "$lib/theme.svelte";
  import { off } from "$lib/view";
  import { floorAt } from "$lib/hub/floor";
  import { arcadeGame, gameAt, lookAt, nameTable } from "$lib/look/look.svelte";
  import Paint from "$lib/look/Paint.svelte";
  import { cameFrom } from "$lib/settings/origin.svelte";
  import "../app.css";

  let { children } = $props();

  // The hub (/) and each game's home have their own menu and profile corner.
  const home = $derived(
    page.url.pathname === "/" || GAMES.some((g) => g.href === page.url.pathname),
  );
  // The corner's rules are the rules of the game whose section this is (truco's elsewhere).
  const rulesHref = $derived(
    `${
      GAMES.find((g) => g.href && page.url.pathname.startsWith(`${g.href}/`))?.href ?? "/truco"
    }/rules`,
  );
  // Outside a game's pages (the shop, the settings) the fósforos take the rules' place.
  const purseHere = $derived(flags.shop && !gameAt(page.url.pathname));
  // The bar at the bottom, in the app's main pages.
  const tabs = $derived(flags.shop && hasTabs(page.url.pathname));
  // At the table its own menu has settings and leaving: no corner links that drop the game.
  const atTable = $derived(isPlayPath(page.url.pathname));
  // Where there are accounts everyone signs in first. A session that ends during a game waits for
  // its end, and /dev stays open: it is where a developer turns the accounts off again.
  const signingIn = $derived(
    accountsHere() && !account.token && !atTable && !page.url.pathname.startsWith("/dev"),
  );

  $effect(() => {
    document.documentElement.lang = i18n.locale;
  });

  // The games' look ($lib/look): the page carries it, and the stylesheets there do the rest.
  const look = $derived(lookAt(page.url.pathname));
  const arcade = $derived(arcadeGame(page.url.pathname));
  // By night, and in any look but the classic one at any hour, the inner pages (settings, lessons, rules)
  // take the table's dark palette. The homes have their own night, and a table is always dark.
  const dark = $derived(
    (theme.night || look !== "classic") && !home && !atTable ? "theme-table" : "",
  );
  $effect.pre(() => {
    const root = document.documentElement;
    root.dataset.look = look;
    root.toggleAttribute("data-dressed", look !== "classic" && look !== "arcade");
    root.dataset.floor = look === "classic" ? floorAt(page.url.pathname) : "paper";
  });
  // A table's address doesn't say its game: until its page does, it is the one it came from.
  $effect.pre(() => {
    if (!atTable) nameTable(gameAt(page.url.pathname));
  });
  // The settings offer what the game they are opened from has.
  $effect.pre(() => cameFrom(page.url.pathname, gameAt(page.url.pathname)));

  onMount(() => {
    installGlobalHandlers();
    installReport();
    // Full screen and installing on phones (lib/screen.svelte.ts). Chrome offers its install
    // prompt once, early: listen from the start.
    const unwatchScreen = watchScreen();
    const unwatchTheme = watchTheme();
    log.info("ui.started", { path: page.url.pathname, locale: i18n.locale });
    // Try the music right away; browsers that block sound before a gesture get another try on
    // each one until it plays (pointerdown alone doesn't count everywhere, e.g. on touch).
    const gestures = ["pointerdown", "pointerup", "click", "touchend", "keydown"] as const;
    const stop = () => gestures.forEach((g) => window.removeEventListener(g, start));
    const start = () => startMusic().then((playing) => playing && stop());
    gestures.forEach((g) => window.addEventListener(g, start));
    start();
    // What was bought with money is asked again each time the app opens.
    if (flags.shop && flags.payments) void openTill();
    const closeAccounts = openAccounts();
    // And Google Play is told the achievements it may have missed.
    if (inPlayGames)
      void import("$lib/achievements/award").then((all) => sync(all.levelsReached()));
    let leave = () => {};
    if (IN_APP) {
      const louder = quietWhenHidden();
      const watching = import("$lib/native").then((native) => native.watchBackButton());
      leave = () => {
        louder();
        void watching.then((unwatch) => unwatch());
      };
    }
    return () => {
      leave();
      closeAccounts();
      stop();
      unwatchScreen();
      unwatchTheme();
    };
  });

  // Each part of the app has its own music; the volume follows the settings.
  $effect(() => setPlaylist(playlistFor(page.url.pathname)));
  $effect(syncMusicVolume);

  $effect(() => {
    log.info("ui.navigated", { path: page.url.pathname });
  });

  // The page itself never scrolls (app.css): the content does, inside the shell. A new page
  // starts at its top, as the window would.
  let scroller = $state<HTMLElement>();
  afterNavigate(({ to }) => {
    if (!to?.url.hash) scroller?.scrollTo({ top: 0 });
  });
</script>

<svelte:head><title>{APP_NAME}</title></svelte:head>

{#snippet icon(href: string, label: string, path: string)}
  <a
    {href}
    class="rounded-full bg-white/90 p-2 text-slate-700 shadow ring-1 ring-slate-200 backdrop-blur hover:bg-white hover:text-slate-950"
    aria-label={label}
    title={label}
  >
    <svg
      viewBox="0 0 24 24"
      class="h-5 w-5"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      {@html path}
    </svg>
  </a>
{/snippet}

{#if signingIn}
  <SignIn />
{:else}
  {#if arcade}<Paint game={arcade} />{/if}
  <!-- One window-high grid: the corner bar, then the page, which scrolls inside its row. The bar
     is always there; on the homes (their own menu) and at the table (its own menu) it is off. A
     home takes the bar's row too: left empty, it would cut what scrolls under it in mid-air.
     The tabs, where there are any, are the last row. -->
  <div
    class="grid h-dvh grid-rows-[auto_minmax(0,1fr)_auto] {tabs
      ? '[--tab-bar:4rem] [@media(max-height:480px)]:[--tab-bar:3rem]'
      : ''}"
  >
    <header
      class="col-start-1 row-start-1 flex items-center justify-between gap-2 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2 {dark}"
      {...off(home || atTable)}
    >
      <a href="/" class="shrink-0" aria-label={t("nav.home")}>
        <img
          src={APP_LOGO}
          alt={APP_NAME}
          width="254"
          height="72"
          class="h-9 w-auto rounded-lg bg-[#fffdf8]/90 px-2 py-0.5 shadow"
        />
      </a>
      <nav class="flex gap-2" aria-label={t("nav.menu")}>
        {#if purseHere}
          <PurseChip
            class="bg-white/90 text-slate-700 shadow ring-1 ring-slate-200 backdrop-blur hover:bg-white hover:text-slate-950"
          />
        {:else}
          {@render icon(
            rulesHref,
            t("nav.rules"),
            '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
          )}
        {/if}
        {@render icon(
          "/settings",
          t("nav.settings"),
          '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
        )}
      </nav>
    </header>
    <main
      bind:this={scroller}
      class="relative col-start-1 min-w-0 overflow-x-clip overflow-y-auto overscroll-contain [scrollbar-gutter:stable] {home
        ? 'row-span-2 row-start-1 pt-[max(0.75rem,env(safe-area-inset-top))]'
        : 'row-start-2'} {dark}"
    >
      <div class="mx-auto w-full max-w-6xl px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        {@render children()}
      </div>
    </main>
    {#if tabs}<div class="relative z-30 col-start-1 row-start-3"><TabBar /></div>{/if}
    {#if !profile.name}<WelcomeDialog />{/if}
  </div>
{/if}
{#if flags.achievements}<Unlocked />{/if}
<Tooltip />
