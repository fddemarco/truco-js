<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { earnedIn } from "./purse.svelte";

  /** At a game's end, what it paid, and the way to spend it. Nothing where there is no shop. */
  let { id }: { id: string } = $props();
  const paid = $derived(earnedIn(id));
</script>

{#if paid}
  <a
    href="/shop"
    class="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-black/35 px-4 font-bold text-amber-200 hover:bg-black/50"
    data-testid="earned"
  >
    <img src="/ui/fosforo.svg" alt="" class="h-6 w-auto rotate-12" />{t("shop.earned", { n: paid })}
  </a>
{/if}
