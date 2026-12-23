<script lang="ts">
  import { LOGO } from "$lib/cards";
  import { t } from "$lib/i18n.svelte";
  import { HOME_ENTRIES } from "$lib/menu";
  import { TRUCO } from "$lib/setup/truco.svelte";
  import { theme } from "$lib/theme.svelte";
  import HomeCorner from "./HomeCorner.svelte";
  import Icon from "./Icon.svelte";
  import MenuList from "./MenuList.svelte";
  import MenuRow from "./MenuRow.svelte";
  import PlayButtons from "./PlayButtons.svelte";
  import ScreenButton from "./ScreenButton.svelte";

  // Truco's home (/truco): its two ways to play (PlayButtons), then a short list
  // (learn, reglamento, settings), and the player's own profile in the corner. Everything else is one level down. The banner
  // (static/ui/banner.webp) has fileteado corners and an open paper area on the left, where
  // the menu sits on wide screens.
</script>

<section
  class="hero relative mx-auto max-w-5xl overflow-hidden rounded-2xl px-5 pt-20 pb-8 shadow-xl sm:px-10 lg:flex lg:min-h-[min(36rem,calc(100dvh-6rem))] lg:items-center lg:py-16 lg:pr-0 lg:pl-[14%]"
>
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

  <div class="mx-auto flex max-w-md flex-col lg:mx-0 lg:w-[40%]">
    <div class="flex flex-col items-center text-center">
      <img
        src={LOGO}
        alt="Truco"
        width="232"
        height="72"
        class="h-16 w-auto rounded-lg bg-white/90 px-3 py-1 shadow sm:h-20"
      />
      <p class="mt-3 rounded-lg bg-[#f7efdc] px-3 py-1 font-medium text-amber-950 shadow-sm">
        {t("home.tagline")}
      </p>
    </div>

    <div class="mt-6"><PlayButtons game={TRUCO} /></div>

    <nav
      class="mt-4 {theme.night ? 'theme-table table-panel rounded-xl' : ''}"
      aria-label={t("nav.menu")}
    >
      <MenuList>
        {#each HOME_ENTRIES as entry (entry.id)}
          <MenuRow
            title={t(entry.title)}
            hint={t(entry.hint)}
            icon={entry.icon}
            href={entry.href}
            soon={entry.soon}
          />
        {/each}
      </MenuList>
    </nav>
  </div>
</section>

<style>
  /* Paper colour under the banner, for when the image is missing or still loading. */
  .hero {
    background:
      url("/ui/banner.webp") center / cover,
      #efe4cc;
  }
  /* The same painted board with the lights off. */
  :global(:root[data-theme="night"]) .hero {
    background:
      url("/ui/banner.webp") center / cover,
      #6e4326;
    background-blend-mode: multiply;
  }
</style>
