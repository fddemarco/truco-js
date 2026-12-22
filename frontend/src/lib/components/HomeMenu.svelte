<script lang="ts">
  import { goto } from "$app/navigation";
  import { LOGO } from "$lib/cards";
  import { t } from "$lib/i18n.svelte";
  import type { IconName } from "$lib/icons";
  import { HOME_ENTRIES } from "$lib/menu";
  import { createRoom } from "$lib/room/room.svelte";
  import HomeCorner from "./HomeCorner.svelte";
  import Icon from "./Icon.svelte";
  import MenuList from "./MenuList.svelte";
  import MenuRow from "./MenuRow.svelte";
  import ScreenButton from "./ScreenButton.svelte";

  // Truco's home (/truco): its two ways to play (a room for an online game, or on this device), then a short list (learn, reglamento, settings),
  // and the player's own profile in the corner. Everything else is one level down. The banner
  // (static/ui/banner.webp) has fileteado corners and an open paper area on the left, where
  // the menu sits on wide screens.

  let busy = $state(false);
  let error = $state<string | null>(null);
  /** One tap: the room is set as the last table, and changed inside. */
  async function create() {
    busy = true;
    error = null;
    const room = await createRoom();
    if ("error" in room) {
      error = room.error;
      busy = false;
    } else await goto(`/play/${room.id}`);
  }
  const big = (main: boolean) =>
    `flex w-full items-center gap-4 rounded-2xl px-6 py-4 shadow-lg transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 disabled:opacity-60 ${
      main
        ? "bg-amber-400 text-amber-950 hover:bg-amber-300"
        : "bg-[#5e3a1c] text-amber-50 hover:bg-[#6f4623]"
    }`;
</script>

{#snippet label(icon: IconName, title: string, hint: string, main: boolean)}
  <span
    class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full {main
      ? 'bg-amber-950/10'
      : 'bg-white/10'}"
  >
    <Icon name={icon} class="h-6 w-6" />
  </span>
  <span class="text-left">
    <span class="block text-2xl font-black">{title}</span>
    <span class="block text-sm font-medium">{hint}</span>
  </span>
{/snippet}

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

    <div class="mt-6 space-y-3">
      <button type="button" class={big(true)} disabled={busy} onclick={create}>
        {@render label("users", t("home.create"), t("home.onlineHint"), true)}
      </button>
      {#if error}<p class="rounded-lg bg-white/90 px-3 py-1 text-red-700" role="alert">
          {error}
        </p>{/if}
      <a href="/truco/local" class={big(false)}>
        {@render label("bot", t("setup.local"), t("home.localHint"), false)}
      </a>
    </div>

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
