<script lang="ts">
  import { APP_NAME } from "$lib/app";
  import Icon from "$lib/components/Icon.svelte";
  import { t } from "$lib/i18n.svelte";
  import ItemPicture from "./ItemPicture.svelte";
  import { comesWith, nameOf } from "./items";
  import PayFull from "./PayFull.svelte";
  import { FULL } from "./products";
  import { hasFull } from "./purse.svelte";

  // The one thing sold for money: what it brings, seen and said, and its button. Whoever has it
  // finds a thank you in the button's place.
  const things = comesWith(FULL);
  const pets = things.filter((item) => item.kind === "pet").map(nameOf);
  const backs = things.filter((item) => item.kind === "back").length;
</script>

<section class="full" aria-labelledby="shop-full">
  <ul class="things" aria-hidden="true">
    {#each things as item (item.id)}<li class={item.kind}><ItemPicture {item} /></li>{/each}
  </ul>
  <div class="min-w-0 flex-1 basis-64 space-y-3">
    <h2 id="shop-full" class="text-xl font-black text-amber-200">
      {t("shop.full.title", { app: APP_NAME })}
    </h2>
    <ul class="space-y-1 text-amber-50">
      {#each [t("shop.full.noWaits"), t( "shop.full.things", { pet: pets.join(", "), n: backs } ), t("shop.full.once")] as line (line)}
        <li class="flex gap-2"><Icon name="check" class="mt-1 h-4 w-4 shrink-0" />{line}</li>
      {/each}
    </ul>
    {#if hasFull()}
      <p class="font-bold text-amber-200" role="status">{t("shop.full.thanks")}</p>
    {:else}
      <PayFull />
    {/if}
  </div>
</section>

<style>
  .full {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 1rem 1.5rem;
    border-radius: 1rem;
    border: 2px solid var(--color-amber-300);
    padding: 1rem;
    background: rgb(0 0 0 / 0.25);
  }
  .things {
    display: flex;
    flex: 1 1 14rem;
    align-items: center;
    justify-content: center;
  }
  .things .back {
    flex: 0 1 7rem;
    margin-inline: -0.75rem;
  }
  .things .pet {
    order: 1;
    flex: 0 1 9rem;
  }
</style>
