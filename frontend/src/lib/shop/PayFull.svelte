<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import type { Item } from "./items";
  import { FULL } from "./products";
  import { askPrices, pay, till } from "./till.svelte";

  /** The button that buys Ignitro completo, at Google Play's price, and how it went. */
  let { wanted }: { wanted?: Item } = $props();

  const price = $derived(till.prices[FULL]);
  let failed = $state(false);

  async function payIt() {
    failed = false;
    failed = (await pay(FULL, wanted)) === "failed";
  }
</script>

{#if till.pending.includes(FULL)}
  <p class="text-center text-sm text-amber-100" role="status">{t("shop.pending")}</p>
{:else if price}
  <button
    type="button"
    class="btn btn-primary min-h-12 w-full justify-center text-base"
    disabled={till.busy}
    onclick={payIt}>{t("shop.pay", { price })}</button
  >
{:else}
  <!-- Google Play couldn't say its price: without a connection nobody can pay either. -->
  <button
    type="button"
    class="btn min-h-12 w-full justify-center text-base"
    onclick={() => void askPrices()}>{t("shop.full.retry")}</button
  >
  <p class="text-center text-sm text-amber-100">{t("shop.full.offline")}</p>
{/if}
{#if failed}
  <p class="text-center text-sm text-red-300" role="alert">{t("shop.payFailed")}</p>
{/if}
