<script lang="ts">
  import { flags } from "$lib/flags";
  import { t } from "$lib/i18n.svelte";
  import Sheet from "$lib/setup/Sheet.svelte";
  import { closeSheets } from "$lib/setup/sheets";
  import Fosforos from "./Fosforos.svelte";
  import ItemPicture from "./ItemPicture.svelte";
  import { nameOf, type Item } from "./items";
  import { buy, has, isUsed, purse, use } from "./purse.svelte";
  import { pay, till } from "./till.svelte";

  /** One item of the shop, large, with the ways to have it. What is bought is used right away. */
  let { item }: { item: Item } = $props();

  const mine = $derived(has(item));
  const missing = $derived(item.price - purse.fosforos);
  const pending = $derived(!!item.product && till.pending.includes(item.product));
  const price = $derived(flags.payments && item.product ? till.prices[item.product] : undefined);
  let failed = $state(false);

  async function payIt() {
    failed = false;
    failed = (await pay(item)) === "failed";
  }
</script>

<Sheet title={nameOf(item)} onClose={closeSheets}>
  <div class="mx-auto my-2 max-w-72"><ItemPicture {item} /></div>
  {#snippet footer()}
    <div class="grid gap-2 pb-[env(safe-area-inset-bottom)]">
      {#if mine}
        <button
          type="button"
          class="btn btn-primary min-h-12 justify-center text-base"
          disabled={isUsed(item)}
          onclick={() => use(item)}>{t(isUsed(item) ? "shop.used" : "shop.use")}</button
        >
      {:else}
        <button
          type="button"
          class="btn btn-primary min-h-12 justify-center text-base"
          disabled={missing > 0}
          onclick={() => buy(item)}>{t("shop.buy", { n: item.price })}</button
        >
        {#if missing > 0}
          <p class="text-center text-sm text-amber-100">{t("shop.short", { n: missing })}</p>
        {/if}
        {#if pending}
          <p class="text-center text-sm text-amber-100" role="status">{t("shop.pending")}</p>
        {:else if price}
          <button
            type="button"
            class="btn min-h-12 justify-center text-base"
            disabled={till.busy}
            onclick={payIt}>{t("shop.pay", { price })}</button
          >
        {/if}
        {#if failed}
          <p class="text-center text-sm text-red-300" role="alert">{t("shop.payFailed")}</p>
        {/if}
        <p class="flex justify-center text-amber-200"><Fosforos n={purse.fosforos} /></p>
      {/if}
    </div>
  {/snippet}
</Sheet>
