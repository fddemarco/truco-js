<script lang="ts">
  import { LOGO } from "$lib/cards";
  import { t } from "$lib/i18n.svelte";
  import { HOME_ENTRIES } from "$lib/menu";
  import HomeCorner from "./HomeCorner.svelte";
  import Icon from "./Icon.svelte";
  import MenuList from "./MenuList.svelte";
  import MenuRow from "./MenuRow.svelte";
  import ScreenButton from "./ScreenButton.svelte";

  // Truco's home (/truco): one main action (Jugar), then a short list (learn, reglamento, settings),
  // and the player's own profile in the corner. Everything else is one level down. The banner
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

    <a
      href="/truco/play"
      class="mt-6 flex items-center gap-4 rounded-2xl bg-amber-400 px-6 py-5 text-amber-950 shadow-lg transition hover:-translate-y-0.5 hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
    >
      <span
        class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-950/10"
      >
        <Icon name="play" class="h-6 w-6 translate-x-0.5" />
      </span>
      <span class="text-left">
        <span class="block text-2xl font-black">{t("home.play")}</span>
        <span class="block text-sm font-medium text-amber-950">{t("home.playHint")}</span>
      </span>
    </a>

    <nav class="mt-4" aria-label={t("nav.menu")}>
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
</style>
