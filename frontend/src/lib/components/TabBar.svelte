<script lang="ts" module>
  import { GAMES } from "$lib/games";

  /**
   * Where the bar is: the homes, the shop, the stickers, the settings and the profile. Not where the player is
   * in the middle of something: setting up a table, a lesson, the story, a game.
   */
  export const hasTabs = (path: string): boolean =>
    path === "/" ||
    GAMES.some((g) => g.href === path) ||
    /^\/(shop|stickers|settings|profile)(\/|$)/.test(path);
</script>

<script lang="ts">
  import { page } from "$app/state";
  import { avatarPortrait } from "$lib/avatar/avatar";
  import { t } from "$lib/i18n.svelte";
  import { profile } from "$lib/profile.svelte";
  import Icon from "./Icon.svelte";

  // The bar at the bottom of the app's main pages, under the thumb and always in sight: the shop,
  // the games and the player. The layout shows it where there is a shop; without one, the way to
  // the profile is in the homes' corner (HomeCorner). Icons alone: the names are for who can't see
  // them. The shop is the golden one.

  const path = $derived(page.url.pathname);
  const at = $derived(
    /^\/(shop|stickers)(\/|$)/.test(path)
      ? "shop"
      : path === "/profile"
        ? "you"
        : path.startsWith("/settings")
          ? null
          : "games",
  );
</script>

{#snippet tab(id: "shop" | "games" | "you", href: string)}
  <a
    {href}
    class="tab"
    class:shop={id === "shop"}
    class:here={at === id}
    aria-label={t(`tabs.${id}`)}
    title={t(`tabs.${id}`)}
    aria-current={at === id ? "true" : undefined}
  >
    {#if id === "you"}
      <img src={avatarPortrait(profile.character)} alt="" class="portrait" />
    {:else}
      <Icon name={id === "shop" ? "shop" : "cards"} class="h-8 w-8" />
    {/if}
  </a>
{/snippet}

<nav class="tabs" aria-label={t("tabs.label")}>
  {@render tab("shop", "/shop")}
  {@render tab("games", "/")}
  {@render tab("you", "/profile")}
</nav>

<style>
  /* The same ink and yellow as truco's signs ($lib/hub/PlaySign), and solid: what scrolls goes
     behind it. */
  .tabs {
    display: flex;
    justify-content: center;
    border-top: 2px solid #1d1512;
    padding: 0 0.5rem env(safe-area-inset-bottom);
    background: #14252c;
    box-shadow: 0 -0.25rem 0.75rem rgb(30 12 2 / 0.35);
  }
  .tab {
    display: flex;
    flex: 1;
    max-width: 10rem;
    height: 3.75rem;
    align-items: center;
    justify-content: center;
    border-radius: 0.5rem;
    color: #fff3d2;
  }
  .tab:hover {
    background: rgb(255 243 210 / 0.08);
  }
  .tab.here {
    color: #ffc52e;
    box-shadow: inset 0 3px #ffc52e;
    border-top-left-radius: 0;
    border-top-right-radius: 0;
  }
  .tab:focus-visible {
    outline: 3px solid #ffc52e;
    outline-offset: -4px;
  }
  .tab.shop {
    background: linear-gradient(#ffdc73, #ffc52e 45%, #e79a1c);
    color: #000;
  }
  .tab.shop:hover {
    background: linear-gradient(#ffe59a, #ffd257 45%, #f0a818);
  }
  /* Yellow on gold isn't seen, nor black against the bar's edge: here the mark is under the icon. */
  .tab.shop.here {
    position: relative;
    box-shadow: none;
  }
  .tab.shop.here::after {
    position: absolute;
    bottom: 0.3rem;
    width: 2rem;
    height: 3px;
    border-radius: 999px;
    background: #000;
    content: "";
  }
  .tab.shop:focus-visible {
    outline-color: #000;
  }
  .portrait {
    width: 2.125rem;
    height: 2.125rem;
    border-radius: 999px;
    background: rgb(255 243 210 / 0.18);
    object-fit: cover;
  }
  .here .portrait {
    box-shadow: 0 0 0 2px #ffc52e;
  }
  /* A phone on its side has no height to spare. */
  @media (max-height: 480px) {
    .tab {
      height: 2.75rem;
    }
  }
</style>
