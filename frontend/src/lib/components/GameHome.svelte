<script lang="ts">
  import { GAMES, tileCards, type GameId } from "$lib/games";
  import { t } from "$lib/i18n.svelte";
  import HomeCorner from "./HomeCorner.svelte";
  import Icon from "./Icon.svelte";
  import MenuList from "./MenuList.svelte";
  import MenuRow from "./MenuRow.svelte";
  import ScreenButton from "./ScreenButton.svelte";

  // A game's home (/escoba, /chinchon), the shape of truco's: its cards on the felt, one main
  // action (Jugar), then learning, the rules and the shared settings, one level down each.
  let { game }: { game: GameId } = $props();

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
        {t("hub.players", { min: entry.players[0], max: entry.players[1] })}
      </p>
    </div>
    <a
      href="{base}/play"
      class="flex items-center gap-4 rounded-2xl bg-amber-400 px-6 py-5 text-amber-950 shadow-lg transition hover:-translate-y-0.5 hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
    >
      <span
        class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-950/10"
      >
        <Icon name="play" class="h-6 w-6 translate-x-0.5" />
      </span>
      <span class="text-left">
        <span class="block text-2xl font-black">{t("home.play")}</span>
        <span class="block text-sm font-medium text-amber-950">{t("gameHome.playHint")}</span>
      </span>
    </a>
    <nav aria-label={t("nav.menu")}>
      <MenuList>
        <MenuRow
          title={t("home.learn")}
          hint={t("gameHome.learnHint")}
          icon="learn"
          href="{base}/learn"
        />
        <MenuRow
          title={t("home.rules")}
          hint={t("gameHome.rulesHint")}
          icon="book"
          href="{base}/rules"
        />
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
