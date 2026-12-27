<script lang="ts">
  import type { Snippet } from "svelte";
  import { ACHIEVEMENTS } from "$lib/achievements/award";
  import { flags } from "$lib/flags";
  import { GAMES, tileCards } from "$lib/games";
  import { playersText, t } from "$lib/i18n.svelte";
  import { setupOf } from "$lib/setup/games";
  import HomeCorner from "./HomeCorner.svelte";
  import Icon from "./Icon.svelte";
  import MenuList from "./MenuList.svelte";
  import MenuRow from "./MenuRow.svelte";
  import PlayButtons from "./PlayButtons.svelte";
  import ScreenButton from "./ScreenButton.svelte";

  // A game's home (/escoba, /chinchon), the shape of truco's: its cards on the felt, the two
  // ways to play, then learning, the rules and the shared settings, one level down each.
  // A one-player game has no room or bots: it brings its own ways to play.
  let { game, play }: { game: string; play?: Snippet } = $props();

  const entry = $derived(GAMES.find((g) => g.id === game)!);
  const base = $derived(entry.href ?? `/${game}`);
  const cards = $derived(tileCards(entry));
  const fan = (i: number, n: number) =>
    `transform: translateX(${(i - (n - 1) / 2) * 38}%) rotate(${(i - (n - 1) / 2) * 9}deg)`;
</script>

<section class="relative mx-auto max-w-xl overflow-hidden rounded-2xl shadow-xl">
  <div class="felt-inset relative flex h-44 items-end justify-center overflow-hidden sm:h-52">
    <div class="absolute top-4 left-4 z-10 flex gap-2">
      <a
        href="/"
        class="flex min-h-10 items-center gap-1 rounded-full bg-slate-950/45 py-1 pr-4 pl-2 text-sm font-semibold text-white backdrop-blur hover:bg-slate-950/65"
        ><Icon name="chevronLeft" class="h-4 w-4" />{t("hub.back")}</a
      >
      <ScreenButton
        class="rounded-full bg-slate-950/45 p-2.5 text-white backdrop-blur hover:bg-slate-950/65"
      />
    </div>
    <HomeCorner compact />
    {#each cards as src, i (src)}
      <img
        {src}
        alt=""
        class="absolute -bottom-6 h-32 w-auto rounded-md shadow-lg sm:h-36"
        style={fan(i, cards.length)}
      />
    {/each}
  </div>
  <div class="theme-table table-panel space-y-4 p-5">
    <div class="text-center">
      <h1 class="text-3xl font-black text-amber-100">{entry.name}</h1>
      <p class="mt-1 text-sm text-amber-100/80">{t(entry.hint)}</p>
      <p class="mt-1 text-xs font-semibold tracking-wide text-amber-200/70 uppercase">
        {playersText(entry.players)}
      </p>
    </div>
    {#if play}{@render play()}{:else}<PlayButtons game={setupOf(game)} />{/if}
    <nav aria-label={t("nav.menu")}>
      <MenuList>
        {#if game === "truco" && flags.story}
          <MenuRow
            title={t("truco.story.title")}
            hint={t("truco.story.hint")}
            icon="flag"
            href="{base}/story"
          />
        {/if}
        {#if entry.lessons !== false}
          <MenuRow
            title={t("home.learn")}
            hint={t("gameHome.learnHint")}
            icon="learn"
            href="{base}/learn"
          />
        {/if}
        <MenuRow
          title={t("home.rules")}
          hint={t("gameHome.rulesHint")}
          icon="book"
          href="{base}/rules"
        />
        {#if flags.achievements && ACHIEVEMENTS[game]}
          <MenuRow
            title={t("achievements.title")}
            hint={t("achievements.homeHint")}
            icon="trophy"
            href="{base}/achievements"
          />
        {/if}
        <MenuRow
          title={t("home.settings")}
          hint={t("home.settingsHint")}
          icon="gear"
          href="/settings"
        />
      </MenuList>
    </nav>
  </div>
</section>
