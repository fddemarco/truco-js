<script lang="ts">
  import AccountTrouble from "$lib/account/AccountTrouble.svelte";
  import { flags } from "$lib/flags";
  import { t } from "$lib/i18n.svelte";
  import Fosforos from "$lib/shop/Fosforos.svelte";
  import { purse } from "$lib/shop/purse.svelte";
  import { timeText } from "$lib/timeText";
  import { skipPrice, skipWait } from "./story.svelte";
  import type { TierId } from "./tiers";

  // The trip to the next rival, or the rest before a league: how long is left, and what it costs
  // to be there now.
  let { id, left, place }: { id: TierId; left: number; place: string | null } = $props();

  const price = $derived(skipPrice(id, left));
  const enough = $derived(purse.fosforos >= price);
</script>

<div class="wait" data-testid="story-wait">
  <p class="flex flex-wrap items-baseline justify-center gap-x-2 text-amber-100">
    {place ? t("truco.story.travelling", { place }) : t("truco.story.resting")}
    <span class="text-3xl font-black text-amber-200 tabular-nums" role="timer"
      >{timeText(Math.ceil(left / 1000) * 1000)}</span
    >
  </p>
  <button
    type="button"
    class="btn btn-primary w-full justify-center gap-3 py-3 text-lg"
    disabled={!enough}
    onclick={() => skipWait(id)}
    >{t(place ? "truco.story.arrive" : "truco.story.startNow")}<span class="price"
      ><Fosforos n={price} /></span
    ></button
  >
  <AccountTrouble />
  <p class="flex items-center justify-center gap-1.5 text-sm text-amber-100/85">
    {t(enough ? "truco.story.purse" : "truco.story.purseShort")}<Fosforos n={purse.fosforos} />
  </p>
  {#if flags.payments}
    <a href="/shop" class="text-center text-sm font-semibold text-amber-200 underline"
      >{t("truco.story.noWaits")}</a
    >
  {/if}
</div>

<style>
  .wait {
    display: grid;
    gap: 0.5rem;
    max-width: 24rem;
    margin-inline: auto;
    border: 1px solid rgb(255 236 200 / 0.18);
    border-radius: 1rem;
    padding: 1rem;
    background: rgb(0 0 0 / 0.25);
  }
  /* The match is drawn for dark wood: on the button it takes some of it along. */
  .price {
    border-radius: 0.6rem;
    padding: 0.1rem 0.6rem;
    background: rgb(28 14 5 / 0.85);
    color: var(--color-amber-200);
  }
</style>
