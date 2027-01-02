<script lang="ts">
  import { APP_NAME } from "$lib/app";
  import { t } from "$lib/i18n.svelte";
  import Matchsticks from "./Matchsticks.svelte";
  import { copyGame, FIRST, offerAt, payShare, shareGame, type Outcome } from "./share";

  // Matchsticks for sharing the game: what each time pays, with the ones already earned put out, and
  // the two ways to send the link. Once nothing more is paid it says what Monday brings, and it can
  // still be shared.
  let outcome = $state<Outcome | null>(null);
  let paid = $state(0);
  let busy = $state(false);
  const offer = $derived(offerAt());
  const how = $derived(offer.over ? "over" : offer.prizes === FIRST ? "first" : "weekly");

  async function send(way: () => Promise<Outcome>) {
    if (busy) return;
    busy = true;
    [outcome, paid] = [null, 0];
    try {
      outcome = await way();
      if (outcome === "shared" || outcome === "copied") paid = payShare();
    } finally {
      busy = false;
    }
  }
</script>

<section class="share" aria-labelledby="shop-share">
  <div class="min-w-0 flex-1 basis-64">
    <h2 id="shop-share" class="text-lg font-black text-amber-200">
      {t("shop.share.title", { app: APP_NAME })}
    </h2>
    <p class="text-amber-50">
      {t(`shop.share.${how}`)}
    </p>
    <ol class="mt-2 flex gap-2">
      {#each offer.prizes as matchsticks, i (i)}
        <li
          class="prize"
          class:next={!offer.over && i === offer.earned}
          class:earned={i < offer.earned}
        >
          <Matchsticks n={matchsticks} />
        </li>
      {/each}
    </ol>
  </div>
  <div class="flex flex-1 basis-48 flex-wrap gap-2 sm:flex-none sm:basis-44 sm:flex-col">
    <button
      type="button"
      class="btn btn-primary min-h-12 flex-1 justify-center px-5 text-base"
      disabled={busy}
      onclick={() => send(shareGame)}>{t("shop.share.send")}</button
    >
    <button
      type="button"
      class="btn min-h-12 flex-1 justify-center px-4 text-base"
      disabled={busy}
      onclick={() => send(copyGame)}>{t("shop.share.copy")}</button
    >
  </div>
  <p class="min-h-5 basis-full text-sm text-amber-100" role="status">
    {#if paid}<strong class="mr-2 text-amber-200">{t("shop.earned", { n: paid })}</strong
      >{/if}{#if outcome === "copied" || outcome === "failed"}{t(`shop.share.${outcome}`)}{/if}
  </p>
</section>

<style>
  .share {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem 1.25rem;
    border-radius: 1rem;
    border: 2px solid rgb(255 236 200 / 0.14);
    padding: 1rem;
    background: rgb(0 0 0 / 0.25);
  }
  .prize {
    border-radius: 999px;
    border: 2px solid transparent;
    padding: 0.2rem 0.7rem;
    background: rgb(0 0 0 / 0.35);
    color: var(--color-amber-200);
  }
  .prize.next {
    border-color: var(--color-amber-300);
  }
  .prize.earned {
    opacity: 0.45;
    text-decoration: line-through;
  }
</style>
