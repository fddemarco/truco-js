<script lang="ts">
  import { onMount } from "svelte";
  import { page } from "$app/state";
  import PageHeader from "$lib/components/PageHeader.svelte";
  import { flags } from "$lib/flags";
  import { t } from "$lib/i18n.svelte";
  import { openSheet } from "$lib/setup/sheets";
  import Fosforos from "./Fosforos.svelte";
  import ItemPicture from "./ItemPicture.svelte";
  import { itemOf, ITEMS, KINDS, nameOf } from "./items";
  import ItemSheet from "./ItemSheet.svelte";
  import { PLAYED, WIN } from "./payout";
  import { has, isUsed, purse } from "./purse.svelte";
  import ShareGame from "./ShareGame.svelte";
  import { askPrices, restore, till } from "./till.svelte";
  import StickersShelf from "$lib/stickers/StickersShelf.svelte";

  // The shop: every thing on its shelf, what everyone has from the start among them, so that
  // going back to it is the same tap. What a tap opens says the prices and does the rest.
  const shelves = KINDS.map((kind) => ({ kind, items: ITEMS.filter((i) => i.kind === kind) }));
  const open = $derived(itemOf(page.state.sheet ?? ""));
  let restored = $state<boolean | null>(null);

  onMount(() => {
    if (flags.payments) void askPrices();
  });
</script>

<div class="theme-table mx-auto max-w-3xl">
  <div class="table-panel space-y-7 rounded-2xl p-4 sm:p-6">
    <PageHeader
      title={t("shop.title")}
      intro={t("shop.howTo", { win: WIN, played: PLAYED })}
      back="/"
      backLabel={t("nav.home")}
    >
      {#snippet aside()}
        <p
          class="rounded-full bg-black/35 px-4 py-1.5 text-xl text-amber-200"
          data-testid="balance"
        >
          <Fosforos n={purse.fosforos} />
        </p>
      {/snippet}
    </PageHeader>

    {#if flags.sharing}<ShareGame />{/if}
    {#if flags.stickers}<StickersShelf />{/if}

    {#each shelves as { kind, items } (kind)}
      <section aria-labelledby="shop-{kind}">
        <h2 id="shop-{kind}" class="mb-3 text-lg font-black text-amber-200">{t(`shop.${kind}`)}</h2>
        <ul class="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {#each items as item (item.id)}
            {@const mine = has(item)}
            <li>
              <button
                type="button"
                class="item"
                class:used={isUsed(item)}
                onclick={() => openSheet(item.id)}
              >
                <span class="grid flex-1 place-items-center"><ItemPicture {item} /></span>
                <span class="block leading-tight font-bold text-amber-50">{nameOf(item)}</span>
                <span class="block text-sm text-amber-200">
                  {#if isUsed(item)}{t("shop.used")}{:else if mine}{t("shop.yours")}{:else}<Fosforos
                      n={item.price}
                    />{#if item.product && till.prices[item.product]}<span class="ml-2"
                        >{till.prices[item.product]}</span
                      >{/if}{/if}
                </span>
              </button>
            </li>
          {/each}
        </ul>
      </section>
    {/each}

    {#if flags.payments}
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

{#if open}<ItemSheet item={open} />{/if}

<style>
  .item {
    display: flex;
    width: 100%;
    height: 100%;
    flex-direction: column;
    gap: 0.35rem;
    border-radius: 1rem;
    border: 2px solid rgb(255 236 200 / 0.14);
    padding: 0.75rem;
    background: rgb(0 0 0 / 0.25);
    text-align: center;
    transition: border-color 0.15s;
  }
  .item:hover {
    border-color: rgb(255 236 200 / 0.4);
  }
  .item.used {
    border-color: var(--color-amber-300);
    background: rgb(255 200 80 / 0.1);
  }
</style>
