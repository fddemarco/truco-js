<script lang="ts">
  import { avatarPortrait, CHARACTER_NAMES } from "$lib/avatar/avatar";
  import { LOGO } from "$lib/cards";
  import { t } from "$lib/i18n.svelte";
  import { HOME_ENTRIES } from "$lib/menu";
  import { profile } from "$lib/profile.svelte";
  import Icon from "./Icon.svelte";
  import MenuList from "./MenuList.svelte";
  import MenuRow from "./MenuRow.svelte";

  // The start screen: one main action (Jugar), then a short list (learn, reglamento, settings),
  // and the player's own profile in the corner. Everything else is one level down. The banner
  // (static/ui/banner.webp) has fileteado corners and an open paper area on the left, where
  // the menu sits on wide screens.
</script>

<section
  class="hero relative mx-auto max-w-5xl overflow-hidden rounded-2xl px-5 pt-20 pb-8 shadow-xl sm:px-10 lg:aspect-[16/9] lg:p-0"
>
  <a
    href="/settings/profile"
    class="absolute top-4 right-4 z-10 flex items-center gap-2 rounded-full bg-slate-950/45 py-1 pr-4 pl-1 text-sm font-semibold text-white backdrop-blur hover:bg-slate-950/65"
    aria-label={t("home.profile")}
    title={t("home.profile")}
  >
    <img
      src={avatarPortrait(profile.character)}
      alt={CHARACTER_NAMES[profile.character]}
      class="h-8 w-8 rounded-full bg-black/20 object-cover"
    />
    <span class="max-w-32 truncate">{profile.name || t("home.profile")}</span>
  </a>

  <div
    class="mx-auto flex max-w-md flex-col lg:absolute lg:inset-y-0 lg:left-[14%] lg:w-[40%] lg:justify-center"
  >
    <div class="flex flex-col items-center text-center">
      <img
        src={LOGO}
        alt="Truco"
        width="232"
        height="72"
        class="h-16 w-auto rounded-lg bg-white/90 px-3 py-1 shadow sm:h-20"
      />
      <p class="mt-3 font-medium text-amber-950/80">{t("home.tagline")}</p>
    </div>

    <a
      href="/play"
      class="mt-6 flex items-center gap-4 rounded-2xl bg-amber-400 px-6 py-5 text-amber-950 shadow-lg transition hover:-translate-y-0.5 hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
    >
      <span
        class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-950/10"
      >
        <Icon name="play" class="h-6 w-6 translate-x-0.5" />
      </span>
      <span class="text-left">
        <span class="block text-2xl font-black">{t("home.play")}</span>
        <span class="block text-sm text-amber-900">{t("home.playHint")}</span>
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
