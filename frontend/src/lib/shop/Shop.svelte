<script lang="ts">
  import { onMount } from "svelte";
  import { page } from "$app/state";
  import PageHeader from "$lib/components/PageHeader.svelte";
  import { flags } from "$lib/flags";
  import Icon from "$lib/components/Icon.svelte";
  import { t, type MessageKey } from "$lib/i18n.svelte";
  import { closeSheets, openSheet } from "$lib/setup/sheets";
  import FullGame from "./FullGame.svelte";
  import ItemPicture from "./ItemPicture.svelte";
  import { itemOf, nameOf, SHELVES, type Item, type Shelf } from "./items";
  import ItemSheet from "./ItemSheet.svelte";
  import { accountsHere } from "$lib/account/token";
  import { has, isUsed, lacksPet, use, usedPet } from "./purse.svelte";
  import ShareGame from "./ShareGame.svelte";
  import { offeredFor } from "./short";
  import ShopTile from "./ShopTile.svelte";
  import { askPrices, products, restore } from "./till.svelte";
  import StickersShelf from "$lib/stickers/StickersShelf.svelte";

  // The shop: every thing on its shelf, what everyone has from the start among them, so that
  // going back to it is the same tap. A tap puts on what the player has; what they don't have
  // opens large, with its price, and is put on as it is bought. What they are short of matchsticks
  // for opens the offer of Ignitro full instead (short.ts).
  const open = $derived(itemOf(page.state.sheet ?? ""));
  const TITLES: Record<string, MessageKey> = {
    back: "shop.back",
    "pet-night": "shop.petsByNight",
    "pet-day": "shop.petsByDay",
  };
  const title = ({ id, of }: Shelf) =>
    of ? t("shop.coatsOf", { name: nameOf(of) }) : t(TITLES[id]);
  /** A pet's own fur is nothing to choose for whoever hasn't got the pet, nor is what only money
   * brings where nothing is sold for it. */
  const shown = ({ items }: Shelf) =>
    items.filter((item) =>
      item.price === 0 ? !lacksPet(item) : item.price !== null || flags.payments || has(item),
    );
  function tap(item: Item) {
    if (has(item)) use(item);
    else if (item.price === null || !offeredFor(item.price)) openSheet(item.id);
  }
  // Bought, with matchsticks or with money: back to the shelf, to see it on.
  $effect(() => {
    if (open && has(open)) closeSheets();
  });
  let restored = $state<boolean | null>(null);

  onMount(() => {
    if (flags.payments) void askPrices();
  });
</script>

<div class="theme-table mx-auto max-w-3xl">
  <div class="table-panel space-y-7 rounded-2xl p-4 sm:p-6">
    <PageHeader title={t("shop.title")} intro={t("shop.howTo")} />

    {#if flags.payments}<FullGame />{/if}
    <!-- An account isn't paid for sharing: the server can't know that anyone did. -->
    {#if flags.sharing && !accountsHere()}<ShareGame />{/if}
    {#if flags.stickers}<StickersShelf />{/if}

    {#each SHELVES as shelf (shelf.id)}
      <section aria-labelledby="shop-{shelf.id}">
        <h2
          id="shop-{shelf.id}"
          class="mb-3 flex items-center gap-2 text-lg font-black text-amber-200"
        >
          {#if shelf.id === "pet-night"}<Icon name="moon" class="h-5 w-5" />
          {:else if shelf.id === "pet-day"}<Icon name="sun" class="h-5 w-5" />{/if}{title(shelf)}
        </h2>
        {#if shelf.id === "pet-day" && usedPet(false) === usedPet(true)}
          <p class="-mt-2 mb-3 text-sm text-amber-100">{t("shop.noPetByDay")}</p>
        {/if}
        <ul class="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {#each shown(shelf) as item (item.id)}
            <li>
              <ShopTile
                name={nameOf(item)}
                used={isUsed(item)}
                price={has(item) ? undefined : item.price}
                onclick={() => tap(item)}><ItemPicture {item} /></ShopTile
              >
            </li>
          {/each}
        </ul>
      </section>
    {/each}

    {#if flags.payments && products().length}
      <div class="text-center">
        <button type="button" class="btn" onclick={async () => (restored = await restore())}
          >{t("shop.restore")}</button
        >
        <p class="mt-2 min-h-5 text-sm text-amber-100" role="status">
          {#if restored !== null}{t(restored ? "shop.restored" : "shop.restoreFailed")}{/if}
        </p>
      </div>
    {/if}
  </div>
</div>

{#if open && !has(open)}<ItemSheet item={open} />{/if}
