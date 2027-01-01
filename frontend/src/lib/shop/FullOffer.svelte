<script lang="ts">
  import "@fontsource/ranchers/latin-400.css";
  import { onMount } from "svelte";
  import { page } from "$app/state";
  import { APP_NAME } from "$lib/app";
  import Icon from "$lib/components/Icon.svelte";
  import { GAMES } from "$lib/games";
  import { t } from "$lib/i18n.svelte";
  import { log } from "$lib/log";
  import { profile } from "$lib/profile.svelte";
  import { closeSheets, openSheet } from "$lib/setup/sheets";
  import { story } from "$lib/story/story.svelte";
  import { ONLY } from "./full";
  import ItemPicture from "./ItemPicture.svelte";
  import { itemOfPet } from "./items";
  import { countDay, countOffer, isDue, OFFER } from "./offer";
  import PayFull from "./PayFull.svelte";
  import { FULL } from "./products";
  import { hasFull } from "./purse.svelte";
  import { askPrices, openTill, till } from "./till.svelte";

  // Ignitro completo, offered over the home as the app opens, when it is due (offer.ts). Never to
  // whoever has it or is still paying it, nor without its price, nor over anything else.
  const backs = ONLY.filter((item) => item.kind === "back");
  const pets = [
    itemOfPet("chameleon"),
    ...ONLY.filter((item) => item.kind === "pet"),
    itemOfPet("dog"),
  ];
  const lines = [t("shop.offer.things"), t("shop.offer.clothes"), t("shop.full.noWaits")];

  const atHome = () =>
    page.url.pathname === "/" || GAMES.some((game) => game.href === page.url.pathname);
  const isFree = () => !document.querySelector("dialog[open], [aria-modal='true']");

  onMount(async () => {
    // Who has played: only setting up a table asks for a name, and the story may come before.
    const known = !!profile.name || !!story().hero;
    if (known) countDay();
    // What was bought with money is asked again each time the app opens.
    const answered = await openTill();
    if (!known || !answered || !isDue() || hasFull() || till.pending.includes(FULL)) return;
    await askPrices();
    if (!till.prices[FULL] || !atHome() || !isFree() || !countOffer()) return;
    log.info("shop.offered");
    openSheet(OFFER);
  });
</script>

{#if page.state.sheet === OFFER}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
  <dialog
    class="theme-table offer"
    aria-labelledby="full-offer"
    {@attach (el) => el.showModal()}
    oncancel={(e) => {
      e.preventDefault();
      closeSheets();
    }}
    onclick={(e) => e.target === e.currentTarget && closeSheets()}
  >
    <!-- svelte-ignore a11y_autofocus -->
    <div class="offered" tabindex="-1" autofocus>
      <button type="button" class="close" aria-label={t("help.close")} onclick={closeSheets}
        ><Icon name="close" class="h-6 w-6" /></button
      >
      <div class="scene" aria-hidden="true">
        <div class="rays"></div>
        {#each backs as item (item.id)}<div class="back"><ItemPicture {item} /></div>{/each}
        {#each pets as item (item.id)}<div class="pet"><ItemPicture {item} /></div>{/each}
      </div>
      <div class="words">
        <h2 id="full-offer">{t("shop.full.title", { app: APP_NAME })}</h2>
        <ul>
          {#each lines as line (line)}
            <li><Icon name="check" class="mt-1 h-4 w-4 shrink-0 text-amber-300" />{line}</li>
          {/each}
        </ul>
        {#if hasFull()}
          <p class="font-bold text-amber-200" role="status">{t("shop.full.thanks")}</p>
          <a href="/shop" class="btn btn-primary min-h-12 w-full justify-center text-base"
            >{t("shop.offer.see")}</a
          >
        {:else}
          <PayFull />
          <button type="button" class="later" onclick={closeSheets}>{t("shop.offer.later")}</button>
        {/if}
      </div>
    </div>
  </dialog>
{/if}

<style>
  .offer {
    position: fixed;
    inset: 0;
    width: 100%;
    max-width: none;
    height: 100dvh;
    max-height: none;
    margin: 0;
    padding: 1rem;
    overflow-y: auto;
    background: transparent;
  }
  .offer[open] {
    display: flex;
  }
  .offer::backdrop {
    background: rgb(8 4 2 / 0.75);
  }
  .offered {
    position: relative;
    width: min(24rem, 100%);
    margin: auto;
    overflow: hidden;
    border: 3px solid var(--color-amber-300);
    border-radius: 1.75rem;
    background: #2a1008;
    color: var(--color-amber-50);
    text-align: center;
    box-shadow: 0 1.25rem 3rem rgb(0 0 0 / 0.6);
    animation: arrive 0.4s cubic-bezier(0.2, 1.3, 0.4, 1) both;
  }
  .offered:focus {
    outline: none;
  }
  .close {
    position: absolute;
    top: 0.4rem;
    right: 0.4rem;
    z-index: 3;
    display: grid;
    width: 2.75rem;
    height: 2.75rem;
    place-items: center;
    border-radius: 999px;
    background: rgb(20 8 4 / 0.55);
  }
  /* Everyone in the light of a match just lit. */
  .scene {
    position: relative;
    height: 14rem;
    overflow: hidden;
    background: radial-gradient(circle at 50% 62%, #ffd36b, #f08a24 38%, #b3261e 78%);
  }
  .rays {
    position: absolute;
    top: 62%;
    left: 50%;
    width: 44rem;
    aspect-ratio: 1;
    translate: -50% -50%;
    background: repeating-conic-gradient(rgb(255 240 190 / 0.28) 0 10deg, transparent 10deg 20deg);
    mask-image: radial-gradient(#000 20%, transparent 62%);
    animation: turn 60s linear infinite;
  }
  .back {
    position: absolute;
    top: 0.9rem;
    left: 50%;
    width: 11.5rem;
    transform: translateX(-88%) rotate(-14deg);
  }
  .back + .back {
    transform: translateX(-12%) rotate(14deg);
  }
  .pet {
    position: absolute;
    bottom: -0.4rem;
    left: 50%;
    width: 8rem;
    transform: translateX(-122%);
  }
  .pet:last-child {
    transform: translateX(22%);
  }
  /* Whom nothing else brings, in the middle and in front. */
  .back + .pet + .pet {
    z-index: 1;
    width: 11rem;
    transform: translateX(-50%);
  }
  .words {
    display: grid;
    gap: 0.85rem;
    padding: 1rem 1.25rem 0.75rem;
  }
  h2 {
    font-family: "Ranchers", "Arial Black", sans-serif;
    font-size: 2.3rem;
    line-height: 1;
    color: var(--color-amber-300);
  }
  ul {
    display: grid;
    gap: 0.35rem;
    justify-self: center;
    text-align: left;
  }
  li {
    display: flex;
    gap: 0.5rem;
  }
  .later {
    min-height: 2.75rem;
    font-weight: 600;
    color: var(--color-amber-100);
  }
  button:focus-visible {
    outline: 3px solid var(--color-amber-100);
    outline-offset: 2px;
  }
  @keyframes arrive {
    from {
      transform: translateY(2rem) scale(0.9);
      opacity: 0;
    }
  }
  @keyframes turn {
    to {
      rotate: 1turn;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .offered,
    .rays {
      animation: none;
    }
  }
</style>
