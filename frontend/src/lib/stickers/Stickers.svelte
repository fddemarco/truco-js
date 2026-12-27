<script lang="ts">
  import { onMount } from "svelte";
  import PageHeader from "$lib/components/PageHeader.svelte";
  import { flags } from "$lib/flags";
  import { t } from "$lib/i18n.svelte";
  import Fosforos from "$lib/shop/Fosforos.svelte";
  import { purse } from "$lib/shop/purse.svelte";
  import {
    addToWhatsApp,
    album,
    GIFT,
    giftWaits,
    lookAtWhatsApp,
    openedTelegram,
    type Answer,
  } from "./album.svelte";
  import { pictureOf, telegramLink, type Pack } from "./packs";
  import { hasWhatsApp } from "./whatsapp";

  // The packs, each with all its stickers in sight and its own way to each app: WhatsApp's rules
  // forbid adding them all at once.
  let { packs }: { packs: Pack[] } = $props();

  let gifted = $state(false);
  /** What went wrong, and with which pack. */
  let wrong = $state<{ pack: string; outcome: Answer["outcome"] } | null>(null);

  onMount(async () => {
    gifted = await lookAtWhatsApp(packs);
  });

  async function add(pack: Pack) {
    wrong = null;
    const answer = await addToWhatsApp(pack);
    gifted ||= answer.gifted;
    if (answer.outcome === "missing" || answer.outcome === "failed")
      wrong = { pack: pack.id, outcome: answer.outcome };
  }
</script>

<div class="theme-table mx-auto max-w-3xl">
  <div class="table-panel space-y-7 rounded-2xl p-4 sm:p-6">
    <PageHeader
      title={t("stickers.title")}
      intro={t("stickers.intro")}
      back="/"
      backLabel={t("nav.home")}
    >
      {#snippet aside()}
        {#if flags.shop}
          <p
            class="rounded-full bg-black/35 px-4 py-1.5 text-xl text-amber-200"
            data-testid="balance"
          >
            <Fosforos n={purse.fosforos} />
          </p>
        {/if}
      {/snippet}
    </PageHeader>

    <p class="text-center text-lg font-bold text-amber-200 empty:hidden" role="status">
      {#if gifted}{t("stickers.gifted", { n: GIFT })}{:else if giftWaits()}{t("stickers.gift", {
          n: GIFT,
        })}{/if}
    </p>

    {#each packs as pack (pack.id)}
      {@const mine = album.added.includes(pack.id)}
      {@const link = telegramLink(pack)}
      <section aria-labelledby="pack-{pack.id}" class="space-y-3">
        <h2 id="pack-{pack.id}" class="text-lg font-black text-amber-200">{pack.name}</h2>
        <ul class="grid grid-cols-5 gap-2 sm:grid-cols-6" class:words={pack.animated}>
          {#each pack.stickers as { file } (file)}
            <li>
              <img
                src={pictureOf(pack, file)}
                alt=""
                width="512"
                height="512"
                loading="lazy"
                class="h-auto w-full"
              />
            </li>
          {/each}
        </ul>
        <div class="flex flex-wrap gap-2">
          {#if hasWhatsApp}
            <button
              type="button"
              class="btn btn-primary min-h-12 flex-1 justify-center text-base"
              disabled={mine || album.busy}
              onclick={() => add(pack)}>{t(mine ? "stickers.added" : "stickers.whatsapp")}</button
            >
          {:else}
            <p class="text-sm text-amber-100">{t("stickers.inTheApp")}</p>
          {/if}
          {#if link}
            <a
              class="btn min-h-12 flex-1 justify-center text-base"
              href={link}
              target="_blank"
              rel="noreferrer"
              onclick={() => (gifted = openedTelegram(pack) || gifted)}>{t("stickers.telegram")}</a
            >
          {/if}
        </div>
        {#if wrong?.pack === pack.id}
          <p class="text-sm text-red-300" role="alert">
            {t(wrong.outcome === "missing" ? "stickers.missing" : "stickers.failed")}
          </p>
        {/if}
      </section>
    {/each}
  </div>
</div>

<style>
  /* Lettering needs more room than a face. */
  .words {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
</style>
