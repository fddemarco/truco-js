<script lang="ts">
  import AccountTrouble from "$lib/account/AccountTrouble.svelte";
  import Icon from "$lib/components/Icon.svelte";
  import { flags } from "$lib/flags";
  import { t } from "$lib/i18n.svelte";
  import Fosforos from "$lib/shop/Fosforos.svelte";
  import { purse } from "$lib/shop/purse.svelte";
  import { timeText } from "$lib/timeText";
  import { skipPrice, skipWait, story } from "./story.svelte";
  import type { TierId } from "./tiers";

  // The trip to the next rival, or the rest before a league, as games show a wait: what it is for,
  // the clock and a bar that fills, over the button that ends it now, which carries its price.
  let { id, left, place }: { id: TierId; left: number; place: string | null } = $props();

  const price = $derived(skipPrice(id, left));
  const missing = $derived(Math.max(0, price - purse.fosforos));
  const whole = $derived((story().waits[id]?.minutes ?? 0) * 60_000);
  const done = $derived(whole ? 1 - left / whole : 1);
</script>

<div class="wait" data-testid="story-wait">
  <div class="head">
    <p class="what">
      <span class="small">{t(place ? "truco.story.travelling" : `truco.story.${id}`)}</span>
      <span class="place">{place ?? t("truco.story.resting")}</span>
    </p>
    <p class="clock">
      <Icon name="clock" class="h-5 w-5 shrink-0" />
      <span role="timer">{timeText(Math.ceil(left / 1000) * 1000)}</span>
    </p>
  </div>
  <div class="bar" aria-hidden="true"><span style:transform="scaleX({done})"></span></div>
  <button type="button" class="skip" disabled={missing > 0} onclick={() => skipWait(id)}>
    <span class="name">{t(place ? "truco.story.arrive" : "truco.story.startNow")}</span>
    <span class="price"><Fosforos n={price} /></span>
  </button>
  <AccountTrouble />
  <div class="foot">
    <p class:short={missing > 0}>
      {t(missing ? "truco.story.missing" : "truco.story.purse")}
      <Fosforos n={missing || purse.fosforos} />
    </p>
    {#if flags.payments}<a href="/shop">{t("truco.story.noWaits")}</a>{/if}
  </div>
</div>

<style>
  .wait {
    display: grid;
    gap: 0.8rem;
    max-width: 26rem;
    margin-inline: auto;
    border: 2px solid rgb(255 236 200 / 0.16);
    border-radius: 1.1rem;
    padding: 0.9rem;
    background: rgb(16 8 4 / 0.55);
    text-align: left;
  }
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
  }
  .what {
    display: grid;
    min-width: 0;
    line-height: 1.2;
  }
  .small {
    color: rgb(255 236 200 / 0.75);
    font-size: 0.85rem;
    font-weight: 600;
  }
  .place {
    color: #fffbeb;
    font-size: 1.1rem;
    font-weight: 800;
  }
  .clock {
    display: flex;
    flex: none;
    align-items: center;
    gap: 0.4rem;
    color: var(--color-amber-200);
    font-size: 1.5rem;
    font-weight: 900;
    font-variant-numeric: tabular-nums;
    line-height: 1;
  }
  .bar {
    overflow: hidden;
    height: 0.9rem;
    border: 2px solid rgb(0 0 0 / 0.55);
    border-radius: 999px;
    background: rgb(0 0 0 / 0.5);
  }
  .bar span {
    display: block;
    width: 100%;
    height: 100%;
    background: linear-gradient(#ffe08a 45%, #f5a915 45%);
    transform-origin: 0 50%;
  }
  /* What is paid with fósforos is green, and what is only played, gold. */
  .skip {
    display: flex;
    width: 100%;
    min-height: 3.5rem;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    border: 2px solid #0c3a1a;
    border-radius: 0.9rem;
    padding: 0.4rem 0.45rem 0.4rem 1.1rem;
    background: linear-gradient(#3fae55, #23873b);
    box-shadow:
      inset 0 2px 0 rgb(255 255 255 / 0.35),
      0 4px 0 #0c3a1a;
    color: #fff;
    font-size: 1.25rem;
    font-weight: 800;
    text-shadow: 0 2px 0 rgb(0 0 0 / 0.35);
  }
  .skip:hover:not(:disabled) {
    filter: brightness(1.08);
  }
  .skip:active:not(:disabled) {
    box-shadow:
      inset 0 2px 0 rgb(255 255 255 / 0.2),
      0 1px 0 #0c3a1a;
    translate: 0 3px;
  }
  .skip:focus-visible {
    outline: 3px solid var(--color-amber-100);
    outline-offset: 3px;
  }
  .skip:disabled {
    border-color: #26201b;
    background: #5a514a;
    box-shadow: 0 4px 0 #26201b;
    color: rgb(255 255 255 / 0.75);
  }
  .price {
    display: flex;
    min-width: 4.25rem;
    min-height: 2.5rem;
    align-items: center;
    justify-content: center;
    border-radius: 0.6rem;
    padding-inline: 0.75rem;
    background: rgb(5 25 11 / 0.6);
    text-shadow: none;
  }
  .skip:disabled .price {
    background: rgb(0 0 0 / 0.4);
    color: #fca5a5;
  }
  .foot {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.25rem 1rem;
    color: rgb(255 236 200 / 0.85);
    font-size: 0.9rem;
  }
  .foot p {
    display: flex;
    align-items: center;
    gap: 0.4rem;
  }
  .foot .short {
    color: #fca5a5;
    font-weight: 700;
  }
  .foot a {
    padding-block: 0.4rem;
    color: var(--color-amber-200);
    font-weight: 700;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
</style>
