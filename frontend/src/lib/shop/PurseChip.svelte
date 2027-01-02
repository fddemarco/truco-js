<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import Matchsticks from "./Matchsticks.svelte";
  import { purse } from "./purse.svelte";

  // What there is to spend, in the header of the homes and of the shop, and a second way into it.
  // It has no "+": matchsticks are earned, and can't be bought yet.
  let {
    class: cls = "bg-slate-950/45 text-white backdrop-blur hover:bg-slate-950/65",
  }: { class?: string } = $props();
</script>

<a
  href="/shop"
  class="flex h-10 shrink-0 items-center rounded-full pr-3.5 pl-3 text-sm {cls}"
  aria-label={t("shop.open", { n: purse.matchsticks })}
  data-testid="purse"><Matchsticks n={purse.matchsticks} /></a
>
