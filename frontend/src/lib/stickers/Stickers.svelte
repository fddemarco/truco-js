<script lang="ts">
  import { onMount } from "svelte";
  import PageHeader from "$lib/components/PageHeader.svelte";
  import { flags } from "$lib/flags";
  import { t } from "$lib/i18n.svelte";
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
  import Gift from "./Gift.svelte";
  import { pictureOf, telegramLink, type Pack } from "./packs";
  import { hasWhatsApp } from "./whatsapp";

  // The packs, each with a few of its stickers and its own way to each app: WhatsApp's rules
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
      intro={t(giftWaits() ? "stickers.introGift" : "stickers.intro", { n: GIFT })}
      back={flags.shop ? "/shop" : "/"}
      backLabel={t(flags.shop ? "shop.title" : "nav.home")}
    />

    {#if gifted}
      <p
        class="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-xl bg-black/35 p-3 text-lg font-bold text-amber-200"
        role="status"
      >
        {t("stickers.gifted", { n: GIFT })}
        <span class="text-base font-semibold text-amber-100"
          >{t("stickers.balance", { n: purse.fosforos })}</span
        >
      </p>
    {/if}

    {#each packs as pack (pack.id)}
      {@const mine = album.added.includes(pack.id)}
      {@const link = telegramLink(pack)}
      <section aria-labelledby="pack-{pack.id}" class="space-y-3">
        <h2 id="pack-{pack.id}" class="text-lg font-black text-amber-200">
          {pack.name}
          <span class="ml-1 text-sm font-semibold text-amber-100"
            >{t("stickers.count", { n: pack.stickers.length })}</span
          >
        </h2>
        <ul class="grid auto-cols-fr grid-flow-col items-center gap-2">
          {#each pack.shown as file (file)}
            <li>
              <img
                src={pictureOf(pack, file)}
                alt=""
                width="512"
                height="512"
                class="h-auto w-full"
              />
            </li>
          {/each}
        </ul>
        <div class="flex flex-wrap gap-2">
          {#if hasWhatsApp}
            <button
              type="button"
              class="btn btn-primary min-h-12 flex-1 justify-center gap-3 text-base"
              disabled={mine || album.busy}
              onclick={() => add(pack)}
              >{t(mine ? "stickers.added" : "stickers.whatsapp")}
              {#if !mine && giftWaits()}<Gift />{/if}</button
            >
          {:else}
            <p class="text-sm text-amber-100">{t("stickers.inTheApp")}</p>
          {/if}
          {#if link}
            <a
              class="btn min-h-12 flex-1 justify-center gap-3 text-base"
              href={link}
              target="_blank"
              rel="noreferrer"
              onclick={() => (gifted = openedTelegram(pack) || gifted)}
              >{t("stickers.telegram")}
              {#if giftWaits()}<Gift />{/if}</a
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
