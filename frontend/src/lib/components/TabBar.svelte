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
  import "@fontsource/ranchers/latin-400.css";
  import { page } from "$app/state";
  import { avatarPortrait } from "$lib/avatar/avatar";
  import { t } from "$lib/i18n.svelte";
  import { profile } from "$lib/profile.svelte";
  import Icon from "./Icon.svelte";

  // The bar at the bottom of the app's main pages, under the thumb and always in sight: the shop,
  // the games and the player. The layout shows it where there is a shop; without one, the way to
  // the profile is in the homes' corner (HomeCorner).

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
  <a {href} class="tab" class:here={at === id} aria-current={at === id ? "true" : undefined}>
    {#if id === "you"}
      <img src={avatarPortrait(profile.character)} alt="" class="portrait" />
    {:else}
      <Icon name={id === "shop" ? "shop" : "cards"} class="h-6 w-6" />
    {/if}
    <span>{t(`tabs.${id}`)}</span>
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
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.1rem;
    border-radius: 0.5rem;
    color: #fff3d2;
    font-family: "Ranchers", "Arial Black", sans-serif;
    font-size: 1.05rem;
    line-height: 1.15;
    letter-spacing: 0.01em;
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
  .portrait {
    width: 1.625rem;
    height: 1.625rem;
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
      flex-direction: row;
      gap: 0.5rem;
    }
  }
</style>
