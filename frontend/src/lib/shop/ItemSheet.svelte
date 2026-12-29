<script lang="ts">
  import AccountTrouble from "$lib/account/AccountTrouble.svelte";
  import { flags } from "$lib/flags";
  import { t } from "$lib/i18n.svelte";
  import Sheet from "$lib/setup/Sheet.svelte";
  import { closeSheets, openSheet } from "$lib/setup/sheets";
  import Fosforos from "./Fosforos.svelte";
  import ItemPicture from "./ItemPicture.svelte";
  import { itemOfPet, nameOf, type Item } from "./items";
  import { buy, lacksPet, purse } from "./purse.svelte";
  import PayFull from "./PayFull.svelte";

  /** One thing of the shop's that the player doesn't have, large, with the ways to have it. */
  let { item }: { item: Item } = $props();

  /** The pet it is for, when they haven't got it. */
  const pet = $derived(item.kind === "coat" && lacksPet(item) ? itemOfPet(item.of) : null);
  const missing = $derived((item.price ?? 0) - purse.fosforos);
</script>

<Sheet title={nameOf(item)} onClose={closeSheets}>
  <div class="mx-auto my-2 max-w-72"><ItemPicture {item} /></div>
  {#snippet footer()}
    <div class="grid gap-2 pb-[env(safe-area-inset-bottom)]">
      {#if pet}
        <p class="text-center text-sm text-amber-100">
          {t("shop.needsPet", { name: nameOf(pet) })}
        </p>
        <button
          type="button"
          class="btn btn-primary min-h-12 justify-center text-base"
          onclick={() => openSheet(pet.id)}>{t("shop.seePet", { name: nameOf(pet) })}</button
        >
      {:else if item.price === null}
        <p class="text-center text-amber-50">{t("shop.full.sheet")}</p>
        <PayFull wanted={item} />
      {:else}
        <button
          type="button"
          class="btn btn-primary min-h-12 justify-center text-base"
          disabled={missing > 0}
          onclick={() => buy(item)}>{t("shop.buy", { n: item.price })}</button
        >
        <AccountTrouble />
        {#if missing > 0}
          <p class="text-center text-sm text-amber-100">{t("shop.short", { n: missing })}</p>
        {/if}
        <p class="flex justify-center text-amber-200"><Fosforos n={purse.fosforos} /></p>
        {#if flags.payments}
          <p class="text-center text-sm text-amber-100">{t("shop.full.too")}</p>
        {/if}
      {/if}
    </div>
  {/snippet}
</Sheet>
