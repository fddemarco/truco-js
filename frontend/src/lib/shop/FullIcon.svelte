<script lang="ts">
  import { APP_NAME } from "$lib/app";
  import { flags } from "$lib/flags";
  import { t } from "$lib/i18n.svelte";
  import { openSheet } from "$lib/setup/sheets";
  import { ONLY } from "./full";
  import ItemPicture from "./ItemPicture.svelte";
  import { countOffer, OFFER } from "./offer";
  import { hasFull } from "./purse.svelte";
  import { askPrices } from "./till.svelte";

  // The home's way to Ignitro completo, for as long as the player hasn't got it: its pet's face in
  // the light of a match. It opens the offer (FullOffer), which then waits a week to open itself.
  const pet = ONLY.find((item) => item.kind === "pet");
  const name = t("shop.full.title", { app: APP_NAME });

  function open() {
    void askPrices();
    countOffer();
    openSheet(OFFER);
  }
</script>

{#if flags.shop && flags.payments && pet && !hasFull()}
  <button type="button" class="full-icon" aria-label={name} title={name} onclick={open}>
    <span class="face"><ItemPicture item={pet} /></span>
  </button>
{/if}

<style>
  .full-icon {
    position: relative;
    width: 3rem;
    height: 3rem;
    overflow: hidden;
    border: 2px solid var(--color-amber-300);
    border-radius: 999px;
    background: radial-gradient(circle at 50% 60%, #ffd36b, #f08a24 45%, #b3261e);
    box-shadow: 0 0.2rem 0.5rem rgb(0 0 0 / 0.4);
  }
  .full-icon:hover {
    filter: brightness(1.1);
  }
  .full-icon:focus-visible {
    outline: 3px solid var(--color-amber-100);
    outline-offset: 3px;
  }
  .face {
    position: absolute;
    top: 0.1rem;
    left: 50%;
    width: 4.6rem;
    transform: translateX(-50%);
  }
</style>
