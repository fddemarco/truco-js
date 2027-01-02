<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { giftWaits } from "./album.svelte";
  import Gift from "./Gift.svelte";

  // The way from the shop to the stickers: one of each kind, and what they cost, which is nothing.
  const shown = ["fire/fire", "signals/shark-02", "signals/maniac-06"];
</script>

<a href="/stickers" class="shelf">
  <span class="flex shrink-0" aria-hidden="true">
    {#each shown as one, i (one)}
      <img
        src="/stickers/{one}.webp"
        alt=""
        class="-mr-3 h-20 w-20 sm:h-24 sm:w-24"
        class:max-sm:hidden={i === 2}
      />
    {/each}
  </span>
  <span class="min-w-0 pl-4">
    <span class="block text-lg leading-tight font-black text-amber-50">{t("stickers.shelf")}</span>
    <span class="mt-1 flex flex-wrap items-center gap-2 text-sm text-amber-200"
      >{t("stickers.free")}{#if giftWaits()}<Gift />{/if}</span
    >
  </span>
</a>

<style>
  .shelf {
    display: flex;
    align-items: center;
    border-radius: 1rem;
    border: 2px solid rgb(255 236 200 / 0.14);
    padding: 0.5rem 0.75rem;
    background: rgb(0 0 0 / 0.25);
    transition: border-color 0.15s;
  }
  .shelf:hover {
    border-color: rgb(255 236 200 / 0.4);
  }
</style>
